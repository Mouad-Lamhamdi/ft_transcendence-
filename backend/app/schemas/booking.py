import re
from datetime import UTC, date, datetime
from typing import Annotated, Literal, Self

from pydantic import BaseModel, ConfigDict, Field, StrictBool, field_validator, model_validator
from pydantic.alias_generators import to_camel


class BookingCreate(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, extra="forbid")

    car_id: Annotated[str, Field(min_length=1, max_length=100)] | Annotated[
        int, Field(strict=True, gt=0, le=2_147_483_647)
    ]
    pickup_date: date
    return_date: date
    include_insurance: StrictBool = False

    @field_validator("pickup_date", "return_date", mode="before")
    @classmethod
    def calendar_date(cls, value: object) -> str:
        if not isinstance(value, str) or not re.fullmatch(r"[0-9]{4}-[0-9]{2}-[0-9]{2}", value):
            raise ValueError("Use YYYY-MM-DD")
        return value

    @model_validator(mode="after")
    def validate_dates(self) -> Self:
        if self.pickup_date < datetime.now(UTC).date():
            raise ValueError("Pickup cannot be in the past")
        if self.return_date <= self.pickup_date:
            raise ValueError("Return must be after pickup")
        return self


class BookingResponse(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, validate_by_name=True)

    id: str
    car_id: str
    car_name: str
    car_category: str
    car_image: str
    pickup_date: date
    return_date: date
    days: int
    price_per_day: float | None
    include_insurance: bool | None
    total_price: float
    pickup_location: str
    status: Literal["Upcoming", "Confirmed", "Cancelled"]
    created_at: datetime
