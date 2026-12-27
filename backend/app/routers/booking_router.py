from typing import Annotated

from fastapi import APIRouter, Depends, Path, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_user, require_role
from app.models import User
from app.schemas.booking import BookingCreate, BookingResponse
from app.services import booking_service

router = APIRouter(prefix="/bookings", tags=["bookings"])
Database = Annotated[Session, Depends(get_db)]
CurrentUser = Annotated[User, Depends(get_current_user)]
BookingId = Annotated[int, Path(gt=0, le=2_147_483_647)]


@router.post("", status_code=status.HTTP_201_CREATED)
def create_booking(
    payload: BookingCreate, user: Annotated[User, Depends(require_role("customer"))], db: Database
) -> BookingResponse:
    return booking_service.create_booking(payload, user, db)


@router.get("/me")
def my_bookings(user: CurrentUser, db: Database) -> list[BookingResponse]:
    return booking_service.my_bookings(user, db)


@router.get("/{booking_id}")
def get_booking(booking_id: BookingId, user: CurrentUser, db: Database) -> BookingResponse:
    return booking_service.get_booking(booking_id, user, db)


@router.patch("/{booking_id}/cancel")
def cancel_booking(booking_id: BookingId, user: CurrentUser, db: Database) -> BookingResponse:
    return booking_service.cancel_booking(booking_id, user, db)
