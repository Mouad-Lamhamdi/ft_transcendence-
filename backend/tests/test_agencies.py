from sqlalchemy.orm import Session

from app.models import User
from test_api import API, ApiCase

AGENCIES = API + "/agencies"


class AgencyTests(ApiCase):
    def test_dashboard_access_tracks_database_role_with_same_token(self):
        user, headers = self.register("owner", role="agency_owner")
        other, _ = self.register("customer")
        created = self.client.post(AGENCIES, headers=headers, json={
            "name": "Owner Rentals", "city": "Rabat",
        })
        self.assertEqual(created.status_code, 201)
        agency = f"{AGENCIES}/{created.json()['id']}"
        self.assertEqual(self.client.get(AGENCIES, headers=headers).json(), [created.json()])
        self.assertEqual(self.client.get(agency + "/vehicles", headers=headers).json(), [])

        users = API + "/users"
        self.assertEqual(self.client.get(users, headers=headers).status_code, 403)
        self.assertEqual(self.client.patch(users + "/" + other["id"], headers=headers,
                                           json={"fullName": "Changed"}).status_code, 403)
        self.assertEqual(self.client.patch(users + "/" + user["id"], headers=headers,
                                           json={"role": "admin"}).status_code, 422)

        # Keep both the issued token and the agency ownership row intact.
        with Session(self.engine) as db:
            db.get(User, int(user["id"])).role = "customer"
            db.commit()
        for path in (API + "/auth/me", users + "/me"):
            self.assertEqual(self.client.get(path, headers=headers).json(),
                             {**user, "role": "customer"})
        for path in (AGENCIES, agency, agency + "/vehicles"):
            self.assertEqual(self.client.get(path, headers=headers).status_code, 403)
        self.assertEqual(self.client.patch(agency, headers=headers,
                                           json={"city": "Fes"}).status_code, 403)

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
