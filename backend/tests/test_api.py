"""From backend/: uv run --frozen python -m unittest discover -s tests -v

Requires PostgreSQL with pgvector and permission to create isolated test schemas.
"""
import secrets
import unittest
from decimal import Decimal
from pathlib import Path
from unittest.mock import patch
from uuid import uuid4

from fastapi.testclient import TestClient
from pydantic import SecretStr
from sqlalchemy import create_engine, text
from sqlalchemy.orm import Session
from sqlalchemy.schema import CreateSchema, DropSchema

from app.core.config import get_settings
from app.core.database import Base, get_db
from app.main import app
from app.models import AIDocument, Agency, Booking, User, Vehicle

API = "/api/v1"


class ApiCase(unittest.TestCase):
    def setUp(self):
        settings = get_settings()
        self.enterContext(patch.object(settings, "SECRET_KEY", SecretStr(secrets.token_hex(32))))
        schema = "test_autocars_" + uuid4().hex
        # No public fallback. Even a missing table cannot direct writes to live data.
        self.engine = create_engine(
            settings.DATABASE_URL,
            connect_args={"options": f"-csearch_path={schema} -cstatement_timeout=10000"},
        )
        self.addCleanup(self.engine.dispose)
        with self.engine.begin() as conn:
            conn.execute(CreateSchema(schema))
            # A fresh database installs vector in this disposable schema. If the
            # app already installed it, qualify just the type, never its tables.
            conn.execute(text("CREATE EXTENSION IF NOT EXISTS vector"))
            namespace = conn.scalar(text(
                "SELECT extnamespace::regnamespace::text FROM pg_extension WHERE extname = 'vector'"
            ))
            embedding = AIDocument.__table__.c.embedding.type
            # Recognize the same qualified name during schema inspection.
            conn.dialect.ischema_names = {
                **conn.dialect.ischema_names, f"{namespace}.vector": type(embedding),
            }
            self.enterContext(patch.object(
                embedding, "get_col_spec", return_value=f"{namespace}.{embedding.get_col_spec()}"
            ))
            Base.metadata.create_all(conn)
        self.addCleanup(self.drop_schema, schema)

        def test_db():
            with Session(self.engine) as db:
                yield db

        self.enterContext(patch.dict(app.dependency_overrides, {get_db: test_db}))
        # The background task opens its own session on the live database.
        self.enterContext(patch("app.routers.agency_router.ingest_vehicle"))
        # Skip the application lifespan, which targets the configured app database.
        self.client = TestClient(app)
        self.addCleanup(self.client.close)

    def drop_schema(self, schema):
        with self.engine.begin() as conn:
            conn.execute(DropSchema(schema, cascade=True))

    def register(self, name, **fields):
        response = self.client.post(API + "/auth/register", json={
            "fullName": name, "email": f"{name}@example.com",
            "password": "sample-password", **fields,
        })
        self.assertEqual(response.status_code, 201)
        body = response.json()
        return body["user"], {"Authorization": "Bearer " + body["accessToken"]}

    def add_car(self):
        with Session(self.engine) as db:
            owner = User(username="fleet", email="fleet@example.com",
                         hashed_password="!disabled", role="agency")
            agency = Agency(owner=owner, city="Rabat", name="Test fleet")
            db.add(Vehicle(agency=agency, title="Test EV", category="EV",
                           slug="test-ev", city="Rabat", daily_price="41.25"))
            db.commit()


class MigrationTests(ApiCase):
    def test_legacy_booking_keeps_total_without_inventing_rate(self):
        self.add_car()
        with self.engine.begin() as conn:
            conn.exec_driver_sql("ALTER TABLE vehicles ALTER daily_price TYPE double precision")
            conn.exec_driver_sql("""
                ALTER TABLE bookings DROP COLUMN daily_rate, DROP COLUMN include_insurance,
                DROP CONSTRAINT booking_dates_ordered, ALTER total_price TYPE double precision
            """)
            conn.exec_driver_sql("""
                INSERT INTO bookings (vehicle_id, user_id, start_date, end_date, status,
                                      total_price, created_at)
                VALUES (1, 1, CURRENT_DATE, CURRENT_DATE + 1, 'confirmed', 59.25, now())
            """)
        migration = Path(__file__).resolve().parents[1] / "migrations/002_booking_prices.sql"
        with self.engine.connect().execution_options(isolation_level="AUTOCOMMIT") as conn:
            for _ in range(2):
                conn.exec_driver_sql(migration.read_text())
        with Session(self.engine) as db:
            booking = db.get(Booking, 1)
            self.assertEqual(booking.total_price, Decimal("59.25"))
            self.assertIsNone(booking.daily_rate)
            self.assertIsNone(booking.include_insurance)
            self.assertEqual(db.scalar(text("SELECT daily_price FROM vehicles")), Decimal("41.25"))


