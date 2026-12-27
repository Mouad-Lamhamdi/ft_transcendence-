from typing import Annotated, Literal

from pydantic import BaseModel, EmailStr, Field, SecretStr, StringConstraints

from app.schemas.user import AuthUser


class RegisterRequest(BaseModel):
    full_name: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=2, max_length=120)
    ] = Field(alias="fullName")
    email: EmailStr = Field(max_length=120)
    password: SecretStr = Field(min_length=8)
    role: Literal["customer", "agency_owner"] = "customer"


class LoginRequest(BaseModel):
    email: EmailStr = Field(max_length=120)
    password: SecretStr


class AuthResponse(BaseModel):
    access_token: str = Field(serialization_alias="accessToken")
    user: AuthUser
