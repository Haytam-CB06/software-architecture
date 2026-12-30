"""Stock changes for orders. Only the gateway calls these; the public cannot reach them."""

from collections import Counter

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Product
from ..schemas import InventoryAdjustRequest

router = APIRouter(prefix="/api/products")


def _lock_products(db: Session, product_ids: list[int]) -> dict[int, Product]:
    """
    Locks the rows until the transaction ends, so two buyers cannot both take the
    last item. Always in the same order, so two orders cannot block each other.
    """
    rows = (
        db.query(Product)
        .filter(Product.id.in_(product_ids))
        .order_by(Product.id)
        .with_for_update()
        .all()
    )
    return {product.id: product for product in rows}


def _add_up(payload: InventoryAdjustRequest) -> Counter:
    quantities: Counter = Counter()
    for item in payload.items:
        quantities[item.productId] += item.quantity
    return quantities


@router.post("/reserve")
def reserve(payload: InventoryAdjustRequest, db: Session = Depends(get_db)):
    """Takes stock for an order: all items or none. Answers with the current prices."""
    wanted = _add_up(payload)
    products = _lock_products(db, list(wanted))

    if missing := sorted(set(wanted) - set(products)):
        raise HTTPException(404, {"message": "A product is no longer for sale", "products": missing})
    if short := [
        {"productId": pid, "name": products[pid].name, "requested": qty, "available": products[pid].stock}
        for pid, qty in wanted.items()
        if products[pid].stock < qty
    ]:
        raise HTTPException(409, {"message": "Not enough in stock", "items": short})

    for pid, qty in wanted.items():
        products[pid].stock -= qty
    # Read before the commit: afterwards the rows are unlocked and may change.
    items = [
        {
            "productId": pid,
            "quantity": qty,
            "unitPrice": products[pid].price,
            "category": products[pid].category,
        }
        for pid, qty in wanted.items()
    ]
    db.commit()
    return {"reserved": True, "items": items}


@router.post("/release")
def release(payload: InventoryAdjustRequest, db: Session = Depends(get_db)):
    """Puts stock back when the order could not be saved."""
    quantities = _add_up(payload)
    for pid, product in _lock_products(db, list(quantities)).items():
        product.stock += quantities[pid]
    db.commit()
    return {"released": True}
