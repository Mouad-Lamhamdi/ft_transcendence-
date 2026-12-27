from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_user, require_role
from app.models.user import User
from app.schemas.user import (
    AdminUserCreate, AuthUser, UserResponse, UserRoleUpdate, UserUpdate, createUser,
)
from app.services.auth_service import user_profile
from app.services.user_service import create_user, delete_user, list_users, update_user, update_user_role

router = APIRouter(prefix="/users", tags=["users"])
admin_only = Depends(require_role("admin"))


@router.get("", response_model=list[UserResponse], dependencies=[admin_only])
def get_users(db: Session = Depends(get_db)):
    return list_users(db)


@router.post(
    "", status_code=status.HTTP_201_CREATED, response_model=UserResponse,
    dependencies=[admin_only],
)
def add_user(
    user: AdminUserCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    payload = createUser(**user.model_dump(exclude={"role"}))
    role = "agency" if user.role == "agency_owner" else user.role
    return create_user(payload, db, role=role, actor_id=current_user.id)


@router.get("/me", response_model=AuthUser)
def me(current_user: User = Depends(get_current_user)):
    return user_profile(current_user)


@router.delete("/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_user(
    user_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return delete_user(user_id, db, current_user)


@router.patch("/{user_id}/role", response_model=UserResponse, dependencies=[admin_only])
def patch_user_role(
    user_id: int,
    payload: UserRoleUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return update_user_role(user_id, payload, db, current_user)


@router.patch("/{user_id}", response_model=UserResponse)
def patch_user(
    user_id: int,
    user_in: UserUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return update_user(user_id, user_in, db, current_user)
