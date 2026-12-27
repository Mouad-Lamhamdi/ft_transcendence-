from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models import Agency, Booking, Vehicle
from app.schemas.fleet import VehicleCreate, VehicleUpdate


def list_vehicles(agency: Agency, db: Session):
    return db.scalars(select(Vehicle).where(Vehicle.agency_id == agency.id)
                      .order_by(Vehicle.id)).all()


def create_vehicle(agency: Agency, payload: VehicleCreate, db: Session) -> Vehicle:
    vehicle = Vehicle(agency_id=agency.id, **payload.model_dump(exclude={"city"}),
                      city=payload.city or agency.city)
    db.add(vehicle)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        if getattr(exc.orig, "sqlstate", None) == "23505":
            raise HTTPException(409, "Vehicle slug already taken") from exc
        raise
    db.refresh(vehicle)
    return vehicle


def _lock_vehicle(agency: Agency, vehicle_id: int, db: Session) -> Vehicle:
    # Serialize mutations with booking creation on the same vehicle row.
    vehicle = db.scalar(select(Vehicle).where(
        Vehicle.agency_id == agency.id, Vehicle.id == vehicle_id
    ).with_for_update())
    if vehicle is None:
        raise HTTPException(404, "Vehicle not found in agency")
    return vehicle


def update_vehicle(agency: Agency, vehicle_id: int, payload: VehicleUpdate, db: Session):
    vehicle = _lock_vehicle(agency, vehicle_id, db)
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(vehicle, field, value)
    db.commit()
    db.refresh(vehicle)
    return vehicle


def delete_vehicle(agency: Agency, vehicle_id: int, db: Session) -> None:
    vehicle = _lock_vehicle(agency, vehicle_id, db)
    if db.scalar(select(Booking.id).where(Booking.vehicle_id == vehicle.id).limit(1)) is not None:
        raise HTTPException(409, "Vehicle has booking history. Set isAvailable to false instead.")
    db.delete(vehicle)
    db.commit()
