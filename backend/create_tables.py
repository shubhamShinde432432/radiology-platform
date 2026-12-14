"""
Radiology Platform - One-time table creation script.

Run this ONCE from the backend folder:

    python create_tables.py

It creates all tables defined in app/models.py
inside the PostgreSQL database configured in .env.
"""

from app.database import Base, engine
from app import models  # noqa: F401  (import registers all models with Base)


def main() -> None:
    print("Creating tables in PostgreSQL...")
    Base.metadata.create_all(bind=engine)
    print("Done.")
    print("Tables in metadata:")
    for name in sorted(Base.metadata.tables.keys()):
        print(f"  - {name}")


if __name__ == "__main__":
    main()