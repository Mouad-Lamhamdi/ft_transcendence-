# Auto Cars API

FastAPI backend and PostgreSQL database for the Auto Cars frontend.

## Run the integrated app locally

1. Create the backend environment file and set a private `SECRET_KEY`:

   ```bash
   cp backend/.env.example backend/.env
   ```

2. Start PostgreSQL and the API from the repository root:

   ```bash
   cd backend
   make up
   ```

3. Configure and run the frontend:

   ```bash
   cd ../auto_cars
   cp .env.example .env
   npm install
   npm run dev
   ```

The frontend uses `VITE_API_BASE_URL` to enable live API requests. The default
backend URL is `http://localhost:8000/api/v1`. The backend allows the default
Vite origin, `http://localhost:5173`; if Vite selects another port, set
`FRONTEND_ORIGIN` in `backend/.env` to that exact origin and restart the API.

API health: `http://localhost:8000/health`

Interactive API docs: `http://localhost:8000/docs`

The AI endpoints require Ollama to be running on the host with the configured
chat and embedding models. Car browsing, registration/login, recommendations,
and both AI chat pages use the API. Bookings and agency-published cars are
currently stored in the browser; there are no booking or agency-management API
routes yet.

## Docker commands

```bash
cd backend
make up       # Start API and database
make ps       # Show service status
make logs-api
make logs-db
make down     # Stop services; preserves the database volume
```
