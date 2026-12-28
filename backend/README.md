# Auto Cars backend

Run commands here from `backend/`. This guide is for working on the backend alone. To run the whole project, use `make` from the [root README](../README.md#instructions).

You need Docker with Compose, Make, OpenSSL and curl, with ports 5432 and 8000 free. Create a private `.env` once. This command refuses to overwrite an existing file:

```sh
( set -C && key=$(openssl rand -hex 32) && pass=$(openssl rand -hex 16) &&
  sed -e "s/^SECRET_KEY=.*/SECRET_KEY=$key/" -e "s/change_me/$pass/" .env.example > .env )
```

Never commit that file. PostgreSQL keeps its first password: if you already have a database volume, set `POSTGRES_PASSWORD` in `.env` to the password it was created with. The old default is in the Git history of `docker-compose.yml`.

## Run with Docker

```sh
make up
make ps
curl -i http://localhost:8000/health
```

Compose starts PostgreSQL 16 and waits for its health check before starting FastAPI. Wait for HTTP 200 before using [Swagger](http://localhost:8000/docs). Check `make logs-api` or `make logs-db` if startup fails. The Makefile detects both `docker compose` and `docker-compose`.

- On an empty database the API creates the model tables. Seeding is optional. Run `make seed` to populate demo agencies and cars. Seed owners cannot log in. Repeating the seed adds the missing cars and keeps the changes made to the others. Conflicting owner accounts, agency ownership or vehicle assignments abort the import.
- `make re` builds the API first, then replaces its container. Use it after changing code, dependencies, tests or API environment settings. The image contains a copy of the source, SQL and tests. There is no live source mount.
- `make down` stops and removes the containers while retaining the named database volume. `make restart` brings the stack down and up using existing images. Neither command runs upgrade SQL.

## Upgrade an existing database

First back up the volume or database and verify that you can restore it. Stop other writers. These instructions assume the existing Auto Cars schema with `vehicles` and `bookings` tables. For a stopped stack, start PostgreSQL with `docker compose up -d postgres` and wait for a healthy state. Substitute `docker-compose` for `docker compose` on legacy installations.

```sh
make stop-api
make ps
make migrate
```

Proceed only after the SQL succeeds.

```sh
make re
make ps
curl -i http://localhost:8000/health
```

`make migrate` feeds the checkout's SQL to psql in the Compose PostgreSQL container. It targets that container's configured database, regardless of a host `DATABASE_URL`. Each file runs in its own transaction; earlier migrations can remain applied if a later one fails.

1. [001_vehicle_details.sql](migrations/001_vehicle_details.sql) adds catalog fields and indexes. Duplicate non-null slugs can block the unique index.
2. [002_booking_prices.sql](migrations/002_booking_prices.sql) converts prices to fixed precision, adds nullable rate and insurance snapshots, and requires return dates after pickup. Check old prices for rounding or overflow and inspect invalid date ranges before retrying. Historical snapshots remain unknown.
3. [003_audit_events.sql](migrations/003_audit_events.sql) adds the administrator activity log and its indexes.

Startup creates missing tables and checks mapped column names, fixed-precision prices, the unique slug index and the named booking date check. It stops with an error on detected gaps. If the API enters a restart loop, inspect `make logs-api` and stop it before migrating. The checks cover known changes only. Inspect unresolved differences manually. Restart every API process after database changes because catalog column metadata is cached. Keep the existing volume.

## Run with uv and test

With Python 3.12 or newer, uv and the same `.env`, start PostgreSQL and leave port 8000 free for the host process. The example uses `localhost:5432` on the host. Compose overrides the API database hostname to `postgres`.

```sh
docker compose up -d postgres
make ps
set -a; . ./.env; set +a
uv run --frozen python -m uvicorn app.main:app --reload
```

Use a development database with permission to create and drop schemas. Tests use temporary PostgreSQL schemas with a separate search path. Choose either command depending on where you run the API.

```sh
# Running Docker API
make test

# Host checkout with PostgreSQL running
uv run --frozen python -m unittest discover -s tests -v
```

The suite covers authentication, permissions, CORS, catalog lookups, booking overlap and concurrency, fleet changes, administrator operations and audit events, repeated seeding and schema upgrades.

## API guide

All routes below use `/api/v1`. The health check stays at `/health`.

- Register with `POST /auth/register` using `fullName`, `email`, `password` (at least eight characters) and optional `role`. Choose `customer` (default) or `agency_owner`. Legacy `agency` input still works. Signup rejects `admin`, unknown roles and extra fields.
- `POST /auth/login` accepts JSON email and password. Send the returned `accessToken` as a Bearer token. In Swagger, select **Authorize** and use the email as the username. Swagger submits the form to `/auth/token`. Check the profile with `GET /auth/me`.
- Registration and JSON login return `{accessToken, user}`. Both `GET /auth/me` and `GET /users/me` return the same user directly. Its fields are `id` (string), `fullName`, `email`, `memberSince`, `role`, `preferredFuel` (nullable) and `tier`. Read `user.role` for dashboard routing. Existing admins retain `admin`.
- Both owner spellings map to `agency` in PostgreSQL and to `agency_owner` on the profile. Permissions use the current database role, even with an older token. Listing or creating users through `/users` requires admin access. `POST /users` accepts `username`, `full_name`, `email`, `password`, and optional `role` (`customer` or `agency_owner`). Admins can edit `username`, `fullName`, and `email` with `PATCH /users/{user_id}`. Updating or deleting a user requires that user or an admin; deletion returns 409 while linked records exist.
- Admins can use `/admin/overview`, `/admin/activity`, `/admin/bookings`, and `/admin/reviews`. The activity endpoint removes and excludes events older than 90 days. Account/role changes, authentication outcomes, booking changes, agency/fleet changes and review moderation are recorded without passwords or raw failed-login identifiers. The admin UI can add/edit/delete customer and agency-owner accounts, cancel eligible bookings, edit vehicle details/availability, and hide or publish reviews. Account deletion is blocked while linked records exist; agency or vehicle deletion is not offered in the UI.
- `PATCH /users/{user_id}/role` accepts `customer`, `agency_owner`, or `admin`; the last admin cannot be demoted or deleted. Role changes are recorded in the activity log.
- `GET /cars` and `GET /cars/{car_id}` are public. Detail lookup accepts a slug, numeric ID or `car-<id>`. Catalog status reflects the vehicle's availability flag. A date-specific booking can still conflict.
- Customers use `POST /bookings` with `carId`, `pickupDate`, `returnDate` and optional `includeInsurance`. Prices use the daily rate plus 14 per insured day and a flat 18 service fee. Another rental can begin on the return date. Overlaps and unavailable cars return 409. Use `GET /bookings/me` for personal history. Only the booking owner or an admin can read `GET /bookings/{id}` or use `PATCH /bookings/{id}/cancel`.

### Agency and fleet workflow

Register an agency account and authorize it in Swagger. Use the numeric IDs returned by the management routes.

| Request | Behavior |
| --- | --- |
| `POST /agencies` | Send `{"name":"City Rentals","city":"Rabat"}`. The signed-in user becomes the owner. |
| `GET /agencies` | Lists owned agencies. Admins can see all. |
| `GET` or `PATCH /agencies/{agency_id}` | Read the agency or edit name, city and description. |
| `POST /agencies/{agency_id}/vehicles` | Send `{"title":"City EV","category":"EV","pricePerDay":45.25,"slug":"city-ev"}`. City defaults to the agency city. The slug is optional and fixed at creation. |
| `GET /agencies/{agency_id}/vehicles` | Lists that fleet. Use numeric `id` for edits. String `ownerId` matches the owner's profile ID and `carId` matches the catalog and booking identifier. |
| `GET /agencies/{agency_id}/bookings` | Read reservations for that fleet, including cancelled ones. Customer account details are omitted. |
| `PATCH /agencies/{agency_id}/vehicles/{vehicle_id}` | Change details, price or availability, for example `{"isAvailable":false}`. |
| `DELETE /agencies/{agency_id}/vehicles/{vehicle_id}` | Returns 204 on removal, which also removes the reviews of the car, or 409 for any booking history, including cancellations. Disable the car instead to retain its history. |

Only agency owners and admins can manage a given agency. Another owner's agency returns 403. A vehicle outside the selected fleet returns 404. Requests cannot assign owner IDs or transfer vehicles.

Signup creates a user only. Load `GET /agencies` to select an agency or create the first one. The public catalog omits owner IDs. `GET /bookings/me` lists personal bookings only. Managing a fleet does not grant permission to cancel customer bookings.

## Configuration and open security work

- Set `FRONTEND_ORIGIN` to the browser's exact origin, including port. The default is `http://localhost:5173`. The local frontend uses `VITE_API_BASE_URL` with a default of `http://localhost:8000/api/v1`. Browser integration requires separate verification.
- Compose publishes ports 5432 and 8000 and reads the database password from `.env`. Restrict access and move credentials to managed secrets before deployment. Plan rotation for existing database roles and JWT keys. Settings require a nonempty signing key but do not enforce strong entropy.
- After 5 wrong passwords, an email must wait up to 5 minutes. The counter is in memory, so it restarts with the API. Add a registration limit. Decide how to approve agencies and provision admins. Agency signup currently grants immediate access to create an agency.
- Review the local client's JWT storage in localStorage, exposure to injected scripts and cleanup after a 401. Access tokens default to 30 minutes. Define server-side revocation requirements for logout and compromised accounts.
