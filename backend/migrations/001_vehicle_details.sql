-- Upgrade existing PostgreSQL tables before running python -m app.scripts.seed.
-- New databases receive these columns from the Vehicle model at startup.
BEGIN;
ALTER TABLE vehicles
    ADD COLUMN IF NOT EXISTS slug VARCHAR(100),
    ADD COLUMN IF NOT EXISTS make VARCHAR(50),
    ADD COLUMN IF NOT EXISTS model VARCHAR(50),
    ADD COLUMN IF NOT EXISTS year INTEGER,
    ADD COLUMN IF NOT EXISTS fuel VARCHAR(20),
    ADD COLUMN IF NOT EXISTS transmission VARCHAR(20),
    ADD COLUMN IF NOT EXISTS seats INTEGER,
    ADD COLUMN IF NOT EXISTS horsepower INTEGER,
    ADD COLUMN IF NOT EXISTS range_or_consumption VARCHAR(50),
    ADD COLUMN IF NOT EXISTS pickup_location VARCHAR(150),
    ADD COLUMN IF NOT EXISTS description TEXT,
    ADD COLUMN IF NOT EXISTS features JSON NOT NULL DEFAULT '[]'::json,
    ADD COLUMN IF NOT EXISTS image_url VARCHAR(500),
    ADD COLUMN IF NOT EXISTS rating DOUBLE PRECISION NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS review_count INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS featured BOOLEAN NOT NULL DEFAULT FALSE;

CREATE UNIQUE INDEX IF NOT EXISTS ix_vehicles_slug ON vehicles (slug);
CREATE INDEX IF NOT EXISTS ix_vehicles_fuel ON vehicles (fuel);
COMMIT;
