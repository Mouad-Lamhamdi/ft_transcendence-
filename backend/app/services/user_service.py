from fastapi import HTTPException, status
from app import models
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.schemas.user import createUser

def list_users(db : Session):
    users = db.scalars(select(models.User)).all()
    return users

def fake_hash_password(password: str) -> str:
    # In production, replace this with passlib/bcrypt or pwdlib
    return f"hashed_{password}"

def create_user(user : createUser, db: Session):
    existing_user = db.scalar(select(models.User).where(models.User.email == user.email))
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )

    db_user = models.User(
        email=user.email,
        username=user.username,
        full_name=user.full_name,
        hashed_password=user.password,#to add later 
    )
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    return db_user

def delete_user(user_id: int, db: Session):
    existing_user = db.scalar(select(models.User).where(models.User.id == user_id))
    if not existing_user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    db.delete(existing_user)
    db.commit()
    return None