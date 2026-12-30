"""Fills an empty catalog with the demo products:  python -m app.seed"""

from itertools import count

from . import search
from .database import Base, SessionLocal, engine
from .demo_products import FULL_PHOTOS, REVIEWS, SHELVES
from .models import Product, ProductReview


def demo_products() -> list[Product]:
    products = []
    customer = count()
    for category, lines in SHELVES.items():
        for line in lines.strip().splitlines():
            photo, name, description, price, stock = line.split("|")
            product = Product(
                name=name,
                description=description,
                category=category,
                price=price,
                stock=int(stock),
                image_url=f"/products/{photo}.{'jpg' if photo in FULL_PHOTOS else 'webp'}",
            )
            product.reviews = [
                ProductReview(
                    author_name=f"Demo Customer {next(customer) % 12 + 1}",
                    rating=rating,
                    comment=comment,
                    verified_purchase=1,
                )
                for rating, comment in REVIEWS.get(photo, [])
            ]
            products.append(product)
    return products


def main() -> None:
    Base.metadata.create_all(engine)
    with SessionLocal() as db:
        if db.query(Product).first():
            print("catalog: already has products, nothing added")
            return
        products = demo_products()
        db.add_all(products)
        db.commit()
        indexed = search.index_products(products)
    note = "" if indexed else " (search index follows when Elasticsearch is ready)"
    print(f"catalog: {len(products)} demo products added{note}")


if __name__ == "__main__":
    main()
