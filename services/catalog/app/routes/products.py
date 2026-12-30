from collections import Counter

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Response
from sqlalchemy import case, func, or_
from sqlalchemy.orm import Session

from .. import search
from ..database import SessionLocal, get_db
from ..models import Product, ProductReview
from ..schemas import ProductCreate, ProductOut, ProductUpdate

router = APIRouter(prefix="/api/products")


def find_product(product_id: int, db: Session = Depends(get_db)) -> Product:
    product = db.get(Product, product_id)
    if product is None:
        raise HTTPException(404, "Product not found")
    return product


def _parse_ids(raw: str | None) -> list[int]:
    return [int(part) for part in (raw or "").split(",") if part.strip().isdigit()]


def _with_ratings(db: Session, products: list[Product]) -> list[Product]:
    rows = (
        db.query(ProductReview.product_id, func.avg(ProductReview.rating), func.count())
        .filter(ProductReview.product_id.in_([product.id for product in products]))
        .group_by(ProductReview.product_id)
        .all()
    )
    ratings = {product_id: (round(float(average), 2), count) for product_id, average, count in rows}
    for product in products:
        product.rating_avg, product.rating_count = ratings.get(product.id, (None, 0))
    return products


def _update_search(product_id: int) -> None:
    """Runs after the answer is sent, so a slow Elasticsearch never slows the admin down."""
    with SessionLocal() as db:
        product = db.get(Product, product_id)
        if product is not None:
            search.index_products([product])


@router.get("", response_model=list[ProductOut])
def list_products(
    response: Response,
    skip: int = 0,
    limit: int = 20,
    q: str | None = None,
    category: str | None = None,
    min_price: float | None = None,
    max_price: float | None = None,
    in_stock_only: bool = False,
    ids: str | None = None,
    db: Session = Depends(get_db),
):
    query = db.query(Product)
    order = Product.id

    if wanted_ids := _parse_ids(ids):
        query = query.filter(Product.id.in_(wanted_ids))
    if q and q.strip():
        found = search.find_product_ids(q.strip())
        if found is None:  # Elasticsearch is down: search with SQL instead
            term = f"%{q.strip()}%"
            query = query.filter(
                or_(Product.name.ilike(term), Product.description.ilike(term), Product.category.ilike(term))
            )
        else:
            query = query.filter(Product.id.in_(found))
            if found:  # keep the best matches first, across all pages
                order = case({pid: rank for rank, pid in enumerate(found)}, value=Product.id)
    if category and category.strip():
        query = query.filter(Product.category == category.strip())
    if min_price is not None:
        query = query.filter(Product.price >= min_price)
    if max_price is not None:
        query = query.filter(Product.price <= max_price)
    if in_stock_only:
        query = query.filter(Product.stock > 0)

    response.headers["X-Total-Count"] = str(query.count())
    page = query.order_by(order).offset(max(skip, 0)).limit(max(1, min(limit, 100))).all()
    return _with_ratings(db, page)


@router.get("/categories", response_model=list[str])
def list_categories(db: Session = Depends(get_db)):
    rows = db.query(Product.category).filter(Product.category.isnot(None)).distinct()
    return sorted(category for (category,) in rows if category)


@router.get("/recommendations", response_model=list[ProductOut])
def recommend(
    product_id: int | None = None,
    wishlist_ids: str | None = None,
    limit: int = 8,
    db: Session = Depends(get_db),
):
    """Products from the same categories and price range as the ones the customer looks at."""
    liked_ids = _parse_ids(wishlist_ids) + ([product_id] if product_id else [])
    liked = db.query(Product).filter(Product.id.in_(liked_ids)).all() if liked_ids else []
    categories = Counter(product.category for product in liked if product.category)
    usual_price = sum(float(p.price) for p in liked) / len(liked) if liked else None

    def score(product: Product) -> tuple[float, int]:
        points = min(product.stock, 50) / 50
        if product.category in categories:
            points += 3 + categories[product.category] * 0.6
        if usual_price is not None:
            gap = abs(float(product.price) - usual_price) / max(usual_price, 1)
            points += max(0, 2.5 * (1 - gap))
        return points, -product.id

    candidates = (
        db.query(Product).filter(Product.stock > 0, Product.id.notin_(liked_ids)).order_by(Product.id).limit(400)
    )
    best = sorted(candidates, key=score, reverse=True)
    return _with_ratings(db, best[: max(1, min(limit, 24))])


@router.get("/{product_id}", response_model=ProductOut)
def get_product(product: Product = Depends(find_product), db: Session = Depends(get_db)):
    return _with_ratings(db, [product])[0]


@router.post("", response_model=ProductOut, status_code=201)
def create_product(payload: ProductCreate, tasks: BackgroundTasks, db: Session = Depends(get_db)):
    product = Product(**payload.model_dump())
    db.add(product)
    db.commit()
    tasks.add_task(_update_search, product.id)
    return product


@router.put("/{product_id}", response_model=ProductOut)
def update_product(
    payload: ProductUpdate,
    tasks: BackgroundTasks,
    product: Product = Depends(find_product),
    db: Session = Depends(get_db),
):
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(product, field, value)
    db.commit()
    tasks.add_task(_update_search, product.id)
    return _with_ratings(db, [product])[0]


@router.delete("/{product_id}", status_code=204)
def delete_product(tasks: BackgroundTasks, product: Product = Depends(find_product), db: Session = Depends(get_db)):
    tasks.add_task(search.delete_product, product.id)
    db.delete(product)
    db.commit()
