from datetime import UTC, datetime

from fastapi import HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session, joinedload

from app.models import Agency, AuditEvent, Booking, Review, User, Vehicle
from app.models.review import HIDDEN_BY_ADMIN
from app.schemas.admin import AdminOverview, AdminReviewResponse
from app.schemas.booking import BookingResponse
from app.services.audit_service import purge_expired_events, record_event
from app.services.booking_service import _response


def overview(db: Session) -> AdminOverview:
    return AdminOverview(
        users=db.scalar(select(func.count()).select_from(User)) or 0,
        customers=db.scalar(select(func.count()).select_from(User).where(User.role == "customer")) or 0,
        agency_owners=db.scalar(
            select(func.count()).select_from(User).where(User.role == "agency")
        ) or 0,
        admins=db.scalar(select(func.count()).select_from(User).where(User.role == "admin")) or 0,
        bookings=db.scalar(select(func.count()).select_from(Booking)) or 0,
        active_bookings=db.scalar(
            select(func.count()).select_from(Booking).where(
                Booking.status == "confirmed",
                Booking.end_date > datetime.now(UTC).date(),
            )
        ) or 0,
        agencies=db.scalar(select(func.count()).select_from(Agency)) or 0,
        vehicles=db.scalar(select(func.count()).select_from(Vehicle)) or 0,
        available_vehicles=db.scalar(
            select(func.count()).select_from(Vehicle).where(Vehicle.is_available.is_(True))
        ) or 0,
        reviews=db.scalar(select(func.count()).select_from(Review)) or 0,
        hidden_reviews=db.scalar(
            select(func.count()).select_from(Review).where(Review.status == "hidden")
        ) or 0,
    )


def list_activity(db: Session, limit: int) -> list[AuditEvent]:
    purge_expired_events(db)
    db.commit()
    return list(
        db.scalars(
            select(AuditEvent)
            .order_by(AuditEvent.created_at.desc(), AuditEvent.id.desc())
            .limit(limit)
        )
    )


def list_bookings(db: Session) -> list[BookingResponse]:
    bookings = db.scalars(
        select(Booking)
        .options(joinedload(Booking.vehicle))
        .order_by(Booking.created_at.desc(), Booking.id.desc())
    )
    return [_response(booking) for booking in bookings]


def list_reviews(db: Session) -> list[AdminReviewResponse]:
    reviews = db.scalars(
        select(Review)
        .options(joinedload(Review.user), joinedload(Review.vehicle))
        .order_by(Review.created_at.desc(), Review.id.desc())
    )
    return [
        AdminReviewResponse(
            id=review.id,
            vehicle_id=review.vehicle_id,
            vehicle_title=review.vehicle.title,
            author=review.author,
            rating=review.rating,
            comment=review.comment,
            sentiment=review.sentiment,
            status=review.status,
            moderation_reason=review.moderation_reason,
            created_at=review.created_at,
        )
        for review in reviews
    ]


def moderate_review(review_id: int, status: str, actor: User, db: Session) -> AdminReviewResponse:
    review = db.get(Review, review_id, with_for_update=True)
    if review is None:
        raise HTTPException(404, "Review not found")
    previous_status = review.status
    review.status = status
    review.moderation_reason = HIDDEN_BY_ADMIN if status == "hidden" else None
    record_event(
        db,
        "review.moderated",
        f"Review {review.id} {status}",
        actor_id=actor.id,
        target_type="review",
        target_id=review.id,
        metadata={"previousStatus": previous_status, "status": status},
    )
    db.commit()
    db.refresh(review)
    return AdminReviewResponse(
        id=review.id,
        vehicle_id=review.vehicle_id,
        vehicle_title=review.vehicle.title,
        author=review.author,
        rating=review.rating,
        comment=review.comment,
        sentiment=review.sentiment,
        status=review.status,
        moderation_reason=review.moderation_reason,
        created_at=review.created_at,
    )
