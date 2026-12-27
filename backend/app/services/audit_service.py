from datetime import UTC, datetime, timedelta

from sqlalchemy import delete
from sqlalchemy.orm import Session

from app.models import AuditEvent

RETENTION_DAYS = 90


def purge_expired_events(db: Session, *, now: datetime | None = None) -> None:
    cutoff = (now or datetime.now(UTC)) - timedelta(days=RETENTION_DAYS)
    db.execute(delete(AuditEvent).where(AuditEvent.created_at < cutoff))


def record_event(
    db: Session,
    event_type: str,
    summary: str,
    *,
    actor_id: int | None = None,
    target_type: str | None = None,
    target_id: int | str | None = None,
    metadata: dict[str, object] | None = None,
) -> AuditEvent:
    purge_expired_events(db)
    event = AuditEvent(
        event_type=event_type,
        actor_id=actor_id,
        target_type=target_type,
        target_id=str(target_id) if target_id is not None else None,
        summary=summary,
        metadata_json=metadata or {},
    )
    db.add(event)
    return event
