import os
import sys
from pathlib import Path

# Set before the app is imported: a throw-away database, and an Elasticsearch that is not there.
os.environ["DATABASE_URL"] = os.getenv("TEST_DATABASE_URL", "sqlite:///./test.db")
os.environ["ELASTICSEARCH_URL"] = "http://127.0.0.1:1"
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import pytest
from fastapi.testclient import TestClient

from app.database import SessionLocal, engine
from app.main import app
from app.models import Base, Product


@pytest.fixture
def client():
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    with SessionLocal() as db:
        db.add_all(
            [
                Product(name="Desk lamp", category="Study", price=349.90, stock=5),
                Product(name="Kettle", category="Kitchen", price=600, stock=1),
            ]
        )
        db.commit()
    yield TestClient(app)  # no "with": the search watcher must not start in tests
    Base.metadata.drop_all(engine)
    engine.dispose()
