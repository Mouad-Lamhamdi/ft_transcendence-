from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.ai.llm_client import LLMError
from app.core.database import get_db
from app.core.deps import get_current_user
from app.models import Review, User
from app.models.review import HIDDEN_BY_ADMIN
from app.services.vehicle_service import find_vehicle
from app.schemas.review import ReviewCreate, ReviewResponse, ReviewSummary
from app.services import rate_limit
from app.services.review_ai import REASONS, analyze_review
from app.services.audit_service import record_event

router = APIRouter(prefix="/cars/{slug}/reviews", tags=["reviews"])


def get_vehicle_id(slug: str, db: Session = Depends(get_db)) -> int:
    return find_vehicle(slug, db)["id"]


@router.get("", response_model=list[ReviewResponse])
def list_reviews(vehicle_id: int = Depends(get_vehicle_id), db: Session = Depends(get_db)):
    return db.scalars(
        select(Review)
        .where(Review.vehicle_id == vehicle_id, Review.status == "published")
        .order_by(Review.created_at.desc())
    ).all()


@router.get("/summary", response_model=ReviewSummary)
def review_summary(vehicle_id: int = Depends(get_vehicle_id), db: Session = Depends(get_db)):
    """Count the published reviews of a car by sentiment."""
    rows = db.execute(
        select(Review.sentiment, func.count())
        .where(
            Review.vehicle_id == vehicle_id,
            Review.status == "published",
            Review.sentiment.is_not(None),
        )
        .group_by(Review.sentiment)
    ).all()
    counts = {sentiment: count for sentiment, count in rows}
    total = sum(counts.values())
    positive = counts.get("positive", 0)
    return ReviewSummary(
        total=total,
        positive=positive,
        neutral=counts.get("neutral", 0),
        negative=counts.get("negative", 0),
        positive_percent=round(100 * positive / total) if total else 0,
    )


@router.post("", response_model=ReviewResponse, status_code=201)
async def add_review(
    body: ReviewCreate,
    vehicle_id: int = Depends(get_vehicle_id),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    user_id = user.id

    review = db.scalar(
        select(Review).where(Review.vehicle_id == vehicle_id, Review.user_id == user_id)
    )
    if review is not None and review.status == "published":
        raise HTTPException(status_code=409, detail="You already reviewed this car")
    if review is not None and review.moderation_reason == HIDDEN_BY_ADMIN:
        raise HTTPException(status_code=403, detail="An administrator hid your review of this car")

    rate_limit.check_daily_budget(db, user_id)
    rate_limit.check_requests_per_minute(db, user_id)

    usage = {}
    try:
        analysis = await analyze_review(body.comment, usage)
    except LLMError as error:
        # Never publish a review that was not checked
        raise HTTPException(status_code=503, detail=str(error))
    finally:
        tokens = usage.get("input_tokens", 0) + usage.get("output_tokens", 0)
        rate_limit.add_tokens(user_id, tokens)

    if review is None:
        review = Review(vehicle_id=vehicle_id, user_id=user_id)
        db.add(review)
    review.rating = body.rating
    review.comment = body.comment
    review.sentiment = analysis.sentiment
    review.status = "published" if analysis.category == "ok" else "hidden"
    review.moderation_reason = REASONS.get(analysis.category)

    try:
        db.flush()
        record_event(
            db,
            "review.created",
            f"Review {review.id} submitted",
            actor_id=user.id,
            target_type="review",
            target_id=review.id,
            metadata={"vehicleId": vehicle_id, "status": review.status},
        )
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="You already reviewed this car")
    db.refresh(review)
    return review