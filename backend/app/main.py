from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI , status , HTTPException
from sqlalchemy import text , select
from sqlalchemy.orm import Session

from app import models
from app.core.config import get_settings
from app.core.database import Base, engine, get_db
from app.schemas.user import createUser, UserResponse

from app.routers import user_router

settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Create PostgreSQL tables for models that do not exist yet
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(title=settings.APP_NAME, lifespan=lifespan)

app.include_router(user_router.router)


#This sends a very simple SQL query to PostgreSQL, 
#"Can you execute a query for me?"
#basically a connection test with the database.
@app.get("/health")
def health_check(db: Session = Depends(get_db)) -> dict[str, str]:
    db.execute(text("SELECT 1"))
    return {
        "status": "ok",
        "database": "connected",
        "app": settings.APP_NAME,
        "env": settings.APP_ENV,
    }
