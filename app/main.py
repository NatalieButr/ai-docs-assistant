import asyncio
from pathlib import Path
from typing import Literal
from fastapi import FastAPI, HTTPException, Query
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from contextlib import asynccontextmanager
from concurrent.futures import ThreadPoolExecutor

from app.logger import logger
from app.health import check_all_services
from app.history import init_history, record_request, list_history
from app.storage import save_document, list_documents, read_document, update_document
from app.agents import generate_and_validate_documentation, check_document_format
from app.schemas import (
    SearchRequest, SearchResponse, GenerateRequest, GenerateResponse,
    HistoryItem, DocumentSummary, DocumentContent, DocumentUpdate
)
from app.rag import client, initialize_rag_from_docs, add_document_to_index, search_with_score


# Built React UI (npm run build in frontend/). Served at / when present.
FRONTEND_DIST = Path('frontend/dist')


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_history()
    logger.info('Initialize RAG from docs/')
    loop = asyncio.get_running_loop()
    with ThreadPoolExecutor() as pool:
        await loop.run_in_executor(pool, initialize_rag_from_docs)
    logger.info('Server is ready')
    try:
        yield
    finally:
        client.close()


app = FastAPI(title='AI Docs Assistant', lifespan=lifespan)


@app.get('/health')
async def health_check():
    """
    Check dependencies (Qdrant, Ollama), the presence of documents and a canary search.
    Returns the report with HTTP 200 if all checks pass, or HTTP 503 on failure.
    """
    result = await check_all_services()
    if result['status'] != 'healthy':
        return JSONResponse(status_code=503, content=result)
    return result


@app.post('/search', response_model=SearchResponse)
def search_docs(request: SearchRequest):
    """
    Run a semantic search over the documentation knowledge base.
    Returns HTTP 503 if the search fails.
    """
    try:
        hit = search_with_score(request.query)
    except Exception:
        raise HTTPException(status_code=503, detail='Search is temporarily unavailable')

    record_request(request.query, 'search', hit.content if hit else None, hit.score if hit else None)

    if hit:
        return SearchResponse(found=True, content=hit.content, source=hit.source, score=hit.score)
    else:
        return SearchResponse(
            found=False,
            message='Documentation not found. Use /generate to create a new one.'
        )


@app.post('/generate', response_model=GenerateResponse)
def generate_docs(request: GenerateRequest):
    """Generate and validate documentation, save it to docs/ and add it to the index."""
    try:
        # 1. Check whether a similar document already exists
        similar = search_with_score(request.query, similarity_threshold=0.75)
        if similar:
            message = 'A similar document was found. Check it via /search.'
            record_request(request.query, 'generate', message, similar.score)
            return GenerateResponse(success=False, message=message, file_path=similar.source)

        # 2. Generate via the agent
        content = generate_and_validate_documentation(request.query)

        # 3. If the validator rejects it, save nothing
        if content is None:
            logger.error(f'Generated document does not match the format for query: {request.query}')
            message = 'The document did not pass validation.'
            record_request(request.query, 'generate', message)
            return GenerateResponse(success=False, message=message)

        # 4. Save
        file_path = save_document(content, request.query)
        record_request(request.query, 'generate', content)

        # 5. Index the new file
        if not add_document_to_index(file_path):
            return GenerateResponse(
                success=False,
                message='The file was saved but indexing failed. Re-index the file.',
                file_path=file_path
            )

        return GenerateResponse(
            success=True,
            message='Document created and saved successfully.',
            content=content,
            file_path=file_path
        )

    except Exception as e:
        logger.error(f'Document generation failed: {e}', exc_info=True)
        raise HTTPException(status_code=503, detail='Failed to complete document generation')


@app.get('/history', response_model=list[HistoryItem])
def get_history(
    limit: int = Query(50, ge=1, le=500),
    type: Literal['search', 'generate'] | None = None
):
    """Return the latest /search and /generate requests, newest first."""
    return list_history(limit=limit, request_type=type)


@app.get('/documents', response_model=list[DocumentSummary])
def get_documents():
    """List the documents in the knowledge base (docs/)."""
    return list_documents()


@app.get('/documents/{name}', response_model=DocumentContent)
def get_document(name: str):
    """Return the Markdown source of one document, by file name with or without .md."""
    try:
        file_path, content = read_document(name)
    except ValueError:
        raise HTTPException(status_code=400, detail='Invalid document name')
    except FileNotFoundError:
        raise HTTPException(status_code=404, detail='Document not found')
    return DocumentContent(name=Path(file_path).stem, file_path=file_path, content=content)


@app.put('/documents/{name}', response_model=DocumentContent)
def put_document(name: str, request: DocumentUpdate):
    """
    Overwrite an existing document after an edit.
    The content must pass the same format check as generated docs (422 otherwise).
    The document is re-indexed in Qdrant so search sees the new version (503 if that fails).
    """
    content = request.content.strip()
    if not check_document_format(content):
        raise HTTPException(
            status_code=422,
            detail='The document does not match the required format: '
                   'a "### METHOD /path" heading, Description, Parameters and Response sections, '
                   'and a valid ```json block.'
        )
    try:
        file_path = update_document(name, content)
    except ValueError:
        raise HTTPException(status_code=400, detail='Invalid document name')
    except FileNotFoundError:
        raise HTTPException(status_code=404, detail='Document not found')

    if not add_document_to_index(file_path):
        raise HTTPException(status_code=503, detail='The document was saved but re-indexing failed. Save it again.')

    return DocumentContent(name=Path(file_path).stem, file_path=file_path, content=content)


# Mounted last so the API routes above take priority.
if FRONTEND_DIST.is_dir():
    app.mount('/', StaticFiles(directory=FRONTEND_DIST, html=True), name='frontend')
