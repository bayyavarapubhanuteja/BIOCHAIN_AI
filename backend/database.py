"""Database configuration and session management for BioChain AI."""

import os
from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

default_db = "sqlite:////tmp/biochain.db" if os.getenv("VERCEL") else "sqlite:///./biochain.db"
DATABASE_URL = os.getenv("DATABASE_URL", default_db)

connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}

engine = create_engine(DATABASE_URL, connect_args=connect_args, future=True)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine, future=True)
Base = declarative_base()

_db_initialized = False


def ensure_db_initialized() -> None:
    """Create tables and seed demonstration data once per process."""
    global _db_initialized
    if _db_initialized:
        return
    from data.seed_data import seed_database
    import models.entities  # noqa: F401

    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()
    _db_initialized = True


def get_db():
    """Yield a SQLAlchemy database session."""
    ensure_db_initialized()
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
