"""
Radiology Platform - Database Session / Engine
Uses SQLAlchemy 2.0 with psycopg (v3) driver.
"""

from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

from app.config import settings


engine = create_engine(
    settings.DATABASE_URL,
    pool_pre_ping=True,
    pool_recycle=300,
    echo=False,
    future=True,
)


SessionLocal = sessionmaker(
    bind=engine,
    autocommit=False,
    autoflush=False,
    future=True,
)


Base = declarative_base()


def get_db():
    """
    FastAPI dependency that yields a SQLAlchemy session.
    Closes the session automatically when the request ends.
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()