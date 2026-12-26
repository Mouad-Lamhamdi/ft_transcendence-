from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class ReviewCreate(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    rating: int = Field(ge=1, le=5)
    comment: str = Field(min_length=3, max_length=1000)


class ReviewResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    author: str
    rating: int
    comment: str
    sentiment: str | None
    status: str
    created_at: datetime
    moderation_reason: str | None



class ReviewSummary(BaseModel):
    total: int
    positive: int
    neutral: int
    negative: int
    positive_percent: int