-- Apply after 001_vehicle_details.sql on existing databases.
-- Keep legacy snapshots NULL instead of substituting today's rate.
BEGIN;
ALTER TABLE vehicles
    ALTER COLUMN daily_price TYPE NUMERIC(12, 2) USING daily_price::numeric(12, 2);
ALTER TABLE bookings
    ALTER COLUMN total_price TYPE NUMERIC(20, 2) USING total_price::numeric(20, 2),
    ADD COLUMN IF NOT EXISTS daily_rate NUMERIC(12, 2),
    ADD COLUMN IF NOT EXISTS include_insurance BOOLEAN;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT FROM pg_constraint
        WHERE conrelid = 'bookings'::regclass AND conname = 'booking_dates_ordered'
    ) THEN
        ALTER TABLE bookings ADD CONSTRAINT booking_dates_ordered CHECK (end_date > start_date);
    END IF;
END $$;
COMMIT;
