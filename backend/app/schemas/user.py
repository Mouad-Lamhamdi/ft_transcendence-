from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, EmailStr, Field
from pydantic.alias_generators import to_camel


class AuthUser(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, validate_by_name=True)

    id: str
    full_name: str
    email: EmailStr
    member_since: str
    preferred_fuel: Literal["Electric", "Hybrid", "Petrol", "Diesel"] | None = None
    tier: Literal["Standard", "Showroom Plus"] = "Standard"


class userBase(BaseModel):
    username: str = Field(min_length=1, max_length=50)
    email: EmailStr = Field(max_length=120)
    full_name: str | None = Field(None, max_length=120)


class createUser(userBase):
    password: str = Field(min_length=8)


# Properties to return to client (never return the password!)
class UserResponse(userBase):
    id: int
    username: str
    role : str

    # Allows Pydantic to read data directly from SQLAlchemy ORM models
    model_config = ConfigDict(from_attributes=True)
    
class UserUpdate(BaseModel):
    username : Optional[str] = Field(None, min_length=1, max_length=50)
    email: Optional[EmailStr] = Field(None, max_length=120)
    full_name : Optional[str] = Field(None, max_length=120)


class Token(BaseModel):
    access_token: str
    token_type: str
