from fastapi import Depends

from app.core.deps import get_current_user
from app.models import User


def get_current_user_id(user: User = Depends(get_current_user)) -> int:
    """The id of the logged-in user, read from their access token."""
    return user.id