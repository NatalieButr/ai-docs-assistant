import asyncio
from fastapi import FastAPI
from contextlib import asynccontextmanager
from concurrent.futures import ThreadPoolExecutor

from app.logger import logger
from app.rag import client, initialize_rag_from_docs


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