class AuthAndCatalogTests(ApiCase):
    def test_signup_login_and_profile(self):
        url = API + "/auth"
        creds = {"email": "alice@example.com", "password": "sample-password"}
        for role in ("admin", "unknown", "Agency", "agency_owner ", None):
            response = self.client.post(url + "/register", json={
                **creds, "fullName": "Alice", "role": role,
            })
            self.assertEqual(response.status_code, 422)
        user, headers = self.register("alice")
        self.assertEqual(user["role"], "customer")
        self.assertEqual(self.register("fleet", role="agency")[0]["role"], "agency_owner")
        self.assertEqual(self.client.get(url + "/me").status_code, 401)
        self.assertEqual(self.client.get(url + "/me", headers=headers).json(), user)
        self.assertEqual(self.client.post(url + "/login", json=creds).json()["user"], user)
        creds["password"] = "wrong"
        self.assertEqual(self.client.post(url + "/login", json=creds).status_code, 401)

    def test_dashboard_profiles_match_across_auth_and_user_routes(self):
        for role, stored in (("customer", "customer"), ("agency_owner", "agency")):
            with self.subTest(role=role):
                user, headers = self.register(role, role=role)
                self.assertIsInstance(user["id"], str)
                self.assertEqual(user["role"], role)
                self.assertEqual(user["fullName"], role)
                self.assertEqual(user["email"], f"{role}@example.com")
                self.assertIsInstance(user["memberSince"], str)
                self.assertEqual(user["tier"], "Standard")
                self.assertIsNone(user["preferredFuel"])
                with Session(self.engine) as db:
                    self.assertEqual(db.get(User, int(user["id"])).role, stored)
                login = self.client.post(API + "/auth/login", json={
                    "email": user["email"], "password": "sample-password",
                }).json()
                self.assertEqual(set(login), {"accessToken", "user"})
                self.assertEqual(login["user"], user)
                for path in ("/auth/me", "/users/me"):
                    self.assertEqual(self.client.get(API + path).status_code, 401)
                    self.assertEqual(self.client.get(API + path, headers=headers).json(), user)

    def test_user_permissions_follow_database_role(self):
        user, headers = self.register("alice")
        other, _ = self.register("bob")
        users = API + "/users"
        target = users + "/" + other["id"]
        me = users + "/" + user["id"]
        edit = {"fullName": "New Name"}
        self.assertEqual(self.client.get(users, headers=headers).status_code, 403)
        self.assertEqual(self.client.post(users, headers=headers, json={
            "email": "new@example.com", "username": "new", "password": "new-password",
        }).status_code, 403)
        self.assertEqual(self.client.patch(me, headers=headers, json={"role": "admin"}).status_code, 422)
        self.assertEqual(self.client.patch(me, headers=headers, json=edit).status_code, 200)
        self.assertEqual(self.client.patch(target, headers=headers, json=edit).status_code, 403)
        self.assertEqual(self.client.delete(target, headers=headers).status_code, 403)
        with Session(self.engine) as db:
            db.get(User, int(user["id"])).role = "admin"
            db.commit()
        self.assertEqual(self.client.get(users, headers=headers).status_code, 200)
        self.assertEqual(self.client.delete(target, headers=headers).status_code, 204)

    def test_admin_role_updates_and_last_admin_protection(self):
        alice, admin = self.register("alice")
        bob, customer = self.register("bob")
        with Session(self.engine) as db:
            db.get(User, int(alice["id"])).role = "admin"
            db.commit()

        me = API + "/users/" + alice["id"]
        target = API + "/users/" + bob["id"] + "/role"
        promote = {"role": "admin"}
        demote = {"role": "customer"}
        self.assertEqual(self.client.patch(target, json=promote).status_code, 401)
        self.assertEqual(self.client.patch(target, headers=customer, json=promote).status_code, 403)
        self.assertEqual(self.client.patch(target, headers=admin, json={"role": "root"}).status_code, 422)
        missing = API + "/users/999/role"
        self.assertEqual(self.client.patch(missing, headers=admin, json=promote).status_code, 404)
        self.assertEqual(self.client.patch(me + "/role", headers=admin, json=demote).status_code, 409)
        self.assertEqual(self.client.delete(me, headers=admin).status_code, 409)

        result = self.client.patch(target, headers=admin, json=promote)
        self.assertEqual(result.status_code, 200)
        self.assertEqual(result.json()["role"], "admin")
        self.assertEqual(self.client.patch(me + "/role", headers=customer, json=demote).status_code, 200)
        self.assertEqual(self.client.patch(target, headers=admin, json=promote).status_code, 403)

    def test_cors_preflight(self):
        allowed = get_settings().FRONTEND_ORIGIN.rstrip("/")
        for origin, status in [(allowed, 200), ("https://other.invalid", 400)]:
            response = self.client.options(API + "/auth/login", headers={
                "Origin": origin, "Access-Control-Request-Method": "POST",
                "Access-Control-Request-Headers": "Authorization, Content-Type",
            })
            self.assertEqual(response.status_code, status)
            self.assertEqual(response.headers.get("access-control-allow-origin"),
                             allowed if status == 200 else None)

    def test_catalog(self):
        self.add_car()
        cars = API + "/cars"
        car = self.client.get(cars).json()[0]
        self.assertEqual(car["pricePerDay"], 41.25)
        for key in ("1", "car-1", "test-ev"):
            self.assertEqual(self.client.get(cars + "/" + key).json(), car)
        self.assertEqual(self.client.get(cars + "/missing").status_code, 404)
