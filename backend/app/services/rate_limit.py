from datetime import datetime, timezone

from fastapi import HTTPException
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from app.core.config import get_settings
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