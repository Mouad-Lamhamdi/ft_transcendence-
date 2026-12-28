from uuid import uuid4

from fastapi import HTTPException, status
from pwdlib.exceptions import HashVerificationError, UnknownHashError
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import create_access_token, hash_password, verify_password
from app.models.user import User
from app.schemas.auth import AuthResponse, LoginRequest, RegisterRequest
from app.schemas.user import AuthUser, createUser
from app.services import login_limit
from app.services.audit_service import record_event
from app.services.user_service import create_user

# Run a password check even when there is no account for this email.
_DUMMY_HASH = hash_password("unused-password")


def user_profile(user: User) -> AuthUser:
    return AuthUser(
        id=str(user.id),
        full_name=user.full_name or user.username,
        email=user.email,
        member_since=str(user.created_at.year),
        role="agency_owner" if user.role == "agency" else user.role,
    )


def _session(user: User) -> AuthResponse:
    return AuthResponse(
        access_token=create_access_token(user.id, user.role),
        user=user_profile(user),
    )


def register(payload: RegisterRequest, db: Session) -> AuthResponse:
    account = createUser(
        username=f"user_{uuid4().hex}",
        full_name=payload.full_name,
        email=payload.email,
        password=payload.password.get_secret_value(),
    )
    # Keep one stored role for both spellings so existing guards and seeds agree.
    role = "agency" if payload.role == "agency_owner" else payload.role
    return _session(create_user(account, db, role=role))


def login(payload: LoginRequest, db: Session) -> AuthResponse:
    email = payload.email.lower()
    login_limit.check(email)
    user = db.scalar(select(User).where(User.email == payload.email))
    stored_hash = user.hashed_password if user else _DUMMY_HASH
    try:
        valid = verify_password(payload.password.get_secret_value(), stored_hash)
    except (UnknownHashError, HashVerificationError):
        # Seeded agency owners can have a non-login placeholder hash.
        valid = False

    if user is None or not valid:
        login_limit.add_failure(email)
        record_event(
            db,
            "auth.login_failed",
            "Failed sign-in attempt",
            target_type="user" if user else None,
            target_id=user.id if user else None,
        )
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    login_limit.reset(email)
    record_event(
        db,
        "auth.login_succeeded",
        "Successful sign-in",
        actor_id=user.id,
        target_type="user",
        target_id=user.id,
    )
    db.commit()
    return _session(user)
