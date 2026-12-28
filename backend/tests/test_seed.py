from unittest.mock import patch

from pydantic import SecretStr
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.security import verify_password
from app.models import Agency, User, Vehicle
from app.scripts.more_cars import MORE_VEHICLES
from app.scripts.seed import AGENCIES, VEHICLES, seed_agencies, seed_vehicles
from app.scripts.seed_admin import seed_admin
from test_api import ApiCase


class SeedTests(ApiCase):
    def test_admin_seed_skips_blank_settings(self):
        with Session(self.engine) as db:
            for email, password in [(" ", "sample-password"), ("admin@example.com", "  ")]:
                with patch.multiple(get_settings(), ADMIN_EMAIL=email,
                                    ADMIN_PASSWORD=SecretStr(password)):
                    seed_admin(db)
            self.assertIsNone(db.scalar(select(User)))

    def test_admin_seed_creates_once_and_updates_the_password(self):
        with Session(self.engine) as db, patch.multiple(
            get_settings(), ADMIN_EMAIL="admin@example.com",
            ADMIN_PASSWORD=SecretStr("sample-password"),
        ):
            seed_admin(db)
            user = db.scalars(select(User)).one()
            self.assertEqual(user.role, "admin")
            self.assertTrue(verify_password("sample-password", user.hashed_password))

            user.role = "customer"
            db.commit()
            get_settings().ADMIN_PASSWORD = SecretStr("different-password")
            seed_admin(db)
            seed_admin(db)
            user = db.scalars(select(User)).one()
            self.assertEqual(user.role, "admin")
            self.assertTrue(verify_password("different-password", user.hashed_password))
            self.assertFalse(verify_password("sample-password", user.hashed_password))

    def test_repeat_keeps_changes_made_in_the_app(self):
        with Session(self.engine) as db:
            seed_vehicles(db, seed_agencies(db))
            db.commit()
            changed, old_photo = db.scalars(select(Vehicle).order_by(Vehicle.id).limit(2)).all()
            changed.daily_price = 77
            changed.image_url = "https://example.com/my-photo.jpg"
            old_photo.image_url = None
            db.commit()

            seed_vehicles(db, seed_agencies(db))
            db.commit()
            self.assertEqual(changed.daily_price, 77)
            self.assertEqual(changed.image_url, "https://example.com/my-photo.jpg")
            self.assertEqual(old_photo.image_url, f"/car-photos/{old_photo.slug}.webp")

    def test_repeat_and_conflicting_owners(self):
        total = len(VEHICLES) + len(MORE_VEHICLES)
        with Session(self.engine) as db:
            self.assertEqual(seed_vehicles(db, seed_agencies(db)), (total, 0))
            db.commit()
            self.assertEqual(seed_vehicles(db, seed_agencies(db)), (0, total))
            db.commit()

        self.add_car()
        with Session(self.engine) as db:
            other = db.scalar(select(Agency).where(Agency.name == "Test fleet"))
            vehicle = db.scalar(select(Vehicle).where(Vehicle.slug == VEHICLES[0]["slug"]))
            vehicle.agency_id = other.id
            db.flush()
            with self.assertRaisesRegex(ValueError, "Vehicle belongs"):
                seed_vehicles(db, seed_agencies(db))
            db.rollback()

            agency = db.scalar(select(Agency).where(Agency.name == AGENCIES[0]["name"]))
            agency.owner_id = other.owner_id
            db.flush()
            with self.assertRaisesRegex(ValueError, "Agency belongs"):
                seed_agencies(db)
            db.rollback()

            db.get(User, agency.owner_id).hashed_password = "different"
            db.flush()
            with self.assertRaisesRegex(ValueError, "Demo owner email"):
                seed_agencies(db)
