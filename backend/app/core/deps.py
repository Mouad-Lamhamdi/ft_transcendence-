from collections.abc import Callable

from fastapi import Depends, HTTPException, status
from jwt import InvalidTokenError
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import decode_access_token, oauth2_scheme
from app.models.user import User


def get_current_user(
    token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)
) -> User:
    unauthorized = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid or expired access token",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        claims = decode_access_token(token)
    except InvalidTokenError as exc:
        raise unauthorized from exc

    user = db.get(User, int(claims["sub"]))
    if user is None:
        raise unauthorized
    return user


def require_role(*roles: str) -> Callable[..., User]:
    def check_role(current_user: User = Depends(get_current_user)) -> User:
        # Check the current database role even if the token predates a role change.
        if current_user.role not in roles:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Forbidden")
        return current_user

    return check_role
