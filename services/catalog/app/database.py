import os

from dotenv import load_dotenv
from sqlalchemy import create_engine, text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import declarative_base, sessionmaker

load_dotenv()

DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "postgresql://postgres:password@localhost:5432/catalog",
)

# Give up after 2 seconds when Postgres is down, so the shop answers quickly.
# The tests use SQLite, which does not know these options.
_options = (
    {"pool_pre_ping": True, "pool_timeout": 3, "connect_args": {"connect_timeout": 2}}
    if DATABASE_URL.startswith("postgresql")
    else {}
)
engine = create_engine(DATABASE_URL, **_options)
SessionLocal = sessionmaker(autoflush=False, bind=engine)

Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def is_database_up() -> bool:
    """Really asks the database, rather than only reporting that this program runs."""
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))
        return True
    except SQLAlchemyError:
        return False
