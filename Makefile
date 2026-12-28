MKCERT ?= $(shell command -v mkcert || printf '%s' "$(HOME)/.local/bin/mkcert")

all: .env certs
	docker compose up --build -d
	docker compose wait init
	docker compose exec -T backend python -m app.scripts.seed

.env:
	sed -e "s/^POSTGRES_PASSWORD=.*/POSTGRES_PASSWORD=$$(openssl rand -hex 16)/" \
	    -e "s/^SECRET_KEY=.*/SECRET_KEY=$$(openssl rand -hex 32)/" \
	    -e "s/^GRAFANA_ADMIN_PASSWORD=.*/GRAFANA_ADMIN_PASSWORD=$$(openssl rand -hex 16)/" .env.example > .env

certs: certs/cert.pem

seed:
	docker compose exec -T backend python -m app.scripts.seed

ingest:
	docker compose exec -T backend python -m app.scripts.ingest

seed-admin:
	docker compose exec -T backend python -m app.scripts.seed_admin

certs/cert.pem:
	mkdir -p certs
	@test -x "$(MKCERT)" || $(MAKE) install-mkcert
	$(if $(filter Linux,$(shell uname)),TRUST_STORES=nss) $(MKCERT) -install
	$(MKCERT) -cert-file certs/cert.pem -key-file certs/key.pem localhost 127.0.0.1 ::1

install-mkcert:
	@test "$$(uname -sm)" = "Linux x86_64" || { echo "Install mkcert first (on a Mac: brew install mkcert)"; exit 1; }
	mkdir -p "$(HOME)/.local/bin"
	curl -fsSL https://github.com/FiloSottile/mkcert/releases/download/v1.4.4/mkcert-v1.4.4-linux-amd64 -o "$(HOME)/.local/bin/mkcert"
	chmod 700 "$(HOME)/.local/bin/mkcert"

down:
	docker compose down

logs:
	docker compose logs -f

backup:
	docker compose exec backup /bin/sh /usr/local/bin/backup.sh

restore:
	@test -n "$(FILE)" || { echo "Usage: make restore FILE=backups/<file>.dump"; exit 1; }
	docker compose exec -T db /bin/sh -c 'PGPASSWORD="$$POSTGRES_PASSWORD" pg_restore --clean --if-exists --no-owner --no-acl -U "$$POSTGRES_USER" -d "$$POSTGRES_DB"' < "$(FILE)"

status:
	docker compose ps
	@curl --insecure --fail --silent --show-error --max-time 10 https://localhost:8443/status >/dev/null
	@curl --insecure --fail --silent --show-error --max-time 10 https://localhost:8443/health
	@curl --insecure --fail --silent --show-error --max-time 10 https://localhost:8443/api/v1/ollama/health
	@curl --insecure --fail --silent --show-error --max-time 10 https://localhost:8443/grafana/api/health >/dev/null

monitoring: .env
	docker compose up --build -d prometheus grafana node-exporter postgres-exporter cadvisor nginx-exporter blackbox-exporter nginx

.PHONY: all certs seed ingest seed-admin install-mkcert down logs backup restore status monitoring
