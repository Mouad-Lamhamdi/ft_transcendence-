from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models import Agency, User
from app.schemas.agency import AgencyCreate, AgencyUpdate
from app.services.audit_service import record_event


def list_agencies(user: User, db: Session):
    query = select(Agency).order_by(Agency.id)
    if user.role != "admin":
        query = query.where(Agency.owner_id == user.id)
    return db.scalars(query).all()


def managed_agency(agency_id: int, user: User, db: Session) -> Agency:
    agency = db.get(Agency, agency_id)
    if agency is None:
        raise HTTPException(404, "Agency not found")
    if user.role != "admin" and agency.owner_id != user.id:
        raise HTTPException(403, "Forbidden")
    return agency


def _save(agency: Agency, db: Session) -> Agency:
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        if getattr(exc.orig, "sqlstate", None) == "23505":
            raise HTTPException(409, "Agency name already taken") from exc
        raise
    db.refresh(agency)
    return agency


def create_agency(payload: AgencyCreate, user: User, db: Session) -> Agency:
    agency = Agency(owner_id=user.id, **payload.model_dump())
    db.add(agency)
    try:
        db.flush()
    except IntegrityError as exc:
        db.rollback()
        if getattr(exc.orig, "sqlstate", None) == "23505":
            raise HTTPException(409, "Agency name already taken") from exc
        raise
    record_event(
        db,
        "agency.created",
        f"Agency {agency.id} created",
        actor_id=user.id,
        target_type="agency",
        target_id=agency.id,
    )
    return _save(agency, db)


def update_agency(
    agency: Agency, payload: AgencyUpdate, db: Session, actor: User
) -> Agency:
    updates = payload.model_dump(exclude_unset=True)
    for field, value in updates.items():
        setattr(agency, field, value)
    record_event(
        db,
        "agency.updated",
        f"Agency {agency.id} updated",
        actor_id=actor.id,
        target_type="agency",
        target_id=agency.id,
        metadata={"fields": sorted(updates)},
    )
    return _save(agency, db)
