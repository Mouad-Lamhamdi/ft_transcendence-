from typing import Annotated

from fastapi import APIRouter, Depends, Path, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import require_role
from app.models import Agency, User
from app.schemas.agency import AgencyCreate, AgencyResponse, AgencyUpdate
from app.services import agency_service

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
def update_agency(payload: AgencyUpdate, agency: ManagedAgency, db: Database):
    return agency_service.update_agency(agency, payload, db)
