from contextlib import asynccontextmanager

from fastapi import APIRouter, Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from prometheus_fastapi_instrumentator import Instrumentator
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import engine, get_db
from app.core.schema import prepare_schema
from app.routers import (
    agency_router,
    admin_router,
    ai,
    auth_router,
    booking_router,
    recommendation_router,
    review_router,
    user_router,
    vehicle_router,
)

settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    with engine.begin() as conn:
        conn.execute(text("CREATE EXTENSION IF NOT EXISTS vector"))
    prepare_schema(engine)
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
api.include_router(agency_router.router)
api.include_router(admin_router.router)
api.include_router(auth_router.router)
api.include_router(booking_router.router)
api.include_router(user_router.router)
api.include_router(vehicle_router.router)
api.include_router(review_router.router)
api.include_router(recommendation_router.router)
api.include_router(ai.router)
app.include_router(api)
# More steps than the default, so Prometheus can measure answers slower than 1 second.
Instrumentator().instrument(
    app, latency_lowr_buckets=(0.1, 0.25, 0.5, 1, 2.5, 5, 10)
).expose(app, include_in_schema=False)


@app.get("/health")
def health_check(db: Session = Depends(get_db)) -> dict[str, str]:
    db.execute(text("SELECT 1"))
    return {
        "status": "ok",
        "database": "connected",
        "app": settings.APP_NAME,
        "env": settings.APP_ENV,
    }
