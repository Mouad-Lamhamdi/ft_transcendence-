from typing import Literal

from pydantic import BaseModel, ConfigDict
from pydantic.alias_generators import to_camel


class CarResponse(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, validate_by_name=True)

    id: str
    make: str
    model: str
    name: str
    category: str
    year: int | None
    price_per_day: float
    fuel: str | None
    transmission: str | None
    seats: int | None
    horsepower: int | None
    range_or_consumption: str
    location: str
    rating: float
    review_count: int
    status: Literal["Available", "Rented"]
    image: str
    description: str
    features: list[str]
    featured: bool
