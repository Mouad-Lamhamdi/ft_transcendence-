# Auto Cars · Project status

**Branch** `Backend/molamham` · **Last updated** 2026-12-23

The frontend now uses FastAPI for registration, login, profile restoration and the car catalog.
**Next up is browser testing** before adding bookings.

## Run locally

These commands are for the existing local setup. Start Docker first. Both command
blocks use absolute paths, so you can run them from any directory.

### Terminal 1 — FastAPI and PostgreSQL

```bash
cd /home/mouad/Desktop/ft_transcendence-/backend
make up
make ps
```

`make up` runs Docker Compose in the background. The API image installs dependencies
with `uv`. Check [health](http://localhost:8000/health) or open [Swagger](http://localhost:8000/docs).
Use `make logs-api` to follow API logs. Press Ctrl+C to stop following the logs.

After changing backend code, run `make re` from `backend/` to rebuild and
replace the API container. The image contains a copy of the source.

### Terminal 2 — React and Vite

```bash
cd /home/mouad/Desktop/ft_transcendence-/auto_cars
npm run dev -- --host localhost --port 5173 --strictPort
```

Keep this terminal open. Visit [Auto Cars](http://localhost:5173/) or the
[catalog](http://localhost:5173/cars). If dependencies are missing, run
`npm ci` in `auto_cars/` before starting Vite. The existing `auto_cars/.env.local`
sets `VITE_API_BASE_URL=http://localhost:8000/api/v1`. Use `localhost:5173` to
match the backend's allowed origin. If Vite says the port is occupied, check
whether the frontend is already running.

### Stop the servers

Press Ctrl+C in the Vite terminal. Run `make down` from `backend/` to stop
the API and PostgreSQL. The named database volume persists across restarts.
There is no need to reseed the database on startup.

## Current implementation

- **Database and startup** — FastAPI creates missing tables for users, agencies, vehicles and bookings during startup. The root healthcheck queries the database.
- **Authentication** — Registration and JSON login return `{ accessToken, user }`. PyJWT signs tokens with the user's string ID, role and UTC expiration. The default lifetime is 30 minutes.
- **Authorization** — `get_current_user` resolves the bearer token to a database user. `require_role` checks the current database role. Only the account owner or an admin can edit or delete a user.
- **CORS** — `FRONTEND_ORIGIN` defaults to `http://localhost:5173`. See the [environment settings](backend/.env.example).
- **Vehicle catalog** — The [vehicle service](backend/app/services/vehicle_service.py) reads either the original vehicle table or Hamza's extended schema. Older rows use `car-<id>` when no slug is available. Missing specifications can be null.

## Implemented endpoints

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/health` | Public | Check API and database connectivity |
| POST | `/api/v1/auth/register` | Public | Create an account and issue a JWT |
| POST | `/api/v1/auth/login` | Public | Authenticate with email and password |
| POST | `/api/v1/auth/token` | Public | Exchange OAuth2 form credentials for a bearer token in Swagger UI |
| GET | `/api/v1/auth/me` | Signed in | Read the current profile |
| GET | `/api/v1/users/me` | Signed in | Read the same profile through the users router |
| GET | `/api/v1/users` | Signed in | List users |
| POST | `/api/v1/users` | Public | Create a user through the original username-based API |
| PATCH | `/api/v1/users/{user_id}` | Owner or admin | Update a user |
| DELETE | `/api/v1/users/{user_id}` | Owner or admin | Delete a user |
| GET | `/api/v1/cars` | Public | List cars |
| GET | `/api/v1/cars/{car_id}` | Public | Find a car by slug or numeric ID |

> [!NOTE]
> **Signing in through Swagger UI**
>
> Open [the API docs](http://localhost:8000/docs) and select **Authorize**.
> Enter your account email in **username** and your password in **password**.
> Leave **client_id** and **client_secret** blank. Select **Authorize**, then **Close**.
> Under `GET /api/v1/auth/me`, select **Try it out** and **Execute** to view your profile.
> Swagger sends the bearer token automatically. The frontend still uses JSON at
> `POST /api/v1/auth/login` and receives `{ accessToken, user }`.

## Verification

Isolated checks passed using `uv`, FastAPI's test client and in-memory SQLite.
They covered startup and health, registration, login, invalid and expired tokens,
profile access, self-or-admin permissions, CORS and vehicle lookups against both
the original and a simulated extended schema.

The local Docker API passed health, registration, login and profile checks.
PostgreSQL confirmed that the account persisted with an Argon2 hash.
The live catalog returned 32 cars, including 30 available at verification time.
Both `/api/v1/cars/1` and `/api/v1/cars/porsche-taycan-4s` returned the same car.
A missing slug returned 404. Browser testing is still pending.

## Roadmap

1. **Test in the browser.** Register a customer, refresh the dashboard, sign out, try a wrong password, log back in and open a car from the catalog.
2. **Complete catalog data.** Add missing images and retire the compatibility adapter once all databases use the extended schema.
3. **Implement bookings.** Validate dates, prevent overlapping reservations, calculate prices on the server and enforce booking ownership.
4. **Add agency and vehicle management.** Define owner permissions and implement management routes.
5. **Integrate AI and recommendations.** Connect AI requests to authenticated users, align the chat stream format and add recommendations.
6. **Add live availability.** Connect vehicle status updates to the frontend over WebSocket.

### Proposed booking endpoints

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/api/v1/bookings` | Reserve a car |
| GET | `/api/v1/bookings/me` | List the current user's reservations |
| GET | `/api/v1/bookings/{id}` | Retrieve a reservation |
| PATCH | `/api/v1/bookings/{id}/cancel` | Cancel a reservation and retain its history |

The frontend currently estimates the daily rate times the rental days, plus
optional insurance at $14 per day and an $18 service fee per booking.
The backend should recalculate the total before confirming a reservation.

## Coordination with Hamza

| Area | Current difference or decision |
| --- | --- |
| Registration | Both sides require eight or more password characters. The backend generates a unique username. |
| Profile | Authorization uses `role`. Membership `tier` defaults to `Standard` and `preferredFuel` returns null until the database stores these fields. The frontend currently treats fuel preference as optional. |
| Vehicles | Applied the [vehicle migration](backend/migrations/001_vehicle_details.sql) locally. Hamza's [seed script](backend/app/scripts/seed.py) supplies images for six cars. The other 26 use placeholders. |
| Frontend | Login failures and empty catalogs no longer produce demo data. Bookings remain in browser storage per account. Chat and recommendations still use demo data. |
| Chat | `FRONT/HAMZA` sends `prompt` to `/api/v1/chat/stream` and reads text. `AI/HAMZA` accepts `message` at `/ai/ask` and streams server-sent events. Agree on one contract and replace the temporary user ID header. |

## Change log

Update this file only when requested. Add dated entries newest first.

### 2026-12-23

- Documented startup, shutdown and API rebuild commands for the local setup.
- Integrated the frontend from `FRONT/HAMZA` with the versioned auth, profile and catalog endpoints. Started Vite on port 5173.
- Integrated the vehicle model and seed script from `AI/HAMZA`. Removed the eight test customers, seeded six agency owners, six agencies and 32 cars, and verified live catalog lookups. The seed owners cannot sign in. Register a new customer for browser testing.
- Added a separate OAuth2 form endpoint for Swagger's **Authorize** dialog using the existing login service. Verified that the live form login and authenticated profile requests both returned 200.
- Registered a test customer through the running Docker API (201) and confirmed the row in PostgreSQL. Login and authenticated profile retrieval returned 200 with matching profiles. The same profile endpoint returned 401 without a token.

### 2026-12-22

- Added this progress tracker and recorded the backend roadmap.
- Added JWT authentication, profile endpoints, user access controls, versioned routes and configurable CORS. Preserved the root healthcheck.
- Added car listing and lookup without changing Hamza's vehicle model or seed script.
- Fixed user listing for seeded agency accounts with reserved `.test` addresses. Signup and profile updates still validate email input.
- Passed isolated API checks. Docker and PostgreSQL verification is pending.
