import httpx
import asyncio
from pathlib import Path

from app.logger import logger
from app.settings import settings
from app.rag import search_documentation


async def check_qdrant():
    """Check that Qdrant is reachable via its REST API."""
    try:
        async with httpx.AsyncClient(timeout=3.0) as client:
            resp = await client.get(f'{settings.qdrant_url}/collections')
            return resp.status_code == 200
    except Exception as e:
        logger.error(f'Qdrant is unavailable: {e}')
        return False


async def check_ollama():
    """Check that Ollama is reachable."""
    try:
        async with httpx.AsyncClient(timeout=3.0) as client:
            resp = await client.get(f'{settings.ollama_url}/api/tags')
            return resp.status_code == 200
    except Exception as e:
        logger.error(f'Ollama is unavailable: {e}')
        return False


def check_docs():
    """Check that docs/ contains at least one document."""
    return len(list(Path('docs').glob('*.md'))) > 0


def run_rag_canary_check() -> bool:
    """
    Run a control query against the semantic search.
    Returns True if the document for the get-profile endpoint is found.
    """
    query = "Endpoint to get the user profile"
    try:
        result = search_documentation(query, similarity_threshold=0.6)
    except Exception:
        return False
    if not result:
        return False
    return "GET /api/v1/profile" in result


async def check_all_services() -> dict:
    """Return a full report on the service health."""
    qdrant = await check_qdrant()
    ollama = await check_ollama()
    docs = check_docs()
    rag_canary = await asyncio.to_thread(run_rag_canary_check) if qdrant and ollama else False

    status = 'healthy' if all([qdrant, ollama, docs, rag_canary]) else 'unhealthy'

    return {
        'status': status,
        'checks': {
            'qdrant': qdrant,
            'ollama': ollama,
            'docs': docs,
            'rag_canary': rag_canary
        }
    }
