"""
database.py — SQLAlchemy engine, session factory, and Base declarative class.
All ORM models import Base from here to register with the same metadata.
"""
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, DeclarativeBase
from app.config import settings


# SQLite needs check_same_thread=False for FastAPI's async nature
engine = create_engine(
    settings.DATABASE_URL,
    connect_args={"check_same_thread": False},
    echo=False,  # Set to True to log all SQL queries (useful for debugging)
)

# Session factory — each request gets its own session via get_db()
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


class Base(DeclarativeBase):
    """Base class for all ORM models."""
    pass


def get_db():
    """
    FastAPI dependency that yields a DB session per request,
    then closes it automatically when the request finishes.
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def create_tables():
    """Create all tables defined by ORM models. Called at app startup."""
    # Import models here so Base registers them before create_all()
    from app.models import user, experiment, wordlist  # noqa: F401
    Base.metadata.create_all(bind=engine)
