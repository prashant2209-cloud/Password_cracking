"""
config.py — Loads environment variables from .env file using pydantic-settings.
All application configuration is centralized here.
"""
from pydantic_settings import BaseSettings
from pydantic import Field


class Settings(BaseSettings):
    # JWT / Auth
    SECRET_KEY: str = Field(default="fallback-insecure-key-change-me")
    ALGORITHM: str = Field(default="HS256")
    ACCESS_TOKEN_EXPIRE_MINUTES: int = Field(default=1440)

    # Database
    DATABASE_URL: str = Field(default="sqlite:///./playground.db")

    # CORS
    ALLOWED_ORIGINS: str = Field(default="*")

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"

    def get_origins(self) -> list[str]:
        """Parse comma-separated ALLOWED_ORIGINS into a list."""
        if self.ALLOWED_ORIGINS == "*":
            return ["*"]
        return [o.strip() for o in self.ALLOWED_ORIGINS.split(",")]


# Singleton settings instance — import this everywhere
settings = Settings()
