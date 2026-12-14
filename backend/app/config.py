"""
Radiology Platform - Backend Configuration
Loads settings from backend/.env
"""

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    # Database
    DATABASE_URL: str

    # Orthanc / OHIF
    ORTHANC_URL: str = "http://127.0.0.1:8042"
    OHIF_URL: str = "http://127.0.0.1:8042/ohif/viewer"

    # JWT
    JWT_SECRET: str = "change-me-later"
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRE_MINUTES: int = 480

    # App
    APP_NAME: str = "Radiology Platform"
    APP_ENV: str = "development"
        # Watcher / auto-ingest
    AUTO_INGEST_API_KEY: str = ""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )


settings = Settings()