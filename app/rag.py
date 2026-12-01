import time
import uuid
from pathlib import Path
from qdrant_client import QdrantClient
from langchain_ollama import OllamaEmbeddings
from langchain_core.documents import Document
from langchain_qdrant import QdrantVectorStore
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


def _document_id(file_path: Path) -> str:
    return str(uuid.uuid5(uuid.NAMESPACE_URL, file_path.as_posix()))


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


def search_documentation(query: str, k: int = 1, similarity_threshold: float = 0.62) -> str | None:
    """
    Run a semantic search over the API documentation.
    Returns the text of the matching document, or None if nothing scores above the threshold.
    Search errors are re-raised to the caller.
    """
    try:
        if vector_store is None:
            raise RuntimeError('Index is not initialized')
        results = vector_store.similarity_search_with_score(
            query, k=k, score_threshold=similarity_threshold
        )
        if results:
            doc, score = results[0]
            logger.info('Found document %s (score=%.3f)', doc.metadata.get('source'), score)
            return doc.page_content
        logger.info('No documents found above the similarity threshold')
        return None
    except Exception:
        logger.exception('Semantic search failed')
        raise
