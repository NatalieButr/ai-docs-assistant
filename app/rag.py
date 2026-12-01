import time
import uuid
import threading
from dataclasses import dataclass
from pathlib import Path
from qdrant_client import QdrantClient
from langchain_ollama import OllamaEmbeddings
from langchain_core.documents import Document
from langchain_qdrant import QdrantVectorStore
from flashrank import Ranker, RerankRequest
from qdrant_client.models import VectorParams, Distance

from app.logger import logger
from app.settings import settings


collection_name = settings.QDRANT_COLLECTION_NAME
client = QdrantClient(url=settings.qdrant_url, timeout=10, check_compatibility=False)
embeddings = OllamaEmbeddings(
    model=settings.EMBEDDING_MODEL_NAME,
    base_url=settings.ollama_url,
    client_kwargs={'timeout': 60}
)
vector_store = None

_ranker = None
_ranker_unavailable = False
_ranker_lock = threading.Lock()


@dataclass
class SearchHit:
    content: str
    source: str | None
    score: float
    rerank_score: float | None = None


def _document_id(file_path: Path) -> str:
    return str(uuid.uuid5(uuid.NAMESPACE_URL, file_path.as_posix()))


def _get_ranker() -> Ranker | None:
    """
    Lazily load the FlashRank model (downloaded once into RERANK_CACHE_DIR).
    Returns None if reranking is disabled or the model could not be loaded.
    """
    global _ranker, _ranker_unavailable
    if not settings.RERANK_ENABLED or _ranker_unavailable:
        return None
    if _ranker is None:
        with _ranker_lock:
            if _ranker is None and not _ranker_unavailable:
                try:
                    _ranker = Ranker(model_name=settings.RERANK_MODEL_NAME, cache_dir=settings.RERANK_CACHE_DIR)
                    logger.info('Reranker loaded: %s', settings.RERANK_MODEL_NAME)
                except Exception:
                    _ranker_unavailable = True
                    logger.exception('Failed to load reranker, search will use vector order only')
    return _ranker


def _rerank(query: str, candidates: list[tuple[Document, float]]) -> list[tuple[Document, float, float | None]]:
    """
    Reorder vector search candidates with the cross-encoder reranker.
    Returns (document, vector_score, rerank_score) tuples, best first.
    Falls back to the original vector order if the reranker is unavailable or fails.
    """
    fallback = [(doc, score, None) for doc, score in candidates]
    if len(candidates) < 2:
        return fallback
    ranker = _get_ranker()
    if ranker is None:
        return fallback
    try:
        passages = [{'id': i, 'text': doc.page_content} for i, (doc, _) in enumerate(candidates)]
        ranked = ranker.rerank(RerankRequest(query=query, passages=passages))
        return [(candidates[p['id']][0], candidates[p['id']][1], float(p['score'])) for p in ranked]
    except Exception:
        logger.exception('Reranking failed, using vector order')
        return fallback


def initialize_rag_from_docs() -> None:
    """
    Load non-empty .md files from docs/ into the vector store on service startup.
    Re-loading updates documents with the same paths without creating duplicates.
    """
    global vector_store
    # Qdrant may still be starting up alongside the app in Docker.
    for attempt in range(10):
        try:
            exists = client.collection_exists(collection_name)
            break
        except Exception:
            if attempt == 9:
                raise
            time.sleep(2)

    if not exists:
        client.create_collection(
            collection_name=collection_name,
            vectors_config=VectorParams(size=settings.VECTOR_SIZE, distance=Distance.COSINE)
        )
    vector_store = QdrantVectorStore(
        client=client,
        collection_name=collection_name,
        embedding=embeddings,
        distance=Distance.COSINE
    )

    documents, ids = [], []
    for file_path in sorted(Path('docs').glob('*.md')):
        content = file_path.read_text(encoding='utf-8').strip()
        if content:
            documents.append(Document(page_content=content, metadata={'source': str(file_path)}))
            ids.append(_document_id(file_path))
    if documents:
        vector_store.add_documents(documents, ids=ids)
        logger.info('Loaded %s documents into the RAG store', len(documents))
    else:
        logger.warning('No non-empty .md files found in docs/')

    # Load the reranker at startup so the first search request is not slowed down by the download.
    _get_ranker()


def add_document_to_index(file_path: str) -> bool:
    """
    Add or update a single document in the vector store.
    Returns True on success, False if the file is empty or indexing fails.
    """
    try:
        if vector_store is None:
            raise RuntimeError('Index is not initialized')
        path = Path(file_path)
        content = path.read_text(encoding='utf-8').strip()
        if not content:
            return False
        doc = Document(page_content=content, metadata={'source': str(path)})
        vector_store.add_documents([doc], ids=[_document_id(path)])
        logger.info('Document added to index: %s', path)
        return True
    except Exception:
        logger.exception('Failed to add document %s to index', file_path)
        return False


def search_with_score(query: str, k: int = 1, similarity_threshold: float = 0.62) -> SearchHit | None:
    """
    Run a semantic search over the API documentation.
    Vector search picks candidates above the similarity threshold, then the reranker
    reorders them so the most relevant document comes first.
    Returns the best hit with its source file and scores, or None if nothing scores above the threshold.
    Search errors are re-raised to the caller.
    """
    try:
        if vector_store is None:
            raise RuntimeError('Index is not initialized')
        results = vector_store.similarity_search_with_score(
            query, k=max(k, settings.RERANK_CANDIDATES), score_threshold=similarity_threshold
        )
        if results:
            doc, score, rerank_score = _rerank(query, results)[0]
            if rerank_score is None:
                logger.info('Found document %s (score=%.3f)', doc.metadata.get('source'), score)
            else:
                logger.info(
                    'Found document %s (score=%.3f, rerank_score=%.3f, candidates=%s)',
                    doc.metadata.get('source'), score, rerank_score, len(results)
                )
            return SearchHit(
                content=doc.page_content,
                source=doc.metadata.get('source'),
                score=float(score),
                rerank_score=rerank_score
            )
        logger.info('No documents found above the similarity threshold')
        return None
    except Exception:
        logger.exception('Semantic search failed')
        raise


def search_documentation(query: str, k: int = 1, similarity_threshold: float = 0.62) -> str | None:
    """Return the text of the best matching document, or None. See search_with_score."""
    hit = search_with_score(query, k=k, similarity_threshold=similarity_threshold)
    return hit.content if hit else None
