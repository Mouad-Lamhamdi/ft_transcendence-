from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.schemas.user import UserResponse , createUser, UserUpdate
from app.services.user_service import list_users, create_user, delete_user, update_user

router = APIRouter(prefix="/users", tags=["users"])

@router.get("", response_model=list[UserResponse])
def get_users(db: Session = Depends(get_db)):
    return list_users(db)

@router.post("", status_code=status.HTTP_201_CREATED, response_model=UserResponse)
def add_user(user: createUser, db: Session = Depends(get_db)):
    return create_user(user, db)

@router.delete("/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_user(user_id: int, db: Session = Depends(get_db)):
    return delete_user(user_id, db)

@router.patch("/{user_id}", status_code=status.HTTP_200_OK, response_model=UserResponse)
def patch_user(user_id: int, user_in : UserUpdate, db : Session = Depends(get_db)) :
    return update_user(user_id, user_in, db)