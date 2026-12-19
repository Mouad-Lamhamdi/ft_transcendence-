from functools import lru_cache
from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import SecretStr

# Load the environment file relative to this backend package
BACKEND_DIR = Path(__file__).resolve().parents[2]
ENV_FILE = BACKEND_DIR / ".env"


class Settings(BaseSettings):
    APP_NAME: str = "Location Auto API"
    APP_ENV: str = "development"
    DATABASE_URL: str = "postgresql://location_user:location_pass@localhost:5432/location_auto"
    SECRET_KEY: SecretStr 
    algorithm: str = "HS256" #JSON web tokens
    access_token_expire_minutes: int = 30

    model_config = SettingsConfigDict(env_file=ENV_FILE, extra="ignore")


@lru_cache
def get_settings() -> Settings:
    return Settings()

# Defines Settings using BaseSettings 
# so environment variables (from your OS or .env) are read in one place with default fallbacks