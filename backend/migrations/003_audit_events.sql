-- Add the retained administrator activity trail.
BEGIN;
CREATE TABLE IF NOT EXISTS audit_events (
    id BIGSERIAL PRIMARY KEY,
    event_type VARCHAR(80) NOT NULL,
    actor_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    target_type VARCHAR(50),
    target_id VARCHAR(100),
    summary TEXT NOT NULL,
    metadata_json JSON NOT NULL DEFAULT '{}'::json,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ix_audit_events_created_at ON audit_events (created_at);
CREATE INDEX IF NOT EXISTS ix_audit_events_event_type ON audit_events (event_type);
COMMIT;
