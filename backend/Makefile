COMPOSE = docker-compose -f docker-compose.yml

.PHONY: up build down restart re ps logs-api logs-db

up:
	$(COMPOSE) up --detach

build:
	$(COMPOSE) up --detach --build

down:
	$(COMPOSE) down

restart:
	$(COMPOSE) down
	$(COMPOSE) up --detach

re:
	$(COMPOSE) rm -f api
	$(COMPOSE) up --detach --build api

ps:
	$(COMPOSE) ps

logs-api:
	docker logs -f location-auto-api

logs-db:
	docker logs -f location-auto-postgres
