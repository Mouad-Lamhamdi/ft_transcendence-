# Auto Cars

This branch contains the FastAPI backend and PostgreSQL setup for Auto Cars. It includes accounts, a public vehicle catalog, customer bookings and agency fleet management.

## Start a fresh backend

Install Docker with Compose, Make, OpenSSL and curl. Start Docker and make sure ports 5432 and 8000 are free. From the repository root, run the following in a fresh checkout.

```sh
cd backend
( set -C && key=$(openssl rand -hex 32) && sed "s/^SECRET_KEY=.*/SECRET_KEY=$key/" .env.example > .env )
make up
make ps
curl -i http://localhost:8000/health
```

The setup command refuses to overwrite an existing `.env`. Keep the generated key private. Wait for PostgreSQL to become healthy and the API to finish starting. Retry the health check if needed. Expect HTTP 200 and `"database":"connected"`.

Open [Swagger UI](http://localhost:8000/docs). A new database starts empty. Run `make seed` from `backend/` for optional demo data, then visit [the catalog](http://localhost:8000/api/v1/cars). Run `make test` for the PostgreSQL test suite.

**Already have a database volume?** Read the [upgrade instructions](backend/README.md#upgrade-an-existing-database) first. Rebuilding the image alone cannot upgrade existing columns. The [backend guide](backend/README.md) also covers local uv development, authentication, permissions and security follow-ups.

## Local checkout boundaries

The following items are local to the development workspace and are excluded from these commits. A fresh checkout can run the backend without them.

- `auto_cars/` contains the separate frontend and local integration work. This branch does not ship a browser client.
- `.My_notes.txt` contains personal notes. Keep it out of Git.
- `COMMIT_WALKTHROUGH.md` and `WHAT_IS_LEFT.md` are working notes. They may describe earlier stages of development.

Use the running API's OpenAPI schema for the current request formats. Older project status notes may predate these routes.
