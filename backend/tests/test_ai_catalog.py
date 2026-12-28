import asyncio
from unittest.mock import patch

from sqlalchemy import select
from sqlalchemy.orm import Session, sessionmaker

from app.ai.llm_client import LLMError
from app.models import AIDocument, User, Vehicle
from app.scripts import ingest
from app.scripts.ingest import vehicle_to_text
from app.services import rate_limit
from app.services.admin_service import moderate_review
from test_api import API, ApiCase


class CatalogIntegrationTests(ApiCase):
    def setUp(self):
        super().setUp()
        # Usage accounting opens its own session after a model response.
        self.enterContext(patch.object(rate_limit, "SessionLocal", sessionmaker(self.engine)))
        self.add_car()
        _, self.headers = self.register("reader")
        with Session(self.engine) as db:
            vehicle = db.scalar(select(Vehicle))
            vehicle.slug = None
            db.commit()
            self.car_id = vehicle.catalog_id

    def test_fallback_id_in_recommendations_and_ingestion(self):
        result = self.client.get(API + "/recommendations", headers=self.headers)
        self.assertEqual(result.status_code, 200)
        self.assertEqual(result.json()[0]["car"]["id"], self.car_id)
        with Session(self.engine) as db:
            vehicle = db.scalar(select(Vehicle))
            self.assertIn("41.25 $ per day, pickup in Rabat", vehicle_to_text(vehicle))
            self.assertEqual(db.scalar(select(Vehicle.catalog_id)), self.car_id)

    def test_edited_car_replaces_its_ai_document(self):
        with Session(self.engine) as db:
            vehicle_id = db.scalar(select(Vehicle.id))
        with (patch.object(ingest, "SessionLocal", sessionmaker(self.engine)),
              patch.object(ingest, "embed", return_value=[[0.1] * 384]) as embed):
            asyncio.run(ingest.ingest_vehicle(vehicle_id))
            with Session(self.engine) as db:
                db.get(Vehicle, vehicle_id).daily_price = 99
                db.commit()
            asyncio.run(ingest.ingest_vehicle(vehicle_id))
            embed.side_effect = LLMError("offline")
            asyncio.run(ingest.ingest_vehicle(vehicle_id))
        with Session(self.engine) as db:
            document = db.scalars(select(AIDocument)).one()
            self.assertEqual(document.source_id, self.car_id)
            self.assertIn("99.00 $ per day", document.content)

    def test_review_moderation_and_visibility(self):
        url = f"{API}/cars/{self.car_id}/reviews"
        data = {"rating": 4, "comment": "Comfortable ride"}
        self.assertEqual(self.client.post(url, json=data).status_code, 401)
        with patch("app.services.review_ai.chat_json") as model:
            model.side_effect = LLMError("offline")
            response = self.client.post(url, headers=self.headers, json=data)
            self.assertEqual(response.status_code, 503)
            model.side_effect = None
            model.return_value = '{"sentiment":"neutral","category":"spam"}'
            hidden = self.client.post(url, headers=self.headers, json=data)
            self.assertEqual(hidden.json()["status"], "hidden")
            self.assertEqual(self.client.get(url).json(), [])
            self.assertEqual(self.client.get(url + "/summary").json()["total"], 0)

            model.return_value = '{"sentiment":"positive","category":"ok"}'
            public = self.client.post(url, headers=self.headers, json=data)
            self.assertEqual(public.status_code, 201)
            self.assertEqual(self.client.get(url).json(), [public.json()])
            self.assertEqual(self.client.get(url + "/summary").json()["positive_percent"], 100)
            duplicate = self.client.post(url, headers=self.headers, json=data)
            self.assertEqual(duplicate.status_code, 409)

    def test_review_hidden_by_admin_stays_hidden(self):
        url = f"{API}/cars/{self.car_id}/reviews"
        data = {"rating": 4, "comment": "Comfortable ride"}
        with patch("app.services.review_ai.chat_json") as model:
            model.return_value = '{"sentiment":"positive","category":"ok"}'
            review = self.client.post(url, headers=self.headers, json=data).json()
            with Session(self.engine) as db:
                admin = db.scalars(select(User)).first()
                moderate_review(review["id"], "hidden", admin, db)
            again = self.client.post(url, headers=self.headers, json=data)
            self.assertEqual(again.status_code, 403)
            self.assertEqual(self.client.get(url).json(), [])
