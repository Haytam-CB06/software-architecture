"""Talks to Elasticsearch. Search is a helper here: when it is down, the shop
still works and products.py searches with SQL instead."""

import json
import logging
import os
import threading
import time
from typing import Iterable

import requests

from .models import Product

logger = logging.getLogger("catalog.search")

ELASTICSEARCH_URL = os.getenv("ELASTICSEARCH_URL", "http://localhost:9200").rstrip("/")
INDEX = os.getenv("ELASTICSEARCH_INDEX", "products")
MAX_RESULTS = 200
CHECK_EVERY_SECONDS = 10
CHECK_WHILE_DOWN_SECONDS = 2  # so search is back soon after Elasticsearch is

_available = threading.Event()

# Only what is needed to find a product. Price and stock always come from
# Postgres, so search can never show an old price.
MAPPING = {
    "mappings": {
        "properties": {
            "name": {"type": "text"},
            "description": {"type": "text"},
            "category": {"type": "text"},
        }
    }
}


def _call(method: str, path: str = "", timeout: float = 2, **options) -> requests.Response | None:
    """Returns None when Elasticsearch gives no answer."""
    try:
        return requests.request(method, f"{ELASTICSEARCH_URL}/{path}", timeout=timeout, **options)
    except requests.RequestException:
        return None


def is_available() -> bool:
    """What the background watcher saw last. Never waits, so health checks stay fast."""
    return _available.is_set()


def _document(product: Product) -> dict:
    return {
        "name": product.name,
        "description": product.description or "",
        "category": product.category or "",
    }


def index_products(products: Iterable[Product]) -> bool:
    """Adds or replaces products in the index, all in one request."""
    lines: list[str] = []
    for product in products:
        lines.append(json.dumps({"index": {"_id": str(product.id)}}))
        lines.append(json.dumps(_document(product)))
    _call("PUT", INDEX, json=MAPPING)  # answers 400 when the index already exists
    if not lines:
        return True
    response = _call(
        "POST",
        f"{INDEX}/_bulk?refresh=true",
        timeout=10,
        data=("\n".join(lines) + "\n").encode(),
        headers={"Content-Type": "application/x-ndjson"},
    )
    return response is not None and response.ok


def delete_product(product_id: int) -> None:
    _call("DELETE", f"{INDEX}/_doc/{product_id}")


def _search(query: str, timeout: float) -> list[int] | None:
    body = {
        "size": MAX_RESULTS,
        "_source": False,
        "query": {
            "multi_match": {
                "query": query,
                "fields": ["name^3", "category^2", "description"],
                "fuzziness": "AUTO",
            }
        },
    }
    response = _call("POST", f"{INDEX}/_search", timeout=timeout, json=body)
    if response is None or not response.ok:
        return None
    return [int(hit["_id"]) for hit in response.json()["hits"]["hits"]]


def find_product_ids(query: str) -> list[int] | None:
    """Best matches first. None means "search is not available"."""
    if not is_available():
        return None  # known to be down: do not make the customer wait for it
    found = _search(query, timeout=2)
    if found is None:
        logger.warning("Elasticsearch gave no answer, searching with SQL instead")
        _available.clear()
    return found


def _bring_back(session_factory) -> bool:
    """Refills the index, because products may have changed while search was away."""
    with session_factory() as db:
        if not index_products(db.query(Product).all()):
            return False
    # The first search after a start is slow. Do it now, not for a customer.
    return _search("warm up", timeout=30) is not None


def watch(session_factory) -> None:
    """Checks Elasticsearch every few seconds, in the background."""

    def run() -> None:
        while True:
            try:
                response = _call("GET", timeout=2)
                answers = response is not None and response.ok
                if not answers and is_available():
                    logger.warning("Elasticsearch is down, searching with SQL")
                    _available.clear()
                elif answers and not is_available() and _bring_back(session_factory):
                    logger.info("Elasticsearch is ready")
                    _available.set()
            except Exception as error:  # the watcher must keep running whatever happens
                logger.warning("search check failed: %s", error)
            time.sleep(CHECK_EVERY_SECONDS if is_available() else CHECK_WHILE_DOWN_SECONDS)

    threading.Thread(target=run, daemon=True).start()
