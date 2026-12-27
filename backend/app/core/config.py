from functools import lru_cache
from pathlib import Path

from pydantic import Field, SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parents[2]
ENV_FILE = BACKEND_DIR / "../.env"


class Settings(BaseSettings):
    APP_NAME: str = "Location Auto API"
    APP_ENV: str = "development"
    DATABASE_URL: str = "postgresql://location_user:location_pass@localhost:5432/location_auto"
    SECRET_KEY: SecretStr = Field(min_length=1)
    ADMIN_EMAIL: str = ""
    ADMIN_PASSWORD: SecretStr = SecretStr("")
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = Field(default=30, gt=0)
    FRONTEND_ORIGIN: str = Field(
        default="http://localhost:5173", pattern=r"^https?://[^/*?#\s]+/?$"
    )

    # LLM
    OLLAMA_BASE_URL: str = "http://host.docker.internal:11434"
    OLLAMA_MODEL: str = "qwen3:4b-instruct-2507-q4_K_M"
    LLM_TIMEOUT_SECONDS: float = 120.0

    AI_REQUESTS_PER_MINUTE: int = 10
    AI_DAILY_TOKEN_BUDGET: int = 60_000

    EMBEDDING_DIM: int = 384
    EMBEDDING_MODEL: str = "all-minilm"

    model_config = SettingsConfigDict(env_file=ENV_FILE, extra="ignore")


@lru_cache
def get_settings() -> Settings:
    return Settings()