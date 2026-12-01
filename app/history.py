import sqlite3
from contextlib import closing
from datetime import datetime, timezone
from pathlib import Path

from app.logger import logger
from app.settings import settings


REQUEST_TYPES = ('search', 'generate')

_SCHEMA = """
CREATE TABLE IF NOT EXISTS request_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    query TEXT NOT NULL,
    type TEXT NOT NULL,
    result TEXT,
    score REAL,
    created_at TEXT NOT NULL
)
"""


def _connect() -> sqlite3.Connection:
    """Open a new connection per call, so the module is safe to use from worker threads."""
    db_path = Path(settings.HISTORY_DB_PATH)
    db_path.parent.mkdir(parents=True, exist_ok=True)
    connection = sqlite3.connect(db_path)
    connection.row_factory = sqlite3.Row
    return connection


def init_history() -> None:
    """Create the history table if it does not exist."""
    with closing(_connect()) as connection, connection:
        connection.execute(_SCHEMA)


def record_request(query: str, request_type: str, result: str | None, score: float | None = None) -> None:
    """
    Save one /search or /generate request to the history.
    Errors are logged and swallowed: history must never break the main request.
    """
    try:
        with closing(_connect()) as connection, connection:
            connection.execute(_SCHEMA)
            connection.execute(
                'INSERT INTO request_history (query, type, result, score, created_at) VALUES (?, ?, ?, ?, ?)',
                (query, request_type, result, score, datetime.now(timezone.utc).isoformat(timespec='seconds'))
            )
    except Exception:
        logger.exception('Failed to save request to history')


def list_history(limit: int = 50, request_type: str | None = None) -> list[dict]:
    """Return the latest requests, newest first, optionally filtered by type."""
    sql = 'SELECT id, query, type, result, score, created_at FROM request_history'
    params: list = []
    if request_type:
        sql += ' WHERE type = ?'
        params.append(request_type)
    sql += ' ORDER BY id DESC LIMIT ?'
    params.append(limit)
    with closing(_connect()) as connection, connection:
        connection.execute(_SCHEMA)
        return [dict(row) for row in connection.execute(sql, params)]
