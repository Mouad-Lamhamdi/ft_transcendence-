from sqlalchemy.orm import Session

from app.models import User
from test_api import API, ApiCase

AGENCIES = API + "/agencies"


class AgencyTests(ApiCase):
    def test_agency_roles_and_ownership(self):
        user, owner = self.register("alice", role="agency")
        bob, other = self.register("bob", role="agency")
        _, customer = self.register("charlie")
        data = {"name": "City Rentals", "city": "Rabat"}
        self.assertEqual(self.client.get(AGENCIES).status_code, 401)
        self.assertEqual(self.client.post(AGENCIES, headers=customer, json=data).status_code, 403)
        spoof = dict(data, ownerId=int(bob["id"]))
        self.assertEqual(self.client.post(AGENCIES, headers=owner, json=spoof).status_code, 422)
        response = self.client.post(AGENCIES, headers=owner, json=data)
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.json()["ownerId"], int(user["id"]))
        url = f"{AGENCIES}/{response.json()['id']}"
        self.assertEqual(self.client.post(AGENCIES, headers=other, json=data).status_code, 409)
        self.assertEqual(self.client.get(AGENCIES, headers=other).json(), [])
        self.assertEqual(self.client.get(url, headers=other).status_code, 403)
        self.assertEqual(self.client.patch(url, headers=other, json=data).status_code, 403)
        self.assertEqual(self.client.patch(url, headers=owner, json=spoof).status_code, 422)
        edit = self.client.patch(url, headers=owner, json={"city": "Fes"})
        self.assertEqual(edit.json()["city"], "Fes")
        with Session(self.engine) as db:
            db.get(User, int(bob["id"])).role = "admin"
            db.commit()
        self.assertEqual(self.client.get(AGENCIES, headers=other).json(), [edit.json()])
        self.assertEqual(self.client.patch(url, headers=other, json=data).status_code, 200)
