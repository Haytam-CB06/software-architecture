from concurrent.futures import ThreadPoolExecutor

import pytest

from app.database import engine


def stock(client, product_id):
    return client.get(f"/api/products/{product_id}").json()["stock"]


def items(*pairs):
    return {"items": [{"productId": pid, "quantity": qty} for pid, qty in pairs]}


def test_health_shows_database_and_search(client):
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok", "service": "catalog", "database": "up", "search": "down"}


def test_health_is_503_when_the_database_is_down(client, monkeypatch):
    monkeypatch.setattr("app.main.is_database_up", lambda: False)
    assert client.get("/health").status_code == 503


def test_reserve_takes_stock_and_answers_with_catalog_prices(client):
    response = client.post("/api/products/reserve", json=items((1, 2), (1, 1)))
    assert response.status_code == 200
    assert response.json()["items"] == [
        {"productId": 1, "quantity": 3, "unitPrice": 349.9, "category": "Study"}
    ]
    assert stock(client, 1) == 2


def test_reserve_is_all_or_nothing(client):
    response = client.post("/api/products/reserve", json=items((1, 1), (2, 9)))
    assert response.status_code == 409
    assert response.json()["message"] == "Not enough in stock"
    assert response.json()["items"][0]["available"] == 1
    assert stock(client, 1) == 5


def test_release_puts_stock_back(client):
    client.post("/api/products/reserve", json=items((1, 3)))
    client.post("/api/products/release", json=items((1, 3)))
    assert stock(client, 1) == 5


@pytest.mark.skipif(engine.dialect.name != "postgresql", reason="SQLite cannot lock single rows")
def test_only_one_buyer_gets_the_last_item(client):
    def buy(_):
        return client.post("/api/products/reserve", json=items((2, 1))).status_code

    with ThreadPoolExecutor(8) as pool:
        answers = list(pool.map(buy, range(8)))
    assert sorted(answers) == [200] + [409] * 7
    assert stock(client, 2) == 0


def test_search_still_works_without_elasticsearch(client):
    response = client.get("/api/products", params={"q": "lamp"})
    assert [product["name"] for product in response.json()] == ["Desk lamp"]
    assert response.headers["X-Total-Count"] == "1"


def test_search_keeps_the_best_match_first(client, monkeypatch):
    monkeypatch.setattr("app.search.find_product_ids", lambda _: [2, 1])
    response = client.get("/api/products", params={"q": "anything"})
    assert [product["id"] for product in response.json()] == [2, 1]


def test_search_without_results_is_empty(client, monkeypatch):
    monkeypatch.setattr("app.search.find_product_ids", lambda _: [])
    assert client.get("/api/products", params={"q": "zzz"}).json() == []


def test_admin_can_add_change_and_delete_a_product(client):
    new = {"name": "Mug", "category": "Kitchen", "price": "89.90", "stock": 10}
    created = client.post("/api/products", json=new)
    assert created.status_code == 201
    path = f"/api/products/{created.json()['id']}"
    assert client.put(path, json={"stock": 3}).json()["stock"] == 3
    assert client.delete(path).status_code == 204
    assert client.get(path).status_code == 404


def test_reviews_count_votes_and_only_change_for_their_author(client):
    review = client.post(
        "/api/products/1/reviews", json={"author_name": "Demo Customer 1", "rating": 4, "comment": "Bright"}
    ).json()
    path = f"/api/products/1/reviews/{review['id']}"
    vote = {"X-Voter-Key": "browser-1"}

    assert client.post(f"{path}/helpful", headers=vote).json()["helpful_votes"] == 1
    assert client.post(f"{path}/helpful", headers=vote).status_code == 409
    assert client.get("/api/products/1/reviews", headers=vote).json()[0]["has_voted"] is True
    assert client.get("/api/products/1").json()["rating_avg"] == 4

    assert client.put(path, json={"author_name": "Someone else", "rating": 1}).status_code == 403
    assert client.delete(path, params={"author_name": "Someone else"}).status_code == 403
    assert client.delete(path, params={"author_name": "demo customer 1"}).status_code == 204


def test_recommendations_prefer_the_same_category(client):
    client.post("/api/products", json={"name": "Notebook", "category": "Study", "price": 90, "stock": 9})
    first = client.get("/api/products/recommendations", params={"product_id": 1}).json()[0]
    assert first["name"] == "Notebook"
