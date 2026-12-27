from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.vehicle import CarResponse
from app.services import vehicle_service

router = APIRouter(prefix="/cars", tags=["cars"])


@router.get("", response_model=list[CarResponse])
def list_cars(db: Session = Depends(get_db)):
    return vehicle_service.list_cars(db)


@router.get("/{car_id}", response_model=CarResponse)
def get_car(car_id: str, db: Session = Depends(get_db)):
    return vehicle_service.get_car(car_id, db)
