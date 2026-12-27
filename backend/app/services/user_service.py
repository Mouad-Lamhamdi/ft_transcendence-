from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app import models
from app.core.security import hash_password
from app.schemas.user import UserRoleUpdate, UserUpdate, createUser
from app.services.audit_service import record_event


def list_users(db: Session):
    return db.scalars(select(models.User)).all()


def _save_user(user: models.User, db: Session) -> models.User:
    try:
        db.commit()
    except IntegrityError as exc:
        # A concurrent request can claim the email or username before commit.
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT, detail="Email or username already taken"
        ) from exc
    db.refresh(user)
    return user


def create_user(
    user: createUser,
    db: Session,
    *,
    role: str = "customer",
    actor_id: int | None = None,
) -> models.User:
    existing_user = db.scalar(select(models.User).where(models.User.email == user.email))
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )

    db_user = models.User(
        role=role,
        email=user.email,
        username=user.username,
        full_name=user.full_name,
        hashed_password=hash_password(user.password),
    )
    db.add(db_user)
    try:
        db.flush()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT, detail="Email or username already taken"
        ) from exc
    record_event(
        db,
        "account.created",
        f"Account {db_user.id} created",
        actor_id=actor_id or db_user.id,
        target_type="user",
        target_id=db_user.id,
        metadata={"role": "agency_owner" if role == "agency" else role},
    )
    return _save_user(db_user, db)


def _editable_user(user_id: int, db: Session, current_user: models.User) -> models.User:
    if current_user.id != user_id and current_user.role != "admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Forbidden")
    user = db.get(models.User, user_id)
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    return user


def _protect_last_admin(user_id: int, db: Session) -> None:
    # Lock in a consistent order so concurrent removals cannot both pass.
    admins = db.scalars(
        select(models.User.id).where(models.User.role == "admin")
        .order_by(models.User.id).with_for_update()
    ).all()
    if admins == [user_id]:
        raise HTTPException(409, "Cannot demote or delete the last admin")


def update_user_role(
    user_id: int, payload: UserRoleUpdate, db: Session, current_user: models.User
) -> models.User:
    admins = db.scalars(
        select(models.User.id)
        .where(models.User.role == "admin")
        .order_by(models.User.id)
        .with_for_update()
    ).all()
    user = db.get(models.User, user_id, with_for_update=True)
    if user is None:
        raise HTTPException(404, "User not found")
    role = "agency" if payload.role == "agency_owner" else payload.role
    if user.role == "admin" and role != "admin":
        if admins == [user_id]:
            raise HTTPException(409, "Cannot demote or delete the last admin")
    previous_role = "agency_owner" if user.role == "agency" else user.role
    if user.role == role:
        return _save_user(user, db)
    user.role = role
    record_event(
        db,
        "account.role_changed",
        f"Account {user.id} role changed",
        actor_id=current_user.id,
        target_type="user",
        target_id=user.id,
        metadata={
            "previousRole": previous_role,
            "role": payload.role,
        },
    )
    return _save_user(user, db)


def delete_user(user_id: int, db: Session, current_user: models.User) -> None:
    user = _editable_user(user_id, db, current_user)
    _protect_last_admin(user_id, db)
    record_event(
        db,
        "account.deleted",
        f"Account {user.id} deleted",
        actor_id=current_user.id,
        target_type="user",
        target_id=user.id,
    )
    db.delete(user)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Cannot delete user while related records exist",
        ) from exc


def update_user(
    user_id: int, user_in: UserUpdate, db: Session, current_user: models.User
) -> models.User:
    db_user = _editable_user(user_id, db, current_user)
    update_data = user_in.model_dump(exclude_unset=True)

    # Check unique fields only if the user is actually changing them
    if "email" in update_data and update_data["email"] != db_user.email:
        existing_email = db.scalar(
            select(models.User).where(models.User.email == update_data["email"])
        )
        if existing_email:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email already registered",
            )

    if "username" in update_data and update_data["username"] != db_user.username:
        existing_username = db.scalar(
            select(models.User).where(models.User.username == update_data["username"])
        )
        if existing_username:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Username already taken",
            )

    for field, value in update_data.items():
        setattr(db_user, field, value)

    if update_data:
        record_event(
            db,
            "account.updated",
            f"Account {db_user.id} profile updated",
            actor_id=current_user.id,
            target_type="user",
            target_id=db_user.id,
            metadata={"fields": sorted(update_data)},
        )
    return _save_user(db_user, db)
