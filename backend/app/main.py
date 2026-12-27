from contextlib import asynccontextmanager

from fastapi import APIRouter, Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.orm import Session

from app import models
from app.core.config import get_settings
from app.core.database import Base, engine, get_db
from app.routers import (
    ai,
    assistant_router,
    auth_router,
    user_router,
    vehicle_router,
)
settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    with engine.begin() as conn:
        conn.execute(text("CREATE EXTENSION IF NOT EXISTS vector"))
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(title=settings.APP_NAME, lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.FRONTEND_ORIGIN.rstrip("/")],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PATCH", "DELETE"],
    allow_headers=["Authorization", "Content-Type"],
)

api = APIRouter(prefix="/api/v1")
api.include_router(auth_router.router)
api.include_router(user_router.router)
api.include_router(vehicle_router.router)
api.include_router(assistant_router.router)
app.include_router(api)
app.include_router(ai.router)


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
