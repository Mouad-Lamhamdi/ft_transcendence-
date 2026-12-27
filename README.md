# Auto Cars

Auto Cars uses a React frontend, FastAPI and PostgreSQL with pgvector. It includes accounts, a public vehicle catalog, customer bookings and agency fleet management.

## Start the whole project

You need Docker with Compose, Make and OpenSSL. On a Mac, also install `mkcert`. On Linux, `make` downloads it. The first start downloads several GB, so it takes some time.

```sh
make
```

This starts the website, the API, PostgreSQL, Ollama and the daily backup. It also creates `.env` and the HTTPS certificate, adds the demo cars and prepares the AI documents.

| Page | Address |
| --- | --- |
| Website | https://localhost:8443 |
| Service status | https://localhost:8443/status |
| Health check | https://localhost:8443/health |
| Grafana | https://localhost:8443/grafana |

`make status` checks every service, `make logs` shows the logs and `make down` stops everything.

### Monitoring with Prometheus and Grafana

Run `make monitoring` to start Prometheus, Grafana and the exporters. The full
project start also includes them. Grafana is available only through the HTTPS
Nginx route above and requires authentication. Set `GRAFANA_ADMIN_USER` and
`GRAFANA_ADMIN_PASSWORD` in `.env`; `make` generates a random password when it
creates a fresh `.env`.

The monitoring stack collects FastAPI request metrics, host metrics, container
metrics, PostgreSQL metrics, Nginx metrics and HTTP endpoint probes. Prometheus
loads alert rules from `prometheus/rules/`, and Grafana provisions the
`Auto Cars Overview` dashboard and Prometheus datasource automatically.

### Backups and recovery

A backup of the database is made every day at 02:00 UTC in `backups/`, and kept for seven days. To make one now, run `make backup`.

To restore a backup, stop the API, restore the file, then start again:

```sh
docker compose stop backend
make restore FILE=backups/<file>.dump
make
```

Restoring replaces the current data.

# Development setup

The next sections run the backend and the website separately, without HTTPS.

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

The database image must provide the vector extension. Back up existing volumes before changing images. Startup enables the extension before creating and checking tables.

## Frontend

From the repository root, run `cd auto_cars`, install the locked dependencies with `npm ci`, then run `npm run dev`. Use the origin configured in `backend/.env` (default `http://localhost:5173`). Review `auto_cars/.env.example` for local settings. Keep environment files and personal notes out of Git.

## Admin console and evaluator walkthrough

Configure `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `backend/.env` (use a password of at least eight characters), then create or promote that account:

```sh
cd backend
uv run --frozen python -m app.scripts.seed_admin
```

For the Docker API, run `docker compose exec -T api python -m app.scripts.seed_admin` from `backend/`. If you changed `.env` after starting the API, run `make re` first. For an existing database, apply the [backend upgrade steps](backend/README.md#upgrade-an-existing-database) before testing.

Use separate accounts or browser sessions to demonstrate each role:

1. Sign in as a customer to see `/dashboard`.
2. Sign in as an agency owner to see `/agency`.
3. Sign in with the seeded admin account to open `/admin`; the **Users** section is also available at `/admin/users`.

The Users page is admin-only and supports creating customer/agency-owner accounts, editing name/email/username, changing roles, and confirmed deletion. The last admin cannot be removed or demoted. Deletion is blocked when related business history exists rather than cascading through agencies, bookings, or reviews.

### Admin visual design

- **Colors:** deep navy `#0b1120` for the dark canvas, slate surfaces and borders for hierarchy, orange `#f97316` / `#ea580c` for primary actions, and emerald/amber/red badges for state and risk.
- **Typography:** Inter with system sans-serif fallbacks, configured in [index.css](auto_cars/src/index.css).
- **Icons:** lightweight outline icons from `lucide-react`, used consistently for navigation and actions.
- **Reusable controls:** [Input](auto_cars/src/components/ui/Input.tsx), [Select](auto_cars/src/components/ui/Select.tsx), [Card](auto_cars/src/components/ui/Card.tsx), [Badge](auto_cars/src/components/ui/Badge.tsx), and [Modal](auto_cars/src/components/ui/Modal.tsx), alongside the existing [Button](auto_cars/src/components/ui/Button.tsx). These are used in the admin console rather than being showcase-only components.

## Technical Stack (AI)

