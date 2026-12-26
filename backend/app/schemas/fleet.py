from decimal import Decimal
from typing import Annotated, Self

from pydantic import (
    AliasPath, BaseModel, ConfigDict, Field, computed_field, field_validator, model_validator,
)
from pydantic.alias_generators import to_camel

from app.schemas.agency import City, ManagementInput, Name

Category = Annotated[str, Field(min_length=1, max_length=50)]
Price = Annotated[Decimal, Field(gt=0, max_digits=12, decimal_places=2)]


class VehicleDetails(ManagementInput):
    make: str | None = Field(None, max_length=50)
    model: str | None = Field(None, max_length=100)
    year: int | None = Field(None, ge=1886, le=9999)
    fuel: str | None = Field(None, max_length=20)
    transmission: str | None = Field(None, max_length=20)
    seats: int | None = Field(None, gt=0, le=999)
    horsepower: int | None = Field(None, gt=0, le=99999)
    range_or_consumption: str | None = Field(None, max_length=50)
    pickup_location: str | None = Field(None, max_length=150)
    description: str | None = None
    image_url: str | None = Field(None, max_length=500)


class VehicleCreate(VehicleDetails):
    title: Name
    category: Category
    city: City | None = None
    daily_price: Price = Field(alias="pricePerDay")
    is_available: bool = True
    features: list[str] = Field(default_factory=list)
    slug: str | None = Field(None, max_length=100, pattern=r"^[a-z][a-z0-9]*(-[a-z0-9]+)*$")

    @field_validator("slug")
    @classmethod
    def reserve_catalog_ids(cls, slug: str | None) -> str | None:
        if slug and slug.startswith("car-") and slug[4:].isdecimal():
            raise ValueError("car-number IDs are reserved for catalog lookups")
        return slug


class VehicleUpdate(VehicleDetails):
    title: Name | None = None
    category: Category | None = None
    city: City | None = None
    daily_price: Price | None = Field(None, alias="pricePerDay")
    is_available: bool | None = None
    features: list[str] | None = None

    @model_validator(mode="after")
    def check_changes(self) -> Self:
        if not self.model_fields_set:
            raise ValueError("Supply at least one change")
        for field in self.model_fields_set - VehicleDetails.model_fields.keys():
            if getattr(self, field) is None:
                raise ValueError(f"{field} cannot be null")
        return self


class FleetVehicle(BaseModel):
    model_config = ConfigDict(from_attributes=True, alias_generator=to_camel, validate_by_name=True)

    id: int
    agency_id: int
    owner_id: str = Field(
        validation_alias=AliasPath("agency", "owner_id"), coerce_numbers_to_str=True
    )
    slug: str | None
    title: str
    image_url: str | None
    pickup_location: str | None
    category: str
    city: str
    daily_price: float = Field(serialization_alias="pricePerDay")
    is_available: bool
    features: list[str]

    @computed_field
    @property
    def car_id(self) -> str:
        """Match the booking and catalog identifier while retaining the numeric fleet ID."""
        return self.slug or f"car-{self.id}"
