COMPOSE ?= $(shell docker compose version >/dev/null 2>&1 && echo 'docker compose' || echo 'docker-compose')
PSQL = $(COMPOSE) exec -T postgres sh -c 'psql -X -v ON_ERROR_STOP=1 -U "$$POSTGRES_USER" -d "$$POSTGRES_DB"'

.PHONY: up build down restart re ps logs-api logs-db migrate stop-api seed test

up:
	$(COMPOSE) up --detach

build: re

down:
	$(COMPOSE) down

restart:
	$(COMPOSE) down
	$(COMPOSE) up --detach

stop-api:
	$(COMPOSE) stop api

re:
	$(COMPOSE) build api
	$(COMPOSE) stop api
	$(COMPOSE) rm -f api
	$(COMPOSE) up --detach api

migrate:
	$(PSQL) < migrations/001_vehicle_details.sql
	$(PSQL) < migrations/002_booking_prices.sql
	$(PSQL) < migrations/003_audit_events.sql

seed:
	$(COMPOSE) exec -T api python -m app.scripts.seed

test:
	$(COMPOSE) exec -T api python -B -m unittest discover -s tests -v

ps:
	$(COMPOSE) ps

logs-api:
	docker logs -f location-auto-api

logs-db:
	docker logs -f location-auto-postgres