| Technology | Used for | Why we chose it |
| --- | --- | --- |
| **Ollama** | Runs the AI models on our own machine | Free, no API key, and user messages are not sent to an outside AI service |
| **qwen3:4b-instruct** | Writes the chat answers and classifies the reviews | Small enough for a laptop, and it can return JSON that follows a schema |
| **all-minilm** | Turns text into vectors of 384 numbers (embeddings) | Very small and fast, good for short English texts |
| **pgvector** | Stores and compares the vectors inside PostgreSQL | One database for everything: we can mix vector search with normal SQL filters |
| **httpx** | Calls Ollama from FastAPI | Asynchronous, so the server can do other work while the model is writing |
| **Server-Sent Events (SSE)** | Sends the answer to the browser piece by piece | The answer only goes in one direction, so WebSockets are not needed |

## Instructions (AI)

Prerequisites: Docker, and [Ollama](https://ollama.com) running on the host machine.

1. Download the two models:

   ```bash
   ollama pull qwen3:4b-instruct-2507-q4_K_M
   ollama pull all-minilm
   ```

2. Complete the backend setup above and check your Ollama settings in `backend/.env`.
3. Start the backend, then add the demo cars and create the AI documents:

   ```bash
   docker exec location-auto-api python -m app.scripts.seed
   docker exec location-auto-api python -m app.scripts.ingest
   ```

Run `ingest` again each time the cars or the articles in `backend/app/ai/knowledge` change.

## Database Schema (AI)

```mermaid
erDiagram
    users ||--o{ ai_usage : "uses"
    users ||--o{ reviews : "writes"
    users ||--o{ user_interests : "has"
    vehicles ||--o{ reviews : "receives"
    vehicles |o..o| ai_documents : "same slug"
    vehicles |o..o{ user_interests : "same slug"
```

| Table | Purpose | Key fields |
| --- | --- | --- |
| `ai_documents` | The texts the AI can search: one per car, and one per section of our help articles | `source` (string: `vehicle` or `knowledge`), `source_id` (string), `title` (string), `content` (text), `embedding` (vector of 384) |
| `ai_usage` | Counts the requests and tokens of each user, for the rate limits | `user_id` (integer), `window` (string: `minute` or `day`), `window_start` (date), `requests` (integer), `tokens` (integer) |
| `reviews` | Car reviews with the result of the AI check | `vehicle_id` (integer), `user_id` (integer), `rating` (integer), `comment` (text), `sentiment` (string), `status` (string: `published` or `hidden`), `moderation_reason` (string) |
| `user_interests` | The cars the AI found for each user's questions | `user_id` (integer), `car_slug` (string), `score` (float), `created_at` (date) |

A user can write one review per car. The dotted lines are links by car slug, without a foreign key.

## Features List (AI)

| Feature | Description | Made by |
| --- | --- | --- |
| AI Chat | Answers questions about our cars and rental rules, and shows its sources | Hamza (backend), 7vmzvait (page) |
| General assistant | A free chat with the model, without searching our data | Hamza (backend), 7vmzvait (page) |
| Voice input | The user speaks, and the browser writes the text in the assistant | Hamza,  7vmzvait |
| Recommendations | Suggests cars based on what the user asked in the AI Chat | Hamza (backend), 7vmzvait (page) |
| Car reviews | The AI finds the sentiment of each review and hides unacceptable ones | Hamza (backend), 7vmzvait (page) |

## Proposed AI modules (9 points subject to evaluation)

| Module | Type | Points |
| --- | --- | --- |
| Complete LLM system interface | Major | 2 |
| Complete RAG system | Major | 2 |
| Recommendation system using machine learning | Major | 2 |
| Sentiment analysis for user-generated content | Minor | 1 |
| Content moderation AI | Minor | 1 |
| Voice/speech integration | Minor | 1 |

### LLM system interface (Major, 2 points)

**Why:** customers can ask questions in their own words instead of searching through pages.

**How it works:**

- `POST /api/v1/ai/playground` sends the user's message to the model and streams the answer with SSE. The events are `token`, `done` and `error`. `/ai/ask` adds one more, `sources`.
- **Rate limiting:** each user can send 10 AI requests per minute and use 60,000 tokens per day. The counters are in PostgreSQL. Above the limit, the server answers `429` and says when to try again.
- **Error handling:** if Ollama is stopped or too slow, the user gets a clear message instead of a crash.

**Made by:** Hamza (backend), 7vmzvait (page).

### RAG system (Major, 2 points)

**Why:** a language model does not know our cars, prices or rules. RAG gives it our data before it answers.

**How it works:**

1. **Prepare:** `ingest.py` turns each car and each section of our help articles into a text and a vector, and saves them in `ai_documents`. With the demo data, this gives 32 cars and 63 article sections.
2. **Filter:** we look for a fuel, a gearbox or a city in the question and turn them into SQL conditions. "Not electric" becomes a condition that removes electric cars.
3. **Search:** the question becomes a vector, and pgvector finds the closest documents. Cars and articles are searched separately, so one cannot push out the other.
4. **Answer:** the model receives only these documents and the question. The user also receives the list of sources.

If nothing matches, the server answers directly without calling the model.

**Made by:** Hamza (backend), 7vmzvait (page).

### Recommendation system (Major, 2 points)

**Why:** a customer who asked about family cars should not have to search the whole catalog again.

**How it works:** we use **content-based filtering**, which compares the cars themselves.

1. **Behavior:** for each question in the AI Chat, we save the 3 best cars it found. We do not save the message.
2. **Taste:** we calculate the average vector of the saved cars. A car counts more if it matched the question well.
3. **Recommendation:** `GET /api/v1/recommendations` returns the 6 available cars closest to this average.
4. **Improvement over time:** each new question adds to the user's profile, and halves the weight of the older ones. The profile uses the last 30 saved cars.

The vectors come from a trained model (`all-minilm`). We do not train a model ourselves: the user's profile changes, not the model. A new user sees our best rated cars.

**Made by:** Hamza (backend), 7vmzvait (page).

### Sentiment analysis (Minor, 1 point)

**Why:** customers and agencies can quickly see if people are happy with a car.

**How it works:** when a user sends a review, the model classifies it as `positive`, `neutral` or `negative`. The answer must follow a JSON schema, and we validate it with Pydantic. `GET /api/v1/cars/{slug}/reviews/summary` gives the number of each and the percentage of positive reviews.

**Made by:** Hamza (backend), 7vmzvait (page).

### Content moderation (Minor, 1 point)

**Why:** insults, spam and private information must not appear on the website.

**How it works:** the same request also looks for insults, hate, threats, sexual content, spam and private data. An unacceptable review is saved as `hidden`, and its author sees the reason and can correct it. A negative but polite review is always allowed by our rules. If the AI is not available, the review is refused, so nothing is published without a check.

**Made by:** Hamza (backend), 7vmzvait (page).

### Voice integration (Minor, 1 point)

**Why:** speaking is easier than typing on a phone, and it helps people who have difficulty typing.

**How it works:** the microphone button uses the browser's Web Speech API. The text appears in the message box, so the user can correct it before sending. There is a clear message if the browser does not support it, or if the microphone is missing or blocked.

**Made by:** 7vmzvait.

## Individual Contributions: Hamza (AI)

- The Ollama client: streaming, embeddings, JSON answers and errors.
- The AI routes, the SSE format, and the limits per minute and per day.
- The RAG: pgvector, the documents, the help articles, the filters and the search.
- The recommendations.
- The reviews backend, with sentiment analysis and moderation.
- The extra vehicle fields, and the demo data.

### Challenges

| Problem | Cause | Solution |
| --- | --- | --- |
| With 20 chats at the same time, the whole website stopped answering | Each answer kept a database connection open until the end | We release the connection before streaming. In the same test, the car list then answered in 0.05 seconds or less |
| The AI invented cars | "I do not want an electric car" searched only electric cars, found none, and the model filled the gap | "Not" is now an SQL filter, and the prompt says clearly when no car matches |
| A user who refused electric cars was recommended electric cars, in our first tests | We used the vector of the question, and vectors do not understand "not" | We use the vectors of the cars that were found instead |

### Known limitations

- The model is small, so it can still make mistakes. The car pages are the reference for prices and details.
- The AI Chat is not reliable for counting cars or comparing prices. The catalog does this exactly.
- The search works best in English.
- Ollama may answer one question at a time, so users can wait when many people ask together.
- Voice input does not work in every browser.

## Resources (AI)

- [FastAPI documentation](https://fastapi.tiangolo.com/)
- [Ollama API documentation](https://github.com/ollama/ollama/blob/main/docs/api.md)
- [pgvector](https://github.com/pgvector/pgvector)
- [all-MiniLM-L6-v2, the embedding model](https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2)
- [Retrieval-Augmented Generation, the original paper](https://arxiv.org/abs/2005.11401)
- [MDN: Server-sent events](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events)
- [MDN: Web Speech API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API)

### How AI was used

For the AI part of the project, Hamza used an AI assistant (Claude) to:

- **Learn:** explain RAG, embeddings, SSE and rate limiting.
- **Write code:** suggest code for the AI backend, including the RAG filters, the reviews and the recommendations. Hamza added it to the project step by step, and tested it.
- **Create content:** write the first version of the help articles, the demo cars and this part of the README.
- **Review and test:** find bugs, such as the chat freeze and the invented cars, and test the fixes.

Hamza chose the features, and is responsible for the final code.
