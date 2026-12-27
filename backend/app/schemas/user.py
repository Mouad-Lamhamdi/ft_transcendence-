from typing import Literal

from pydantic import (
    AliasChoices, BaseModel, ConfigDict, EmailStr, Field, field_validator,
)
from pydantic.alias_generators import to_camel


class AuthUser(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, validate_by_name=True)

    id: str
    full_name: str
    email: EmailStr
    member_since: str
    role: Literal["customer", "agency_owner", "admin"]
    preferred_fuel: Literal["Electric", "Hybrid", "Petrol", "Diesel"] | None = None
    tier: Literal["Standard", "Showroom Plus"] = "Standard"


class userBase(BaseModel):
    username: str = Field(min_length=1, max_length=50)
    email: EmailStr = Field(max_length=120)
    full_name: str | None = Field(None, max_length=120)


class createUser(userBase):
    model_config = ConfigDict(extra="forbid")

    password: str = Field(min_length=8)


class AdminUserCreate(createUser):
    role: Literal["customer", "agency_owner"] = "customer"


# Properties to return to client (never return the password!)
class UserResponse(userBase):
    id: int
    role: str
    # Seeded agency owners use reserved .test addresses. Validate new input only.
    email: str

    # Allows Pydantic to read data directly from SQLAlchemy ORM models
    model_config = ConfigDict(from_attributes=True)

    @field_validator("role", mode="before")
    @classmethod
    def normalize_agency_role(cls, value: str) -> str:
        return "agency_owner" if value == "agency" else value


class privateUserRespone(UserResponse):
    email: EmailStr


class UserRoleUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    role: Literal["customer", "agency_owner", "admin"]


class UserUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    username: str | None = Field(None, min_length=1, max_length=50)
    email: EmailStr | None = Field(None, max_length=120)
    full_name: str | None = Field(
        None, max_length=120, validation_alias=AliasChoices("full_name", "fullName")
    )

    @field_validator("username", "email")
    @classmethod
    def reject_null(cls, value: str | None) -> str:
        if value is None:
            raise ValueError("This field cannot be null")
        return value


class Token(BaseModel):
    access_token: str
    token_type: str
