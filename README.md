*This project has been created as part of the 42 curriculum by het-taja, molamham, haitaabe, ymazoz.*

# Auto Cars

## Contents

- [Description](#description)
- [Instructions](#instructions)
- [Team Information](#team-information)
- [Project Management](#project-management)
- [Technical Stack](#technical-stack)
- [Database Schema](#database-schema)
- [Features List](#features-list)
- [Modules](#modules)
- [Individual Contributions](#individual-contributions)
- [Known Limitations](#known-limitations)
- [Resources](#resources)

## Description

**Auto Cars** is a car rental website for six cities in Morocco. Customers find a car, book it and review it. Agencies manage their own cars, and administrators manage the whole platform. An AI assistant, running on our own machine, answers questions about the cars and the rental rules.

**Goal:** make renting a car simple, from the first question to the booking.

**Key features:**

- A catalog of 117 demo cars with photos, search, filters, sorting and pages.
- Bookings with a price calculated by the server. Two people can never book the same car for the same dates.
- Three roles (customer, agency owner and administrator), each with its own dashboard.
- An AI chat that answers from our own data and shows its sources.
- Car recommendations based on what the user asked in the AI chat.
- Car reviews, checked by the AI before they are published.
- An app that can be installed, with a page that still opens offline.
- HTTPS, daily backups, a status page and monitoring.

## Instructions

### Prerequisites

| Tool | Notes |
| --- | --- |
| Docker with Compose v2 | Runs every part of the project |
| Make and OpenSSL | `make` creates the secrets and starts the project |
| mkcert | Creates the HTTPS certificate. On Linux (x86_64), `make` downloads it. On a Mac, run `brew install mkcert` |
| Google Chrome | Latest stable version |

You need about 20 GB of free disk space and 8 GB of memory for Docker. The first start downloads several GB, including the two AI models.

### Start the project

```sh
make
```

This one command:

1. creates `.env` with random passwords and keys, if it does not exist;
2. creates the HTTPS certificate;
3. builds and starts all the services;
4. downloads the AI models;
5. adds the demo agencies and cars, and prepares the AI documents.

Then open **https://localhost:8443** and create an account.

| Page | Address |
| --- | --- |
| Website | https://localhost:8443 |
| Service status | https://localhost:8443/status |
| Health check | https://localhost:8443/health |
| Grafana | https://localhost:8443/grafana |

### Configuration (`.env`)

`make` creates this file from [.env.example](.env.example). It is ignored by Git and must stay private.

| Variable | Meaning |
| --- | --- |
| `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` | Database account. PostgreSQL keeps the first password, so do not change it after the first start |
| `SECRET_KEY` | Signs the login tokens |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Optional administrator account, see below |
| `FRONTEND_ORIGIN`, `VITE_API_BASE_URL` | Address of the website and of the API |
| `GRAFANA_ADMIN_USER`, `GRAFANA_ADMIN_PASSWORD` | Grafana account |
| `OLLAMA_MODEL`, `EMBEDDING_MODEL` | The AI models |
| `OLLAMA_BASE_URL` | Set it only to use the Ollama app of the computer instead of the container |

### Create the administrator account

1. Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` (at least 8 characters) in `.env`.
2. Run `make` again, so the API receives the new values.
3. Run `make seed-admin`.
4. Sign in with this account, then open `/admin`.

### Useful commands

| Command | What it does |
| --- | --- |
| `make status` | Checks the services |
| `make logs` | Shows the logs |
| `make down` | Stops everything and keeps the data |
| `make seed` | Adds the missing demo cars. It keeps the changes made in the app |
| `make ingest` | Updates the AI documents after a change in the cars or the help articles |
| `make backup` | Makes a backup now |
| `make monitoring` | Starts only the monitoring services |

### Restore a backup

A backup is made every day at 02:00 UTC in `backups/` and kept for seven days. To restore one, stop the API, restore the file, then start again:

```sh
docker compose stop backend
make restore FILE=backups/<file>.dump
docker compose up -d
```

### Show the three roles to an evaluator

Use a separate browser session for each account.

1. **Customer:** create an account, book a car, then open `/dashboard`.
2. **Agency owner:** create an agency account, then open `/agency` to create an agency and add a car.
3. **Administrator:** sign in with the account created above, then open `/admin` and `/admin/users`.

### Work on one part only

- [Backend guide](backend/README.md): local development, database upgrades, the API and the tests.
- [Frontend guide](auto_cars/README.md): development server, build and lint.

## Team Information

| Member | Role | Responsibilities |
| --- | --- | --- |
| Hamza Et-Tajani (het-taja) | Project Manager, Developer (AI) | The AI services, the demo data and bringing the branches together |
| Mouad Lamhamdi (molamham) | Product Owner, Developer (backend) | The API, the database, accounts, permissions and bookings |
| haitaabe | Technical Lead, Developer (frontend) | The website, the design system, the dashboards and the PWA |
| ymazoz | Developer (DevOps) | Docker, HTTPS, backups, the status page and the monitoring |

## Project Management

- **Task distribution:** each member owns one part (AI, backend, frontend or DevOps) and works on their own Git branch.
- **Bringing the work together:** the branches are merged into `main`. GitHub Actions then checks the frontend code and builds the Docker images.
- **Meetings:** every three days, then every day during the last three days.
- **Tools:** Git, GitHub and GitHub Issues.
- **Communication:** Discord and WhatsApp.

## Technical Stack

### Frontend

| Technology | Why we chose it |
| --- | --- |
| **React 19** | Components can be used again on many pages |
| **TypeScript** | Finds many mistakes before the code runs |
| **Vite** | Fast development server and build |
| **Tailwind CSS 4** | Consistent styles, and an easy dark mode |
| **React Router, Axios, Lucide** | Pages, requests to the API and icons |

### Backend

| Technology | Why we chose it |
| --- | --- |
| **FastAPI** (Python 3.12) | Checks every input, creates the API documentation and supports streaming |
| **SQLAlchemy 2** | We write queries in Python, and values are never pasted into the SQL |
| **Pydantic** | Describes and validates the data |
| **PyJWT and Argon2** | Signed login tokens and protected passwords |

### Database

**PostgreSQL 17 with pgvector.** Cars, users and bookings are strongly connected, so a relational database fits well. PostgreSQL can lock a car during a booking, which prevents double bookings. With pgvector, the same database also searches the AI documents.

### AI

| Technology | Used for | Why we chose it |
| --- | --- | --- |
| **Ollama** | Runs the AI models | Free, no API key, and the messages stay on our machine |
| **qwen3:4b-instruct** | Writes the answers and checks the reviews | Small enough for a laptop, and can return JSON that follows a schema |
| **all-minilm** | Turns text into vectors of 384 numbers | Very small and fast, good for short English texts |
| **Server-Sent Events (SSE)** | Sends the answer piece by piece | The answer goes in one direction only, so WebSockets are not needed |

### DevOps

| Technology | Why we chose it |
| --- | --- |
| **Docker Compose** | The same project runs on every computer with one command |
| **Nginx** | One HTTPS address for the website, the API and Grafana |
| **mkcert** | A local certificate that the browser trusts |
| **Prometheus and Grafana** | Collect the metrics, show them and check the alert rules |

## Database Schema

```mermaid
erDiagram
    users ||--o{ agencies : "owns"
    agencies ||--o{ vehicles : "has"
    users ||--o{ bookings : "makes"
    vehicles ||--o{ bookings : "is booked in"
    users ||--o{ reviews : "writes"
    vehicles ||--o{ reviews : "receives"
    users ||--o{ ai_usage : "uses"
    users ||--o{ user_interests : "has"
    users |o--o{ audit_events : "does"
    vehicles |o..o| ai_documents : "same slug"
    vehicles |o..o{ user_interests : "same slug"

    users {
        int id PK
        string email UK
        string username UK
        string hashed_password
        string full_name
        string role
        datetime created_at
    }
    agencies {
        int id PK
        int owner_id FK
        string name UK
        string city
        text description
    }
    vehicles {
        int id PK
        int agency_id FK
        string slug UK
        string title
        string category
        decimal daily_price
        string fuel
        string transmission
        int seats
        json features
        string image_url
        bool is_available
    }
    bookings {
        int id PK
        int vehicle_id FK
        int user_id FK
        date start_date
        date end_date
        string status
        decimal daily_rate
        bool include_insurance
        decimal total_price
    }
    reviews {
        int id PK
        int vehicle_id FK
        int user_id FK
        int rating
        text comment
        string sentiment
        string status
        string moderation_reason
    }
    ai_documents {
        int id PK
        string source
        string source_id
        string title
        text content
        vector embedding
    }
    ai_usage {
        int user_id PK
        string window PK
        datetime window_start PK
        int requests
        int tokens
    }
    user_interests {
        int id PK
        int user_id FK
        string car_slug
        float score
        datetime created_at
    }
    audit_events {
        int id PK
        int actor_id FK
        string event_type
        string target_type
        string target_id
        text summary
        json metadata_json
        datetime created_at
    }
```

| Table | Purpose |
| --- | --- |
| `users` | Accounts. The role is `customer`, `agency` or `admin` |
| `agencies` | Rental agencies. Each one has an owner |
| `vehicles` | The cars of each agency |
| `bookings` | Reservations. The price is saved, so a later price change does not modify an old booking |
| `reviews` | One review per user and car, with the result of the AI check |
| `ai_documents` | The texts the AI can search: one per car, and one per section of our help articles |
| `ai_usage` | Counts the AI requests and tokens of each user, for the limits |
| `user_interests` | The cars the AI found for each user's questions |
| `audit_events` | Important actions, for the administrators. Kept for 90 days |

The dotted lines are links by car slug, without a foreign key. The diagram shows the key fields. The complete tables are in [backend/app/models](backend/app/models).

## Features List

| Feature | Description | Made by |
| --- | --- | --- |
| Accounts | Sign up, sign in and sign out, as a customer or an agency owner | molamham (API), haitaabe (pages) |
| Catalog | Search, filters, sorting and pages | haitaabe (pages), molamham (API) |
| Car page | Photo, details, price estimate, reviews and booking | haitaabe (page), molamham (API) |
| Bookings | Date check, price calculation, history and cancellation | molamham (API), haitaabe (page), het-taja (connection) |
| Agency dashboard | Create an agency, manage its cars and see its reservations | molamham (API), haitaabe (page), het-taja (connection) |
| Admin console | Users, roles, bookings, cars, reviews and activity | molamham (API), haitaabe (pages) |
| AI Chat | Answers about our cars and rules, with sources | het-taja (backend), haitaabe (page) |
| General assistant | A free chat with the model, without our data | het-taja (backend), haitaabe (page) |
| Voice input | The user speaks, and the browser writes the text | het-taja (plan), haitaabe (code) |
| Recommendations | Cars chosen from the user's questions | het-taja (backend), haitaabe (page) |
| Car reviews | The AI finds the sentiment and hides unacceptable reviews | het-taja (backend), haitaabe (page) |
| Demo data | 6 agencies and 117 cars with photos | het-taja |
| Light and dark mode | The choice is saved in the browser | haitaabe |
| Installable app | Can be installed, and opens offline | haitaabe |
| Privacy Policy and Terms | Linked at the bottom of the pages | haitaabe |
| HTTPS and one-command start | `make` prepares and starts everything | ymazoz |
| Status page and backups | State of the services, daily backup and restore | ymazoz |
| Monitoring | Metrics, a Grafana dashboard and alert rules | ymazoz |

## Modules

A Major module gives 2 points and a Minor module gives 1 point.

| # | Module | Category | Type | Points | Made by |
| --- | --- | --- | --- | --- | --- |
| 1 | Framework for the frontend and the backend | Web | Major | 2 | haitaabe, molamham |
| 2 | ORM for the database | Web | Minor | 1 | molamham, het-taja |
| 3 | Progressive Web App | Web | Minor | 1 | haitaabe |
| 4 | Custom design system | Web | Minor | 1 | haitaabe |
| 5 | Advanced search | Web | Minor | 1 | haitaabe |
| 6 | Advanced permissions system | User Management | Major | 2 | molamham, haitaabe |
| 7 | Complete RAG system | Artificial Intelligence | Major | 2 | het-taja, haitaabe |
| 8 | Complete LLM system interface | Artificial Intelligence | Major | 2 | het-taja, haitaabe |
| 9 | Recommendation system using machine learning | Artificial Intelligence | Major | 2 | het-taja, haitaabe |
| 10 | Content moderation AI | Artificial Intelligence | Minor | 1 | het-taja, haitaabe |
| 11 | Voice/speech integration | Artificial Intelligence | Minor | 1 | haitaabe, het-taja |
| 12 | Sentiment analysis | Artificial Intelligence | Minor | 1 | het-taja, haitaabe |
| 13 | Monitoring with Prometheus and Grafana | DevOps | Major | 2 | ymazoz |
| 14 | Health check, status page and backups | DevOps | Minor | 1 | ymazoz |
| | **Total** | | **6 Major, 8 Minor** | **20** | |

The project needs 14 points, and at most 5 more count as a bonus.

### 1. Frontend and backend frameworks (Major, 2 points)

**Why:** the website and the API are separate, so the team could work on both at the same time.

**How it works:** React shows the pages and calls the API. FastAPI checks the data and the permissions, then uses the database. All the API routes start with `/api/v1`.

### 2. ORM (Minor, 1 point)

**Why:** queries in Python are easier to read, and the values are sent separately from the SQL. This protects us from SQL injection.

**How it works:** each table is a SQLAlchemy class in [backend/app/models](backend/app/models). At startup, the API creates the missing tables and checks that the existing ones are up to date.

### 3. Progressive Web App (Minor, 1 point)

**Why:** a customer can keep Auto Cars on a phone like a normal app.

**How it works:** a manifest makes the app installable. A [service worker](auto_cars/public/sw.js) saves the page and its files, so the app opens offline. Live data, such as the car list, still needs a connection.

### 4. Custom design system (Minor, 1 point)

**Why:** the same components on every page make the website consistent and faster to build.

**How it works:**

- **10 reusable components** in [components/ui](auto_cars/src/components/ui): Badge, Button, CarCard, CarImage, Card, Input, Modal, Pagination, Select and Skeleton.
- **Colors:** deep navy `#0b1120` for the dark background, slate for surfaces and borders, orange `#f97316` and `#ea580c` for the main actions, and green, amber and red for states.
- **Typography:** Inter, with the system fonts as a fallback.
- **Icons:** outline icons from `lucide-react`.

### 5. Advanced search (Minor, 1 point)

**Why:** with more than 100 cars, a simple list is not enough.

**How it works:** the catalog combines a text search with fuel and gearbox filters, sorting and pages of 6 cars. A change in the search or the filters returns to the first page.

### 6. Advanced permissions system (Major, 2 points)

**Why:** customers, agencies and administrators need different pages and different rights.

**How it works:**

- An administrator can view, create, edit and delete users, and change their role in `/admin/users`.
- Each role has its own pages: `/dashboard`, `/agency` and `/admin`.
- The API reads the role from the database for every request. A hidden button is never the only protection.
- An agency owner can only change their own cars.
- The last administrator cannot be deleted or lose this role.

### 7. RAG system (Major, 2 points)

**Why:** a language model does not know our cars, prices or rules. RAG gives it our data before it answers.

**How it works:**

1. **Prepare:** `ingest.py` turns each car and each section of our help articles into a text and a vector, and saves them in `ai_documents`. With the demo data, this gives 117 cars and 63 article sections.
2. **Filter:** we look for a fuel, a gearbox or a city in the question and turn them into SQL conditions. "Not electric" becomes a condition that removes electric cars.
3. **Search:** the question becomes a vector, and pgvector finds the closest documents. Cars and articles are searched separately, so one cannot push out the other.
4. **Answer:** the model receives only these documents and the question. The user also receives the list of sources.

If nothing matches, the server answers directly without calling the model.

### 8. LLM system interface (Major, 2 points)

**Why:** customers can ask questions in their own words instead of searching through pages.

**How it works:**

- The user's message goes to the model, and the answer is streamed to the page while it is written.
- **Rate limiting:** each user can send 10 AI requests per minute and use 60,000 tokens per day. The counters are in PostgreSQL. Above the limit, the server answers `429` and says when to try again.
- **Error handling:** if Ollama is stopped or too slow, the user gets a clear message instead of a crash.

### 9. Recommendation system (Major, 2 points)

**Why:** a customer who asked about family cars should not have to search the whole catalog again.

**How it works:** we use **content-based filtering**, which compares the cars themselves.

1. **Behavior:** for each question in the AI Chat, we save the 3 best cars it found. We do not save the message.
2. **Taste:** we calculate the average vector of the saved cars. A car counts more if it matched the question well.
3. **Recommendation:** `GET /api/v1/recommendations` returns the 6 available cars closest to this average.
4. **Improvement over time:** each new question adds to the user's profile, and halves the weight of the older ones. The profile uses the last 30 saved cars.

The vectors come from a trained model (`all-minilm`). We do not train a model ourselves: the user's profile changes, not the model. A new user sees our best rated cars.

### 10. Content moderation (Minor, 1 point)

**Why:** insults, spam and private information must not appear on the website.

**How it works:** the AI looks for insults, hate, threats, sexual content, spam and private data. An unacceptable review is saved as `hidden`, and its author sees the reason and can correct it. A review hidden by an administrator stays hidden. A negative but polite review is always allowed by our rules. If the AI is not available, the review is refused, so nothing is published without a check.

### 11. Voice integration (Minor, 1 point)

**Why:** speaking is easier than typing on a phone, and it helps people who have difficulty typing.

**How it works:** the microphone button uses the browser's Web Speech API. The text appears in the message box, so the user can correct it before sending. There is a clear message if the browser does not support it, or if the microphone is missing or blocked.

### 12. Sentiment analysis (Minor, 1 point)

**Why:** customers and agencies can quickly see if people are happy with a car.

**How it works:** when a user sends a review, the model classifies it as `positive`, `neutral` or `negative`. The answer must follow a JSON schema, and we validate it with Pydantic. The car page shows the number of each and the percentage of positive reviews.

### 13. Monitoring with Prometheus and Grafana (Major, 2 points)

**Why:** we can see a problem before the users tell us.

**How it works:**

- **Metrics:** Prometheus collects metrics from FastAPI, PostgreSQL, Nginx, the host and the containers. It also checks the public pages.
- **Dashboard:** `Auto Cars Overview` shows requests, errors, response time, database connections, processor and memory. Grafana loads it automatically.
- **Alert rules:** a service is down, too many errors, slow answers, low disk space or a container that restarted. They are in [prometheus/rules](prometheus/rules).
- **Security:** Grafana needs an account and is only available through HTTPS. Prometheus is not public.

### 14. Health check, status page and backups (Minor, 1 point)

**Why:** a broken server must not mean lost bookings.

**How it works:** `/health` checks the API and the database, and `/status` shows the state of the services. A backup is made every day and kept for seven days. The [restore steps](#restore-a-backup) bring the data back.

## Individual Contributions

<!-- Each member: check your own part, correct it and add your challenges. -->

### het-taja (AI)

- The Ollama client: streaming, embeddings, JSON answers and errors.
- The AI routes, the SSE format, and the limits per minute and per day.
- The RAG: pgvector, the documents, the help articles, the filters and the search.
- The recommendations.
- The reviews backend, with sentiment analysis and moderation.
- The extra vehicle fields, and the demo data.
- Bringing the backend, frontend and DevOps branches together in `main`.

| Challenge | Cause | Solution |
| --- | --- | --- |
| With 20 chats at the same time, the whole website stopped answering | Each answer kept a database connection open until the end | We release the connection before streaming. In the same test, the car list then answered in 0.05 seconds or less |
| The AI invented cars | "I do not want an electric car" searched only electric cars, found none, and the model filled the gap | "Not" is now an SQL filter, and the prompt says clearly when no car matches |
| A user who refused electric cars was recommended electric cars, in our first tests | We used the vector of the question, and vectors do not understand "not" | We use the vectors of the cars that were found instead |

### molamham (backend)

- Accounts, login tokens and protected passwords.
- The roles and the permissions of each route.
- The car catalog, the agencies and the management of their cars.
- The bookings, with exact prices and the price history.
- The admin routes to manage users and roles.
- The database upgrades and most of the backend tests.

| Challenge | Solution |
| --- | --- |
| Two customers could book the same car at the same moment | The API locks the car until the booking is saved, so the second customer gets a clear error |
| The website and the database used different names for the same role (`agency_owner` and `agency`) | The API accepts both names, saves only one, and always sends the same name to the website |

### haitaabe (frontend)

- The pages of the website, for phones and computers, in light and dark mode.
- The sign-in pages and the dashboards for customers, agencies and administrators.
- The AI chat, assistant and recommendation pages.
- The design system, the pagination and the PWA.
- The voice input.

| Challenge | Solution |
| --- | --- |
| The microphone can be missing or blocked by the user | The page shows a clear message, and the user can still type |
| The `node_modules` folder was committed by mistake, which added more than 10,000 files to Git | The folder was removed from Git and added to `.gitignore` |

### ymazoz (DevOps)

- The Docker Compose project, started with one command.
- HTTPS with Nginx and mkcert.
- The status page, the daily backups and the restore command.
- Prometheus, the exporters, the alert rules and the Grafana dashboard.

| Challenge | Solution |
| --- | --- |
| The demo data must load only when the API is ready and the AI models are downloaded | A health check on the API, and a separate `init` service that waits for both before it loads the data |

## Known Limitations

- The AI model is small, so it can make mistakes. The car pages are the reference for prices and details.
- The AI Chat does not remember earlier messages, and is not reliable for counting cars or comparing prices.
- The AI search works best in English. Many questions at the same time have to wait.
- Voice input does not work in every browser.
- The rating of a demo car is example data. New reviews do not change it.
- An account with bookings, reviews or AI requests cannot be deleted.
- A demo car deleted in the app comes back the next time `make` or `make seed` runs.
- Alerts are visible in Prometheus and Grafana. They are not sent by email.

## Resources

- [FastAPI](https://fastapi.tiangolo.com/) and [SQLAlchemy](https://docs.sqlalchemy.org/) documentation
- [React](https://react.dev/), [Vite](https://vite.dev/) and [Tailwind CSS](https://tailwindcss.com/docs) documentation
- [PostgreSQL documentation](https://www.postgresql.org/docs/) and [pgvector](https://github.com/pgvector/pgvector)
- [Docker Compose](https://docs.docker.com/compose/), [Nginx](https://nginx.org/en/docs/), [Prometheus](https://prometheus.io/docs/) and [Grafana](https://grafana.com/docs/) documentation
- [Ollama API documentation](https://github.com/ollama/ollama/blob/main/docs/api.md)
- [all-MiniLM-L6-v2, the embedding model](https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2)
- [Retrieval-Augmented Generation, the original paper](https://arxiv.org/abs/2005.11401)
- MDN: [Server-sent events](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events), [Web Speech API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API) and [Progressive web apps](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps)

### How AI was used

AI tools were used throughout the project to support learning, research, documentation, debugging and testing.

- **het-taja:** Research and understanding of RAG, assistance with demo content, documentation and testing.
- **molamham:** Technical research and testing assistance.
- **haitaabe:** Technical research and testing assistance.
- **ymazoz:** Technical research, testing and assistance with Docker and HTTPS configuration.

All AI-assisted contributions were reviewed, understood and validated by the responsible team members.

### Photo credits

The car photos come from Wikimedia Commons. The authors and licenses are listed in [credits.html](auto_cars/public/car-photos/credits.html), which is also linked at the bottom of the website.
