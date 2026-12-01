import asyncio
from fastapi import FastAPI, HTTPException
from fastapi.responses import JSONResponse
from contextlib import asynccontextmanager
from concurrent.futures import ThreadPoolExecutor

from app.logger import logger
from app.health import check_all_services
from app.storage import save_document
from app.agents import generate_and_validate_documentation
from app.schemas import SearchRequest, SearchResponse, GenerateRequest, GenerateResponse
from app.rag import client, initialize_rag_from_docs, add_document_to_index, search_documentation


@asynccontextmanager
async def lifespan(app: FastAPI):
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
        result = search_documentation(request.query)
    except Exception:
        raise HTTPException(status_code=503, detail='Search is temporarily unavailable')

    if result:
        return SearchResponse(found=True, content=result)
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
        if search_documentation(request.query, similarity_threshold=0.75):
            return GenerateResponse(
                success=False,
                message='A similar document was found. Check it via /search.'
            )

        # 2. Generate via the agent
        content = generate_and_validate_documentation(request.query)

        # 3. If the validator rejects it, save nothing
        if content is None:
            logger.error(f'Generated document does not match the format for query: {request.query}')
            return GenerateResponse(
                success=False,
                message='The document did not pass validation.'
            )

        # 4. Save
        file_path = save_document(content, request.query)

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
