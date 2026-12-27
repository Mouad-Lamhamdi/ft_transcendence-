from typing import Annotated

from fastapi import APIRouter, BackgroundTasks, Depends, Path, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import require_role
from app.models import Agency, User
from app.schemas.agency import AgencyCreate, AgencyResponse, AgencyUpdate
from app.schemas.booking import BookingResponse
from app.schemas.fleet import FleetVehicle, VehicleCreate, VehicleUpdate
from app.scripts.ingest import ingest_vehicle
from app.services import agency_service, booking_service, fleet_service

router = APIRouter(prefix="/agencies", tags=["agencies"])
Database = Annotated[Session, Depends(get_db)]
Manager = Annotated[User, Depends(require_role("agency", "admin"))]
RecordId = Annotated[int, Path(gt=0, le=2_147_483_647)]


def get_managed_agency(agency_id: RecordId, user: Manager, db: Database) -> Agency:
    return agency_service.managed_agency(agency_id, user, db)


ManagedAgency = Annotated[Agency, Depends(get_managed_agency)]


@router.get("", response_model=list[AgencyResponse])
def list_agencies(user: Manager, db: Database):
    return agency_service.list_agencies(user, db)


@router.post("", response_model=AgencyResponse, status_code=status.HTTP_201_CREATED)
def create_agency(payload: AgencyCreate, user: Manager, db: Database):
    return agency_service.create_agency(payload, user, db)


@router.get("/{agency_id}", response_model=AgencyResponse)
def get_agency(agency: ManagedAgency):
    return agency


@router.patch("/{agency_id}", response_model=AgencyResponse)
def update_agency(
    payload: AgencyUpdate, agency: ManagedAgency, user: Manager, db: Database
):
    return agency_service.update_agency(agency, payload, db, user)


@router.get("/{agency_id}/bookings", response_model=list[BookingResponse])
def list_bookings(agency: ManagedAgency, db: Database):
    return booking_service.agency_bookings(agency, db)


@router.get("/{agency_id}/vehicles", response_model=list[FleetVehicle])
def list_vehicles(agency: ManagedAgency, db: Database):
    return fleet_service.list_vehicles(agency, db)


@router.post("/{agency_id}/vehicles", response_model=FleetVehicle, status_code=201)
def create_vehicle(
    payload: VehicleCreate,
    agency: ManagedAgency,
    user: Manager,
    db: Database,
    background: BackgroundTasks,
):
    vehicle = fleet_service.create_vehicle(agency, payload, db, user)
    background.add_task(ingest_vehicle, vehicle.id)
    return vehicle


@router.patch("/{agency_id}/vehicles/{vehicle_id}", response_model=FleetVehicle)
def update_vehicle(
    vehicle_id: RecordId,
    payload: VehicleUpdate,
    agency: ManagedAgency,
    user: Manager,
    db: Database,
    background: BackgroundTasks,
):
    vehicle = fleet_service.update_vehicle(agency, vehicle_id, payload, db, user)
    background.add_task(ingest_vehicle, vehicle.id)
    return vehicle


@router.delete("/{agency_id}/vehicles/{vehicle_id}", status_code=204)
def delete_vehicle(vehicle_id: RecordId, agency: ManagedAgency, user: Manager, db: Database):
    fleet_service.delete_vehicle(agency, vehicle_id, db, user)
