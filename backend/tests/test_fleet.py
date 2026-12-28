from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Review
from test_agencies import AGENCIES
from test_api import API, ApiCase
from test_bookings import BOOKINGS, day


class FleetTests(ApiCase):
    def fleet(self, name):
        _, headers = self.register(name, role="agency_owner")
        agency = self.client.post(AGENCIES, headers=headers, json={"name": name, "city": "Rabat"})
        return f"{AGENCIES}/{agency.json()['id']}/vehicles", headers

    def test_fleet_scope_and_catalog(self):
        url, owner = self.fleet("alice")
        other_url, other = self.fleet("bob")
        data = {"title": "Test EV", "category": "EV", "pricePerDay": 30, "slug": "test-ev",
                "imageUrl": "https://example.com/car.jpg", "pickupLocation": "Rabat Centre"}
        self.assertEqual(self.client.post(url, headers=other, json=data).status_code, 403)
        for invalid in ({"agencyId": 2}, {"ownerId": "2"}, {"slug": "car-2"},
                        {"pricePerDay": 0}, {"rating": 5}):
            self.assertEqual(self.client.post(url, headers=owner, json=data | invalid).status_code, 422)
        created = self.client.post(url, headers=owner, json=data)
        self.assertEqual(created.status_code, 201)
        profile = self.client.get(API + "/users/me", headers=owner).json()
        self.assertEqual(created.json()["ownerId"], profile["id"])
        self.assertEqual(created.json()["carId"], "test-ev")
        self.assertEqual(created.json()["imageUrl"], data["imageUrl"])
        self.assertEqual(created.json()["pickupLocation"], data["pickupLocation"])
        self.assertEqual(self.client.get(other_url, headers=other).json(), [])
        self.assertEqual(self.client.get(url, headers=owner).json(), [created.json()])
        self.assertEqual(self.client.post(other_url, headers=other, json=data).status_code, 409)
        car = f"/{created.json()['id']}"
        patch = {"pricePerDay": 45.25, "isAvailable": False}
        for path, code in [(url + car, 403), (other_url + car, 404)]:
            self.assertEqual(self.client.patch(path, headers=other, json=patch).status_code, code)
            self.assertEqual(self.client.delete(path, headers=other).status_code, code)
        for invalid in ({"agencyId": 2}, {"slug": "rename"}, {"pricePerDay": None}, {}):
            self.assertEqual(self.client.patch(url + car, headers=owner, json=invalid).status_code, 422)
        self.assertEqual(self.client.patch(url + car, headers=owner, json=patch).status_code, 200)
        public = API + "/cars/test-ev"
        listing = self.client.get(public).json()
        self.assertNotIn("ownerId", listing)
        self.assertEqual(listing["pricePerDay"], 45.25)
        self.assertEqual(listing["status"], "Rented")
        self.assertEqual(self.client.delete(url + car, headers=owner).status_code, 204)
        self.assertEqual(self.client.get(public).status_code, 404)

    def test_agency_reservations_are_read_only_and_scoped(self):
        fleet, owner = self.fleet("alice")
        other_fleet, other = self.fleet("bob")
        _, customer = self.register("charlie")
        url = fleet.removesuffix("/vehicles") + "/bookings"
        other_url = other_fleet.removesuffix("/vehicles") + "/bookings"
        self.assertEqual(self.client.get(url).status_code, 401)
        for denied in (customer, other):
            self.assertEqual(self.client.get(url, headers=denied).status_code, 403)
        vehicle = self.client.post(fleet, headers=owner, json={
            "title": "Compact", "category": "City", "pricePerDay": 35,
        }).json()
        booking = self.client.post(BOOKINGS, headers=customer, json={
            "carId": vehicle["carId"], "pickupDate": day(1), "returnDate": day(3),
        }).json()
        self.assertEqual(self.client.get(url, headers=owner).json(), [booking])
        self.assertTrue({"email", "userId", "fullName"}.isdisjoint(booking))
        self.assertEqual(self.client.get(other_url, headers=other).json(), [])
        cancel = f"{BOOKINGS}/{booking['id']}/cancel"
        self.assertEqual(self.client.patch(cancel, headers=owner).status_code, 403)
        self.assertEqual(self.client.patch(cancel, headers=customer).status_code, 200)
        self.assertEqual(self.client.get(url, headers=owner).json()[0]["status"], "Cancelled")

    def test_keep_vehicle_after_cancellation(self):
        url, owner = self.fleet("alice")
        _, customer = self.register("charlie")
        data = {"title": "Compact", "category": "City", "pricePerDay": 35}
        vehicle = self.client.post(url, headers=owner, json=data).json()
        self.assertEqual(vehicle["carId"], f"car-{vehicle['id']}")
        car = f"{url}/{vehicle['id']}"
        booking = self.client.post(BOOKINGS, headers=customer, json={
            "carId": vehicle["carId"], "pickupDate": day(1), "returnDate": day(3),
        })
        self.assertEqual(booking.status_code, 201)
        self.assertEqual(self.client.delete(car, headers=owner).status_code, 409)
        cancel = f"{BOOKINGS}/{booking.json()['id']}/cancel"
        self.assertEqual(self.client.patch(cancel, headers=customer).status_code, 200)
        self.assertEqual(self.client.delete(car, headers=owner).status_code, 409)

    def test_delete_a_vehicle_with_a_review(self):
        url, owner = self.fleet("alice")
        customer, _ = self.register("charlie")
        vehicle = self.client.post(url, headers=owner, json={
            "title": "Compact", "category": "City", "pricePerDay": 35,
        }).json()
        with Session(self.engine) as db:
            db.add(Review(vehicle_id=vehicle["id"], user_id=int(customer["id"]),
                          rating=4, comment="Nice car", status="published"))
            db.commit()
        car = f"{url}/{vehicle['id']}"
        self.assertEqual(self.client.delete(car, headers=owner).status_code, 204)
        with Session(self.engine) as db:
            self.assertIsNone(db.scalar(select(Review)))
