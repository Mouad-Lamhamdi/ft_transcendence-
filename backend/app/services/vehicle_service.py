from functools import lru_cache

from fastapi import HTTPException, status
from sqlalchemy import MetaData, Table, select
from sqlalchemy.engine import Connection, Engine, RowMapping
from sqlalchemy.orm import Session

from app.models.vehicle import Vehicle
from app.schemas.vehicle import CarResponse


@lru_cache(maxsize=4)
def _vehicle_table(bind: Engine | Connection) -> Table:
    # Temporary read adapter for the base and AI/HAMZA schemas. Reflect once per
    # bind without adding columns to the ORM model or changing existing tables.
    return Table(Vehicle.__tablename__, MetaData(), autoload_with=bind, resolve_fks=False)


def _car(row: RowMapping) -> CarResponse:
    return CarResponse(
        id=row.get("slug") or f"car-{row['id']}",
        make=row.get("make") or "",
        model=row.get("model") or "",
        name=row["title"],
        category=row["category"],
        year=row.get("year"),
        price_per_day=row["daily_price"],
        fuel=row.get("fuel"),
        transmission=row.get("transmission"),
        seats=row.get("seats"),
        horsepower=row.get("horsepower"),
        range_or_consumption=row.get("range_or_consumption") or "",
        location=row.get("pickup_location") or row["city"],
        rating=row.get("rating") or 0,
        review_count=row.get("review_count") or 0,
        status="Available" if row["is_available"] else "Rented",
        image=row.get("image_url") or "",
        description=row.get("description") or "",
        features=row.get("features") or [],
        featured=row.get("featured") or False,
    )


def list_cars(db: Session) -> list[CarResponse]:
    vehicles = _vehicle_table(db.get_bind())
    rows = db.execute(select(vehicles).order_by(vehicles.c.id)).mappings()
    return [_car(row) for row in rows]


def find_vehicle(car_id: str, db: Session, *, lock: bool = False) -> RowMapping:
    vehicles = _vehicle_table(db.get_bind())
    query = select(vehicles)
    if lock:
        query = query.with_for_update()
    if "slug" in vehicles.c:
        row = db.execute(query.where(vehicles.c.slug == car_id)).mappings().one_or_none()
        if row is not None:
            return row

    # Accept a numeric primary key or the stable fallback slug of a legacy row.
    key = car_id.removeprefix("car-")
    if key.isascii() and key.isdecimal() and len(key) <= 10 and int(key) <= 2_147_483_647:
        row = db.execute(query.where(vehicles.c.id == int(key))).mappings().one_or_none()
        if row is not None:
            return row

    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Car not found")


def get_car(car_id: str, db: Session) -> CarResponse:
    return _car(find_vehicle(car_id, db))
