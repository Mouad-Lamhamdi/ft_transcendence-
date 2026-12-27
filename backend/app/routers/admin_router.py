from typing import Annotated

from fastapi import APIRouter, Depends, Path, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import require_role
from app.models import User
from app.schemas.admin import (
    AdminAuditEventResponse,
    AdminOverview,
    AdminReviewResponse,
    ReviewModerationUpdate,
)
from app.schemas.booking import BookingResponse
from app.services import admin_service

router = APIRouter(prefix="/admin", tags=["admin"])
AdminUser = Annotated[User, Depends(require_role("admin"))]
Database = Annotated[Session, Depends(get_db)]
ReviewId = Annotated[int, Path(gt=0, le=2_147_483_647)]


@router.get("/overview", response_model=AdminOverview)
def get_overview(_: AdminUser, db: Database):
    return admin_service.overview(db)


@router.get("/activity", response_model=list[AdminAuditEventResponse])
def get_activity(
    _: AdminUser,
    db: Database,
    limit: Annotated[int, Query(ge=1, le=200)] = 100,
):
    return admin_service.list_activity(db, limit)


@router.get("/bookings", response_model=list[BookingResponse])
def get_bookings(_: AdminUser, db: Database):
    return admin_service.list_bookings(db)


@router.get("/reviews", response_model=list[AdminReviewResponse])
def get_reviews(_: AdminUser, db: Database):
    return admin_service.list_reviews(db)


@router.patch("/reviews/{review_id}", response_model=AdminReviewResponse)
def patch_review(
    review_id: ReviewId,
    payload: ReviewModerationUpdate,
    admin: AdminUser,
    db: Database,
):
    return admin_service.moderate_review(review_id, payload.status, admin, db)
