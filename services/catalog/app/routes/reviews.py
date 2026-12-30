from fastapi import APIRouter, Depends, Header, HTTPException, Request, Response
from sqlalchemy import or_
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Product, ProductReview, ReviewHelpfulVote
from ..schemas import ReviewCreate, ReviewMetaOut, ReviewOut, ReviewUpdate
from .products import find_product

router = APIRouter(prefix="/api/products")

NEWEST = ProductReview.created_at.desc()
SORTS = {
    "highest": (ProductReview.rating.desc(), NEWEST),
    "lowest": (ProductReview.rating.asc(), NEWEST),
    "helpful": (ProductReview.helpful_votes.desc(), NEWEST),
}


def find_review(product_id: int, review_id: int, db: Session = Depends(get_db)) -> ProductReview:
    review = db.query(ProductReview).filter_by(id=review_id, product_id=product_id).first()
    if review is None:
        raise HTTPException(404, "Review not found")
    return review


def voter_key(request: Request, x_voter_key: str | None = Header(default=None)) -> str:
    """Each browser sends its own random key, so it can vote once per review."""
    fallback = f"ip:{request.client.host}" if request.client else "unknown"
    return ((x_voter_key or "").strip() or fallback)[:255]


def _require_author(review: ProductReview, name: str | None) -> None:
    if (name or "").strip().lower() != review.author_name.strip().lower():
        raise HTTPException(403, "Only the author can change this review")


# ----- For admins. The gateway checks the admin role before it calls these. -----


@router.get("/reviews", response_model=list[ReviewOut])
def list_all_reviews(
    response: Response, skip: int = 0, limit: int = 100, q: str | None = None, db: Session = Depends(get_db)
):
    query = db.query(ProductReview)
    if q and q.strip():
        term = f"%{q.strip()}%"
        query = query.filter(or_(ProductReview.author_name.ilike(term), ProductReview.comment.ilike(term)))
    response.headers["X-Total-Count"] = str(query.count())
    return query.order_by(NEWEST).offset(max(0, skip)).limit(max(1, min(limit, 250))).all()


@router.delete("/reviews/{review_id}", status_code=204)
def delete_any_review(review_id: int, db: Session = Depends(get_db)):
    review = db.get(ProductReview, review_id)
    if review is None:
        raise HTTPException(404, "Review not found")
    db.delete(review)
    db.commit()


# ----- For customers. -----


@router.get("/{product_id}/reviews", response_model=list[ReviewOut])
def list_reviews(
    response: Response,
    skip: int = 0,
    limit: int = 5,
    sort: str = "newest",
    product: Product = Depends(find_product),
    voter: str = Depends(voter_key),
    db: Session = Depends(get_db),
):
    query = db.query(ProductReview).filter_by(product_id=product.id)
    response.headers["X-Total-Count"] = str(query.count())
    reviews = (
        query.order_by(*SORTS.get(sort, (NEWEST,))).offset(max(0, skip)).limit(max(1, min(limit, 50))).all()
    )
    votes = db.query(ReviewHelpfulVote.review_id).filter(
        ReviewHelpfulVote.voter_key == voter,
        ReviewHelpfulVote.review_id.in_([review.id for review in reviews]),
    )
    voted = {review_id for (review_id,) in votes}
    for review in reviews:
        review.has_voted = review.id in voted
    return reviews


@router.get("/{product_id}/reviews/meta", response_model=ReviewMetaOut)
def count_reviews(product: Product = Depends(find_product), db: Session = Depends(get_db)):
    return {"totalCount": db.query(ProductReview).filter_by(product_id=product.id).count()}


@router.post("/{product_id}/reviews", response_model=ReviewOut, status_code=201)
def create_review(payload: ReviewCreate, product: Product = Depends(find_product), db: Session = Depends(get_db)):
    review = ProductReview(
        product_id=product.id,
        author_name=payload.author_name.strip(),
        rating=payload.rating,
        comment=(payload.comment or "").strip() or None,
        verified_purchase=int(payload.verified_purchase),
    )
    db.add(review)
    db.commit()
    return review


@router.put("/{product_id}/reviews/{review_id}", response_model=ReviewOut)
def update_review(
    payload: ReviewUpdate,
    force: bool = False,  # set by the gateway for admins only
    review: ProductReview = Depends(find_review),
    db: Session = Depends(get_db),
):
    if not force:
        _require_author(review, payload.author_name)
    review.rating = payload.rating
    review.comment = (payload.comment or "").strip() or None
    db.commit()
    return review


@router.delete("/{product_id}/reviews/{review_id}", status_code=204)
def delete_review(
    author_name: str | None = None,
    review: ProductReview = Depends(find_review),
    db: Session = Depends(get_db),
):
    _require_author(review, author_name)
    db.delete(review)
    db.commit()


@router.post("/{product_id}/reviews/{review_id}/helpful", response_model=ReviewOut)
def mark_helpful(
    review: ProductReview = Depends(find_review),
    voter: str = Depends(voter_key),
    db: Session = Depends(get_db),
):
    db.add(ReviewHelpfulVote(review_id=review.id, voter_key=voter))
    review.helpful_votes = ProductReview.helpful_votes + 1
    try:
        db.commit()
    except IntegrityError:  # the database allows one vote per browser and review
        db.rollback()
        raise HTTPException(409, "You already marked this review as helpful") from None
    review.has_voted = True
    return review
