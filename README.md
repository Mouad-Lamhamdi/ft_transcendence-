# DevOps setup

## Requirements

- Docker with Docker Compose
- `mkcert`

Install `mkcert` before starting the application. On Linux, follow the
official `mkcert` installation instructions for your distribution.

## Start everything

```bash
cp .env.example .env
make all
```

This starts the frontend, backend, PostgreSQL with pgvector, Ollama, and the
automatic backup service. It also waits for the database seed and AI ingestion
to complete. The application is available at:

- `https://localhost:8443`
- Status page: `https://localhost:8443/status`
- Health check: `https://localhost:8443/health`

`mkcert` creates a certificate signed by a locally trusted certificate
authority. Run `mkcert -install` once, or let `make certs` do it.

Run the service checks:

```bash
make status
```

## Run in the background

```bash
docker compose up --build -d
```

## Backups

Automatic backups run daily at 02:00 UTC and keep seven days of backups in
`backups/`.

Create a backup immediately:

```bash
make backup
```

Restore a custom-format backup:

```bash
make restore FILE=backups/autocars_20261227T000000Z.dump
```

Restoring replaces existing database objects. Stop application writes before
restoring.

## Stop

```bash
make down
```
