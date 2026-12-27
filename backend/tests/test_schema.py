from pathlib import Path

from app.core.database import Base
from app.core.schema import prepare_schema
from test_api import ApiCase


class SchemaTests(ApiCase):
    def test_empty_database_and_legacy_upgrade(self):
        Base.metadata.drop_all(self.engine)
        prepare_schema(self.engine)
        with self.engine.begin() as conn:
            conn.exec_driver_sql("ALTER TABLE vehicles DROP COLUMN slug, DROP COLUMN features")
            conn.exec_driver_sql("ALTER TABLE bookings DROP CONSTRAINT booking_dates_ordered, "
                                 "ALTER total_price TYPE double precision")
        with self.assertRaisesRegex(RuntimeError, "make migrate") as failure:
            prepare_schema(self.engine)
        for issue in ("vehicles.slug", "vehicles.features", "bookings.total_price",
                      "booking_dates_ordered"):
            self.assertIn(issue, str(failure.exception))

        migrations = Path(__file__).resolve().parents[1] / "migrations"
        with self.engine.connect().execution_options(isolation_level="AUTOCOMMIT") as conn:
            for _ in range(2):
                for script in sorted(migrations.glob("*.sql")):
                    conn.exec_driver_sql(script.read_text())
        prepare_schema(self.engine)
