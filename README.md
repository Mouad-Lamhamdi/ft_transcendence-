# AI part

> Copy each section into the matching section of the team's README, then delete this line.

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

2. Copy `backend/.env.example` to `backend/.env` and set `SECRET_KEY`.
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

## Modules (AI): 9 points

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
