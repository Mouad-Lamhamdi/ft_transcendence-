from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, datetime, timedelta
from threading import Barrier

from fastapi.testclient import TestClient
from sqlalchemy import event, func, select
from sqlalchemy.orm import Session

from app.main import app
from app.models import Booking, User, Vehicle
from test_api import API, ApiCase

BOOKINGS = API + "/bookings"


def day(offset):
    return (datetime.now(UTC).date() + timedelta(days=offset)).isoformat()


class BookingTests(ApiCase):
    def setUp(self):
        super().setUp()
        self.add_car()
        self.user, self.headers = self.register("alice")
        self.payload = {"carId": "test-ev", "pickupDate": day(2), "returnDate": day(5)}

    def book(self, **changes):
        return self.client.post(BOOKINGS, headers=self.headers, json=self.payload | changes)

    def test_prices_history_and_adjacent_dates(self):
        result = self.book(includeInsurance=True)
        self.assertEqual(result.status_code, 201)
        data = result.json()
        self.assertEqual(data["totalPrice"], 183.75)  # 3 * (41.25 + 14) + 18
        self.assertEqual(data["days"], 3)
        self.assertTrue(data["includeInsurance"])
        self.assertEqual(data["status"], "Upcoming")
        for start, end in [(1, 3), (3, 4), (4, 7), (1, 6), (2, 5)]:
            response = self.book(carId=1, pickupDate=day(start), returnDate=day(end))
            self.assertEqual(response.status_code, 409)
        self.assertEqual(self.book(carId="car-1", pickupDate=day(0), returnDate=day(2))
                         .json()["status"], "Confirmed")
        with Session(self.engine) as db:
            db.get(Vehicle, 1).daily_price = "50.55"
            db.commit()
        later = self.book(carId=1, pickupDate=day(5), returnDate=day(7))
        self.assertEqual(later.json()["totalPrice"], 119.10)
        history = self.client.get(BOOKINGS + "/me", headers=self.headers).json()
        self.assertEqual(len(history), 3)
        self.assertIn(data, history)
        self.assertEqual(data["pricePerDay"], 41.25)

    def test_reject_unavailable_unknown_and_invalid_requests(self):
        self.assertEqual(self.client.post(BOOKINGS, json=self.payload).status_code, 401)
        for change in ({"pickupDate": day(-1)}, {"returnDate": day(2)},
                       {"returnDate": day(1)}, {"carId": True}, {"userId": 2},
                       {"totalPrice": 1}, {"includeInsurance": "yes"}):
            self.assertEqual(self.book(**change).status_code, 422)
        self.assertEqual(self.book(carId="missing").status_code, 404)
        with Session(self.engine) as db:
            db.get(Vehicle, 1).is_available = False
            db.commit()
        self.assertEqual(self.book().status_code, 409)
        _, agency = self.register("agency", role="agency")
        response = self.client.post(BOOKINGS, headers=agency, json=self.payload)
        self.assertEqual(response.status_code, 403)

    def test_owner_and_admin_access_and_cancellation(self):
        other, headers = self.register("bob")
        booking = self.book().json()
        url = BOOKINGS + "/" + booking["id"]
        self.assertEqual(self.client.get(url, headers=self.headers).json(), booking)
        self.assertEqual(self.client.get(BOOKINGS + "/me", headers=headers).json(), [])
        self.assertEqual(self.client.get(url, headers=headers).status_code, 403)
        self.assertEqual(self.client.patch(url + "/cancel", headers=headers).status_code, 403)
        for _ in range(2):
            cancelled = self.client.patch(url + "/cancel", headers=self.headers)
            self.assertEqual(cancelled.json()["status"], "Cancelled")
        self.assertEqual(self.client.get(BOOKINGS + "/me", headers=self.headers).json(),
                         [cancelled.json()])
        replacement = self.book()
        self.assertEqual(replacement.status_code, 201)
        url = BOOKINGS + "/" + replacement.json()["id"]
        with Session(self.engine) as db:
            db.get(User, int(other["id"])).role = "admin"
            db.commit()
        self.assertEqual(self.client.get(url, headers=headers).status_code, 200)
        self.assertEqual(self.client.patch(url + "/cancel", headers=headers).status_code, 200)
        self.assertEqual(self.client.get(BOOKINGS + "/me", headers=headers).json(), [])

    def test_concurrent_slug_and_numeric_requests(self):
        _, other_headers = self.register("bob")
        ready = Barrier(2, timeout=5)
        arrived = set()

        # Synchronize once per transaction. An ID lookup may also try a slug first.
        def synchronize(conn, cursor, statement, parameters, context, executemany):
            if "FOR UPDATE" in statement and "vehicles" in statement and conn not in arrived:
                arrived.add(conn)
                ready.wait()

        event.listen(self.engine, "before_cursor_execute", synchronize)
        self.addCleanup(event.remove, self.engine, "before_cursor_execute", synchronize)

        def submit(headers, car_id):
            client = TestClient(app)
            try:
                return client.post(BOOKINGS, headers=headers, json=self.payload | {"carId": car_id})
            finally:
                client.close()

        with ThreadPoolExecutor(max_workers=2) as pool:
            first = pool.submit(submit, self.headers, "test-ev")
            second = pool.submit(submit, other_headers, 1)
            self.assertCountEqual([first.result().status_code, second.result().status_code], [201, 409])
        self.assertEqual(len(arrived), 2)
        with Session(self.engine) as db:
            self.assertEqual(db.scalar(select(func.count()).select_from(Booking)), 1)
