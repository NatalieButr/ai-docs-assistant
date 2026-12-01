import asyncio
from fastapi import FastAPI, HTTPException
from app.schemas import SearchRequest, SearchResponse

from contextlib import asynccontextmanager
from concurrent.futures import ThreadPoolExecutor

from app.logger import logger
from app.rag import client, initialize_rag_from_docs, search_documentation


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
def health_check():
    return {'status': 'ok'}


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
