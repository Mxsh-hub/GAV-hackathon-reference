from functools import lru_cache
from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=Path(__file__).resolve().parent.parent / '.env', env_file_encoding='utf-8', extra='ignore')
    APP_ENV: str = 'development'
    PUBLIC_BASE_URL: str = 'http://localhost:8000'
    ALLOWED_ORIGINS: str = 'http://localhost:5173,http://localhost:3000,http://127.0.0.1:5173,http://127.0.0.1:3000'
    DATABASE_URL: str = 'postgresql+asyncpg://postgres:postgres@localhost:5432/sakhiflow'
    LOCAL_LLM_BASE_URL: str = 'http://localhost:11434/v1'
    LOCAL_LLM_API_KEY: str = 'ollama'
    LOCAL_LLM_MODEL: str = 'sakhiflow'
    LOCAL_LLM_TIMEOUT_SEC: int = 120
    OPENROUTER_API_KEY: str = ''
    OPENROUTER_BASE_URL: str = 'https://openrouter.ai/api/v1'
    OPENROUTER_MODEL: str = 'nvidia/nemotron-3.5-super-vl:free'
    GEMINI_API_KEY: str = ''
    GEMINI_FLASH_MODEL: str = 'gemini-2.5-flash'
    GEMINI_EMBED_MODEL: str = 'gemini-embedding-001'
    MOCK_MODE: bool = False
    UPLOAD_DIR: str = './uploads'

    @property
    def allowed_origins(self) -> list[str]:
        return [x.strip() for x in self.ALLOWED_ORIGINS.split(',') if x.strip()]

    @property
    def public_base_url(self) -> str:
        return self.PUBLIC_BASE_URL.rstrip('/')

@lru_cache
def get_settings() -> Settings:
    return Settings()

settings = get_settings()
