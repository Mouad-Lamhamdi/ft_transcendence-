from fastapi import HTTPException
from sqlalchemy import delete, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models import Agency, AIDocument, Booking, Review, User, Vehicle
from app.schemas.fleet import VehicleCreate, VehicleUpdate
from app.services.audit_service import record_event


def list_vehicles(agency: Agency, db: Session):
    return db.scalars(select(Vehicle).where(Vehicle.agency_id == agency.id)
                      .order_by(Vehicle.id)).all()


def create_vehicle(agency: Agency, payload: VehicleCreate, db: Session, actor: User) -> Vehicle:
    vehicle = Vehicle(agency_id=agency.id, **payload.model_dump(exclude={"city"}),
                      city=payload.city or agency.city)
    db.add(vehicle)
    try:
        db.flush()
        record_event(
            db,
            "vehicle.created",
            f"Vehicle {vehicle.id} created",
            actor_id=actor.id,
            target_type="vehicle",
            target_id=vehicle.id,
            metadata={"agencyId": agency.id},
        )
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


def update_vehicle(
    agency: Agency, vehicle_id: int, payload: VehicleUpdate, db: Session, actor: User
):
    vehicle = _lock_vehicle(agency, vehicle_id, db)
    updates = payload.model_dump(exclude_unset=True)
    for field, value in updates.items():
        setattr(vehicle, field, value)
    record_event(
        db,
        "vehicle.updated",
        f"Vehicle {vehicle.id} updated",
        actor_id=actor.id,
        target_type="vehicle",
        target_id=vehicle.id,
        metadata={"fields": sorted(updates), "agencyId": agency.id},
    )
    db.commit()
    db.refresh(vehicle)
    return vehicle


def delete_vehicle(agency: Agency, vehicle_id: int, db: Session, actor: User) -> None:
    vehicle = _lock_vehicle(agency, vehicle_id, db)
    if db.scalar(select(Booking.id).where(Booking.vehicle_id == vehicle.id).limit(1)) is not None:
        raise HTTPException(409, "Vehicle has booking history. Set isAvailable to false instead.")
    record_event(
        db,
        "vehicle.deleted",
        f"Vehicle {vehicle.id} deleted",
        actor_id=actor.id,
        target_type="vehicle",
        target_id=vehicle.id,
        metadata={"agencyId": agency.id},
    )
    # The reviews and the AI text of this car have no use without it.
    db.execute(delete(Review).where(Review.vehicle_id == vehicle.id))
    db.execute(delete(AIDocument).where(
        AIDocument.source == "vehicle", AIDocument.source_id == vehicle.catalog_id
    ))
    db.delete(vehicle)
    db.commit()
