# ft_transcendence Backend (Current Status)

Short summary of what is done so far.

## What Is Implemented

- FastAPI app bootstrap in `app/main.py`
- Health endpoint: `GET /health`
- Environment-based settings in `app/core/config.py`
- SQLAlchemy database setup in `app/core/database.py`
- Base models created:
  - `User`
  - `Agency`
  - `Vehicle`
  - `Booking`
- Dockerized backend + PostgreSQL in `docker-compose.yml`

## Project Structure (Core Parts)

- `app/core/`: config + database connection
- `app/models/`: SQLAlchemy models
- `app/routers/`: API routes (next)
- `app/schemas/`: request/response schemas (next)
- `app/services/`: business logic (next)

## Run (Docker)

From `backend/`:

```bash
make up
make ps
```

API: `http://127.0.0.1:8000`
Docs: `http://127.0.0.1:8000/docs`

Logs:

```bash
make logs-api
make logs-db
```

Stop:

```bash
make down
```

## Notes

- `.env` is ignored by git.
- `.env.example` is committed for team setup.
- Tables are created at app startup via FastAPI lifespan.
