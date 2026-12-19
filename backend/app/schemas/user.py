from pydantic import BaseModel, ConfigDict, Field, EmailStr
from typing import Optional
from datetime import datetime

class userBase(BaseModel):
    username : str = Field(min_length=1,max_length=50)
    email : EmailStr = Field(max_length=120)
    full_name : Optional[str] = Field(None, max_length=120)
    
class createUser(userBase):
    password : str

# Properties to return to client (never return the password!)
class UserResponse(userBase):
    id: int
    username: str
    role : str

    # Allows Pydantic to read data directly from SQLAlchemy ORM models
    model_config = ConfigDict(from_attributes=True)
    
class UserUpdate(BaseModel):
    username : Optional[str] = Field(None, min_length=1, max_length=50)
    email: Optional[EmailStr] = Field(None, max_length=120)
    full_name : Optional[str] = Field(None, max_length=120)


class Token(BaseModel):
    access_token: str
    token_type: str
    