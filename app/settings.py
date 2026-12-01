from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    QDRANT_HOST: str
    QDRANT_PORT: int
    QDRANT_COLLECTION_NAME: str
    EMBEDDING_MODEL_NAME: str
    VECTOR_SIZE: int

    API_KEY: str
    OLLAMA_HOST: str
    OLLAMA_PORT: int
    OLLAMA_MODEL: str
    OLLAMA_VALIDATOR_MODEL: str

    # Reranking (FlashRank, runs locally on CPU)
    RERANK_ENABLED: bool = True
    RERANK_MODEL_NAME: str = 'ms-marco-MultiBERT-L-12'
    RERANK_CANDIDATES: int = 5
    RERANK_CACHE_DIR: str = '.cache/flashrank'

    # Request history (SQLite)
    HISTORY_DB_PATH: str = 'data/history.db'

    model_config = SettingsConfigDict(env_file='.env', env_file_encoding='utf-8')

    @property
    def qdrant_url(self):
        return f'http://{self.QDRANT_HOST}:{self.QDRANT_PORT}'

    @property
    def ollama_url(self):
        return f'http://{self.OLLAMA_HOST}:{self.OLLAMA_PORT}'


settings = Settings()
