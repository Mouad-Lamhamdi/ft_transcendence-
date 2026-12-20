from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


# Load the environment file relative to this backend package
BACKEND_DIR = Path(__file__).resolve().parents[2]
ENV_FILE = BACKEND_DIR / ".env"



class Settings(BaseSettings):
    APP_NAME: str = "Location Auto API"
    APP_ENV: str = "development"
    DATABASE_URL: str = "postgresql://location_user:location_pass@localhost:5432/location_auto"
    SECRET_KEY: str = "change-this-to-a-long-random-secret"

    # the LLM part
    OLLAMA_BASE_URL: str = "http://host.docker.internal:11434"
    OLLAMA_MODEL: str = "qwen3:4b-instruct-2507-q4_K_M"
    LLM_TIMEOUT_SECONDS: float = 120.0
    
    model_config = SettingsConfigDict(env_file=ENV_FILE, extra="ignore")

    #rate limit
    AI_REQUESTS_PER_MINUTE: int = 10
    AI_DAILY_TOKEN_BUDGET: int = 60_000
    #embd
    EMBEDDING_DIM: int = 384
    EMBEDDING_MODEL: str = "all-minilm"

@lru_cache
def get_settings() -> Settings:
    return Settings()

# Defines Settings using BaseSettings 
# so environment variables (from your OS or .env) are read in one place with default fallbacks