from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class AdminOverview(BaseModel):
    users: int
    customers: int
    agency_owners: int
    admins: int
    bookings: int
    active_bookings: int
    agencies: int
    vehicles: int
    available_vehicles: int
    reviews: int
    hidden_reviews: int


class AdminAuditEventResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)

    id: int
    event_type: str = Field(serialization_alias="eventType")
    actor_id: int | None = Field(serialization_alias="actorId")
    target_type: str | None = Field(serialization_alias="targetType")
    target_id: str | None = Field(serialization_alias="targetId")
    summary: str
    metadata: dict[str, object] = Field(
        validation_alias="metadata_json", serialization_alias="metadata"
    )
    created_at: datetime = Field(serialization_alias="createdAt")


class AdminReviewResponse(BaseModel):
    id: int
    vehicle_id: int = Field(serialization_alias="vehicleId")
    vehicle_title: str = Field(serialization_alias="vehicleTitle")
    author: str
    rating: int
    comment: str
    sentiment: str | None
    status: str
    moderation_reason: str | None = Field(serialization_alias="moderationReason")
    created_at: datetime = Field(serialization_alias="createdAt")


class ReviewModerationUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    status: Literal["published", "hidden"]
