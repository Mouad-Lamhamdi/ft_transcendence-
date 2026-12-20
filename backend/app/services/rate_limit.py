from datetime import datetime, timedelta, timezone

from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import SessionLocal
from app.models import AIUsage


settings = get_settings()


def too_many(detail: str, retry_after: int) -> HTTPException:
    """A 429 error that tells the client how long to wait."""
    return HTTPException(status_code=429, detail=detail, headers={"Retry-After": str(retry_after)})


def check_requests_per_minute(db: Session, user_id: int) -> None:
    """Count this request, and refuse it if the user is over the per-minute limit."""
    now = datetime.now(timezone.utc)
    minute_start = now.replace(second=0, microsecond=0)

    stmt = insert(AIUsage).values(
        user_id=user_id, window="minute", window_start=minute_start, requests=1, tokens=0
    )
    stmt = stmt.on_conflict_do_update(
        index_elements=["user_id", "window", "window_start"],
        set_={"requests": AIUsage.requests + 1},
    ).returning(AIUsage.requests)

    count = db.scalar(stmt)
    db.commit()

    if count > settings.AI_REQUESTS_PER_MINUTE:
        seconds_left = 60 - now.second
        raise too_many("Too many AI requests. Try again in a minute.", seconds_left)


def check_daily_budget(db: Session, user_id: int) -> None:
    """Refuse the request if the user already used today's token budget."""
    now = datetime.now(timezone.utc)
    print("time", now)
    day_start = now.replace(hour=0, minute=0, second=0, microsecond=0)

    used = db.scalar(
        select(AIUsage.tokens).where(
            AIUsage.user_id == user_id,
            AIUsage.window == "day",
            AIUsage.window_start == day_start,
        )
    ) or 0

    if used >= settings.AI_DAILY_TOKEN_BUDGET:
        seconds_left = int((day_start + timedelta(days=1) - now).total_seconds())
        raise too_many("Daily AI budget used up. It resets at midnight UTC.", seconds_left)


def add_tokens(user_id: int , tokens:int) -> None:
    """Add the tokens an answer used to today's total."""
    now = datetime.now(timezone.utc)
    day_start = now.replace(hour=0,minute=0,second=0,microsecond=0)
    stmt = insert(AIUsage).values(user_id=user_id,window="day",window_start=day_start,requests=1,tokens=tokens)
    stmt = stmt.on_conflict_do_update(index_elements=["user_id","window", "window_start"], set_={"requests":AIUsage.requests + 1, "tokens":AIUsage.tokens + tokens})

    with SessionLocal() as db:
        db.execute(stmt)
        db.commit()


