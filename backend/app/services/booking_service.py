from datetime import UTC, datetime
from decimal import Decimal

from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session, contains_eager, selectinload

from app.models import Agency, Booking, User, Vehicle
from app.schemas.booking import BookingCreate, BookingResponse
from app.services.audit_service import record_event
from app.services.vehicle_service import find_vehicle

INSURANCE_PER_DAY = Decimal("14.00")
SERVICE_FEE = Decimal("18.00")


def _response(booking: Booking) -> BookingResponse:
    car = booking.vehicle
    upcoming = booking.start_date > datetime.now(UTC).date()
    return BookingResponse(
        id=str(booking.id),
        car_id=car.slug or f"car-{car.id}",
        car_name=car.title,
        car_category=car.category,
        car_image=car.image_url or "",
        pickup_date=booking.start_date,
        return_date=booking.end_date,
        days=(booking.end_date - booking.start_date).days,
        price_per_day=booking.daily_rate,
        include_insurance=booking.include_insurance,
        total_price=booking.total_price,
        pickup_location=car.pickup_location or car.city,
        status="Cancelled" if booking.status == "cancelled" else (
            "Upcoming" if upcoming else "Confirmed"
        ),
        created_at=booking.created_at,
    )


def create_booking(payload: BookingCreate, user: User, db: Session) -> BookingResponse:
    # All writers lock the same vehicle, even when the first booking has no
    # existing rows to lock. At PostgreSQL READ COMMITTED the next statement
    # sees any reservation committed by the previous lock holder.
    car = find_vehicle(str(payload.car_id), db, lock=True)
    if not car["is_available"]:
        raise HTTPException(409, "Car is unavailable")

    # Half-open dates allow another customer to pick up on the return date.
    conflict = db.scalar(select(Booking.id).where(
        Booking.vehicle_id == car["id"],
        Booking.status != "cancelled",
        Booking.start_date < payload.return_date,
        Booking.end_date > payload.pickup_date,
    ).limit(1))
    if conflict is not None:
        raise HTTPException(409, "Car is already booked for these dates")

    days = (payload.return_date - payload.pickup_date).days
    rate = Decimal(str(car["daily_price"])).quantize(Decimal("0.01"))
    coverage = INSURANCE_PER_DAY if payload.include_insurance else Decimal("0")
    booking = Booking(
        vehicle_id=car["id"],
        user_id=user.id,
        start_date=payload.pickup_date,
        end_date=payload.return_date,
        daily_rate=rate,
        include_insurance=payload.include_insurance,
        total_price=days * (rate + coverage) + SERVICE_FEE,
    )
    db.add(booking)
    db.flush()
    response = _response(booking)
    record_event(
        db,
        "booking.created",
        f"Booking {booking.id} created",
        actor_id=user.id,
        target_type="booking",
        target_id=booking.id,
        metadata={"vehicleId": booking.vehicle_id},
    )
    db.commit()
    return response


def my_bookings(user: User, db: Session) -> list[BookingResponse]:
    query = (
        select(Booking)
        .where(Booking.user_id == user.id)
        .options(selectinload(Booking.vehicle))
        .order_by(Booking.created_at.desc(), Booking.id.desc())
    )
    return [_response(booking) for booking in db.scalars(query)]


def agency_bookings(agency: Agency, db: Session) -> list[BookingResponse]:
    query = (
        select(Booking)
        .join(Booking.vehicle)
        .where(Vehicle.agency_id == agency.id)
        .options(contains_eager(Booking.vehicle))
        .order_by(Booking.created_at.desc(), Booking.id.desc())
    )
    return [_response(booking) for booking in db.scalars(query)]


def _owned_booking(booking_id: int, user: User, db: Session, *, lock=False) -> Booking:
    booking = db.get(Booking, booking_id, with_for_update=lock)
    if booking is None:
        raise HTTPException(404, "Booking not found")
    if booking.user_id != user.id and user.role != "admin":
        raise HTTPException(403, "Forbidden")
    return booking


def get_booking(booking_id: int, user: User, db: Session) -> BookingResponse:
    return _response(_owned_booking(booking_id, user, db))


def cancel_booking(booking_id: int, user: User, db: Session) -> BookingResponse:
    booking = _owned_booking(booking_id, user, db, lock=True)
    if booking.status == "cancelled":
        return _response(booking)
    if booking.end_date <= datetime.now(UTC).date():
        raise HTTPException(409, "Cannot cancel a finished rental")
    booking.status = "cancelled"
    response = _response(booking)
    record_event(
        db,
        "booking.cancelled",
        f"Booking {booking.id} cancelled",
        actor_id=user.id,
        target_type="booking",
        target_id=booking.id,
        metadata={"customerId": booking.user_id, "vehicleId": booking.vehicle_id},
    )
    db.commit()
    return response
