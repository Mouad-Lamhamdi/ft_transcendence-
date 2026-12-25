all: .env certs/cert.pem
	docker compose up --build

.env:
	cp .env.example .env

certs/cert.pem:
	mkdir -p certs
	openssl req -x509 -newkey rsa:2048 -nodes -days 365 -keyout certs/key.pem -out certs/cert.pem -subj "/CN=localhost"

down:
	docker compose down

logs:
	docker compose logs -f

.PHONY: all down logs
