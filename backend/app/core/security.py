from datetime import UTC, datetime, timedelta
from typing import Any

import jwt
from fastapi.security import OAuth2PasswordBearer
from pwdlib import PasswordHash

from app.core.config import get_settings

password_hash = PasswordHash.recommended()
oauth2_scheme = OAuth2PasswordBearer(
    tokenUrl="/api/v1/auth/token",
    description="Enter your account email in the username field. Leave client credentials blank.",
)


def hash_password(password: str) -> str:
    return password_hash.hash(password)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    return password_hash.verify(plain_password, hashed_password)


def create_access_token(user_id: int, role: str) -> str:
    settings = get_settings()
    expires = datetime.now(UTC) + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    return jwt.encode(
        {"sub": str(user_id), "role": role, "exp": expires},
        settings.SECRET_KEY.get_secret_value(),
        algorithm=settings.ALGORITHM,
    )


def decode_access_token(token: str) -> dict[str, Any]:
    settings = get_settings()
    claims = jwt.decode(
        token,
        settings.SECRET_KEY.get_secret_value(),
        algorithms=[settings.ALGORITHM],
        options={"require": ["exp", "sub", "role"]},
    )
    subject = claims["sub"]
    # User.id is a positive PostgreSQL INTEGER.
    if not (
        isinstance(subject, str)
        and subject.isascii()
        and subject.isdecimal()
        and len(subject) <= 10
        and 0 < int(subject) <= 2_147_483_647
    ):
        raise jwt.InvalidTokenError("Invalid user ID")
    if not isinstance(claims["role"], str) or not claims["role"]:
        raise jwt.InvalidTokenError("Invalid role")
    return claims
