from pydantic import BaseModel, ConfigDict
from pydantic.alias_generators import to_camel

from app.schemas.vehicle import CarResponse


class RecommendationResponse(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, validate_by_name=True)

    id: str
    car: CarResponse
    match_score: int | None  # None for a new user
    reason_tag: str
    reason: str
    highlights: list[str]