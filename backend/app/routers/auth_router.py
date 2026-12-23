from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from pydantic import ValidationError
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.user import User
from app.schemas.auth import AuthResponse, LoginRequest, RegisterRequest
from app.schemas.user import AuthUser, Token
from app.services import auth_service

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    return auth_service.register(payload, db)


@router.post("/login", response_model=AuthResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    return auth_service.login(payload, db)


@router.post("/token", response_model=Token)
def swagger_token(
    form: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)
):
    """Sign in from Swagger UI using your email as the OAuth2 username."""
    try:
        payload = LoginRequest(email=form.username, password=form.password)
    except ValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
            headers={"WWW-Authenticate": "Bearer"},
        ) from exc
    session = auth_service.login(payload, db)
    return Token(access_token=session.access_token, token_type="bearer")


@router.get("/me", response_model=AuthUser)
def me(current_user: User = Depends(get_current_user)):
    return auth_service.user_profile(current_user)
