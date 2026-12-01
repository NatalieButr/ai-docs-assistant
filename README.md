# AI Docs Assistant

A local AI assistant for backend developers that writes and finds API documentation.

Describe an endpoint in plain language ("describe the endpoint that returns the current user's tasks") and the service drafts a document in a strict corporate format, checks it with a second model, saves it to a local knowledge base and makes it searchable by meaning. Everything runs locally: no cloud APIs and no GPU required.

![Document editor with live Markdown preview](assets/ui-editor.png)

## Features

- **Generation in a strict format.** A CrewAI generator agent writes Markdown docs with a fixed structure (method and path, description, parameters, JSON response).
- **Multi-agent validation.** A deterministic format check (heading, required sections, valid JSON) runs first, then a separate validator model compares the document with the original request. Rejected drafts are never saved.
- **Local knowledge base.** Approved docs are saved as `.md` files in `docs/` and indexed right away.
- **Semantic search with reranking.** Qdrant vector search with Ollama embeddings retrieves candidates, then a FlashRank cross-encoder reorders them so the most relevant document wins.
- **Duplicate protection.** `/generate` refuses to create a document if a very similar one already exists.
- **Web UI.** A React app for search, generation, browsing the knowledge base and editing docs in a Markdown editor with live preview.
- **Document editing.** Saving an edited doc runs the same format check as generation and re-indexes it, so search sees the new version right away.
- **Request history.** Every `/search` and `/generate` request is stored in SQLite with its result and similarity score, and is shown in the UI.
- **Health report.** `/health` checks Qdrant, Ollama, the docs folder and a canary search query.
- **Production basics.** Docker Compose setup, pytest suite with mocked dependencies, separate app and error logs.

## Architecture

```mermaid
flowchart LR
    U[Client / React UI] -->|POST /search| S[search_with_score]
    U -->|POST /generate| G[generate_docs]
    S --> Q[(Qdrant)]
    Q -->|top-k candidates| R[FlashRank reranker]
    R --> U
    G -->|similar doc exists?| S
    G --> A1[Generator agent]
    A1 --> F[Format check]
    F --> A2[Validator agent]
    A2 -->|valid| D[docs/*.md]
    D -->|index| Q
    U -->|PUT /documents/name| E[Format check]
    E --> D
    S & G -.->|log request| H[(SQLite history)]
    A1 & A2 -.-> O[Ollama]
    Q -.->|embeddings| O
```

| Layer | Technology |
|---|---|
| Web UI | React, Vite, react-markdown; Vitest, Testing Library, ESLint, Prettier |
| API | FastAPI, Uvicorn, Pydantic |
| Agents | CrewAI (generator + validator) |
| LLM and embeddings | Ollama (local models) |
| Vector database | Qdrant, via LangChain |
| Reranking | FlashRank (`ms-marco-MultiBERT-L-12`, ONNX, CPU) |
| Request history | SQLite |
| Packaging | Docker, Docker Compose |
| Tests | pytest, FastAPI TestClient |

### Project structure

```
ai-docs-assistant/
├── app/
│   ├── main.py        # FastAPI app, lifespan, endpoints
│   ├── agents.py      # CrewAI generator and validator, format check
│   ├── rag.py         # Qdrant indexing, semantic search, reranking
│   ├── storage.py     # Saves, lists, reads and updates docs in docs/
│   ├── history.py     # SQLite request history
│   ├── health.py      # Dependency and canary checks
│   ├── schemas.py     # Request and response models
│   ├── settings.py    # Settings from .env
│   └── logger.py      # Console, app.log and errors.log
├── frontend/          # React UI (Vite). Built into frontend/dist and served by FastAPI
│   └── src/
│       ├── api/        # fetch client with AbortSignal support and ApiError
│       ├── data/       # promise cache for use(), cached resources, refresh() via DataProvider, form action helper
│       ├── hooks/      # small UI hooks (elapsed time, unsaved-changes warning)
│       ├── components/ # Tabs, QueryForm, SubmitButton, Markdown, ErrorBoundary, Alert, HealthBadge
│       └── features/   # search, generate, documents (list + editor), history
├── docs/              # Knowledge base: source for search and storage for new docs
├── data/              # history.db (created on startup, not committed)
├── logs/
├── tests/
├── Dockerfile
├── docker-compose.yml
├── requirements.txt
└── .env.example
```

## Documentation format

Every document in `docs/` follows the same structure, and the format check enforces it:

````markdown
### GET /api/v1/tasks
**Description**: Returns the list of tasks for the current user.
**Parameters**: `status` (optional, string: "pending", "completed")
**Response**:
```json
[{"id": 42, "title": "string", "status": "pending"}]
```
````

## Getting started

### Prerequisites

- [Ollama](https://ollama.com) running on your machine, with three models available:
  - an embedding model (for example `qwen3-embedding:0.6b`),
  - a generation model (the fine-tuned model, registered with `ollama create`),
  - a validator model (for example `qwen3.5:4b`).
- Docker with Docker Compose, or Python 3.12+ for running without Docker.

### Configuration

```bash
cp .env.example .env
```

Then fill in the values in `.env`:

| Variable | Description |
|---|---|
| `QDRANT_HOST`, `QDRANT_PORT` | Qdrant address (`localhost`, `6333`) |
| `QDRANT_COLLECTION_NAME` | Collection that stores the docs |
| `EMBEDDING_MODEL_NAME` | Ollama embedding model |
| `VECTOR_SIZE` | Output dimension of the embedding model. Must match it exactly |
| `OLLAMA_HOST`, `OLLAMA_PORT` | Ollama address (`localhost`, `11434`) |
| `OLLAMA_MODEL` | Generation model, with the `ollama/` prefix CrewAI expects |
| `OLLAMA_VALIDATOR_MODEL` | Validator model, with the `ollama/` prefix |
| `API_KEY` | Key passed to the LLM client |
| `RERANK_ENABLED` | Turn reranking on or off (default `true`) |
| `RERANK_MODEL_NAME` | FlashRank model (default `ms-marco-MultiBERT-L-12`, multilingual) |
| `RERANK_CANDIDATES` | How many vector search candidates to rerank (default `5`) |
| `HISTORY_DB_PATH` | SQLite file for the request history (default `data/history.db`) |

### Run with Docker Compose

```bash
docker compose up --build
```

This builds the React UI, starts the API and Qdrant, and serves the UI at http://127.0.0.1:8000. Ollama keeps running on the host and the container reaches it through `host.docker.internal`. `docs/`, `logs/`, `data/` (request history) and the reranker model cache (`.cache/`) are mounted from the project folder, so generated docs and logs stay on your machine.

On startup the service indexes every `.md` file in `docs/` (re-indexing updates existing entries without duplicates) and loads the reranker. The FlashRank model is downloaded once on first start, so that first start needs internet access.

### Run the app locally (without containerizing it)

The API runs directly on your machine with Python. Qdrant still has to run somewhere. Pick one option:

- **Qdrant in Docker** (simplest): `docker run -p 6333:6333 qdrant/qdrant`
- **No Docker at all**: download the Qdrant binary for your platform from the [Qdrant releases page](https://github.com/qdrant/qdrant/releases), unpack it and run `./qdrant`. It listens on port `6333` by default.

Then start the API:

```bash
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

In this mode `.env` should point to local services: `QDRANT_HOST=localhost` and `OLLAMA_HOST=localhost`.

The interactive API docs are at http://127.0.0.1:8000/docs.

### Web UI

The UI needs Node.js 22.12 or newer (Vite 8 requirement, see `frontend/.nvmrc`; with nvm run `nvm install && nvm use` in `frontend/`). Build it once and FastAPI serves it at http://127.0.0.1:8000:

```bash
cd frontend
npm install
npm run build
```

If `npm run build` fails with `Cannot find native binding` (for example `Cannot find module '@rolldown/binding-darwin-arm64'`), npm skipped Vite's platform-specific optional dependency, usually because Node is older than 22.12. Upgrade Node, remove `node_modules` and run `npm install` again.

Restart the API after the first build so it picks up `frontend/dist`. To work on the UI with hot reload, keep the API running and start the Vite dev server instead. It opens on http://127.0.0.1:5173 and forwards API calls to port 8000:

```bash
cd frontend
npm run dev
```

The UI has four tabs:

- **Search**: semantic search, with the source file and similarity score of the match.
- **Generate**: generation and validation of a new doc. A rejected draft shows why it was not saved.
- **Documents**: the knowledge base, with a Markdown editor and live preview. Save with the button or Cmd/Ctrl+S. Unsaved edits survive tab switches, and the app asks before discarding them.
- **History**: past search and generate requests, filterable by type. Click a row to see its result.

Data loading uses React 19 primitives instead of `useEffect` + `useState`: reads go through a small promise cache and `use()` under `<Suspense>` and an error boundary with retry; filter changes and document switches are transitions, so the current content stays on screen while the next loads; search, generate and save are form actions (`useActionState`, `useFormStatus`), and saving shows the document as saved right away with `useOptimistic`, rolling back if the server rejects it. Mutations refresh only the cache entries they change (a search refreshes the history, a save refreshes the document list).

The UI follows the [Vercel React best practices](https://github.com/vercel-labs/agent-skills/tree/main/skills/react-best-practices) that apply to a client-only Vite app: tabs live in React `<Activity>` boundaries (state survives tab switches, lists refresh on each visit), the non-landing tabs and `react-markdown` load as separate chunks, the editor preview renders a deferred value so typing stays responsive, history rows are memoized and use `content-visibility`, and stale requests are aborted.

![Request history](assets/ui-history.png)

## API

### `POST /search`

Finds the most relevant existing document.

```bash
curl -X POST http://127.0.0.1:8000/search \
  -H 'Content-Type: application/json' \
  -d '{"query": "endpoint that returns the user profile"}'
```

```json
{
  "found": true,
  "content": "### GET /api/v1/profile\n**Description**: Returns the profile of the authenticated user.\n...",
  "message": null
}
```

`source` and `score` (cosine similarity) describe the match. If nothing is similar enough, `found` is `false` and `message` suggests using `/generate`. Returns `503` if search is unavailable. Queries are trimmed and must be 1 to 4000 characters long, otherwise the API returns `422`.

### `POST /generate`

Generates, validates, saves and indexes a new document.

```bash
curl -X POST http://127.0.0.1:8000/generate \
  -H 'Content-Type: application/json' \
  -d '{"query": "DELETE /api/v1/users/{id} deletes a user by id. Path parameter id is an integer. Response is a JSON object with a message field (string)."}'
```

```json
{
  "success": true,
  "message": "Document created and saved successfully.",
  "content": "### DELETE /api/v1/users/{id}\n**Description**: Deletes a user by ID.\n...",
  "file_path": "docs/delete_user.md"
}
```

`success` is `false` when a similar document already exists, when the validator rejects the draft, or when the file was saved but could not be indexed (then `file_path` is set). Returns `503` if generation fails, for example when an Ollama model is missing.

### `GET /history`

Returns the latest `/search` and `/generate` requests, newest first. Optional query parameters: `limit` (1 to 500, default `50`) and `type` (`search` or `generate`).

```json
[
  {
    "id": 12,
    "query": "endpoint that returns the user profile",
    "type": "search",
    "result": "### GET /api/v1/profile\n...",
    "score": 0.812,
    "created_at": "2026-12-01T19:50:13+00:00"
  }
]
```

`result` is the found or generated document, the reason a generation was refused, or `null` when search found nothing. `score` is the similarity of the matched document (for `/generate`, of the similar document that blocked it).

### `GET /documents`

Lists the documents in `docs/` with their name, title (the heading) and size in bytes.

### `GET /documents/{name}`

Returns the Markdown source of one document. `name` is the file name with or without `.md`, for example `get_tasks`. Returns `404` if it does not exist and `400` for names with unexpected characters.

### `PUT /documents/{name}`

Overwrites an existing document and re-indexes it.

```bash
curl -X PUT http://127.0.0.1:8000/documents/get_tasks \
  -H 'Content-Type: application/json' \
  -d '{"content": "### GET /api/v1/tasks\n**Description**: ...\n**Parameters**: ...\n**Response**:\n```json\n[]\n```"}'
```

The content must pass the same format check as generated docs, otherwise the API returns `422` and the file is not changed. Returns `503` if the file was saved but re-indexing failed. The endpoints live under `/documents` because `/docs` is FastAPI's interactive API documentation.

### `GET /health`

```json
{
  "status": "healthy",
  "checks": {"qdrant": true, "ollama": true, "docs": true, "rag_canary": true}
}
```

Returns `200` when every check passes and `503` with the same report otherwise.

## Tests

```bash
source .venv/bin/activate
pytest -v
```

The suite covers the endpoints (search, generation, validation failure, indexing failure, health, history, reading and editing docs with format validation) and the search path with reranking and its fallbacks. Qdrant, Ollama and the reranker are mocked, so no services need to be running. A `.env` file is still required because settings load on import.

The frontend has its own checks (run inside `frontend/`):

```bash
npm test             # Vitest + Testing Library: API client, cache, tabs, search, editor, history, unsaved-changes flow
npm run lint         # ESLint with the React Hooks rules
npm run format:check # Prettier
```

The UI tests mock `fetch`, so they need neither the API nor Ollama.

## Logs

- `logs/app.log`: all events, including which document was found and its vector and rerank scores.
- `logs/errors.log`: errors with full tracebacks.

## Known limitations

- This is a course portfolio project, not a hardened production service.
- The generation model must exist in Ollama under the name in `OLLAMA_MODEL`, otherwise `/generate` returns `503`.
- Similarity thresholds (0.62 for search, 0.75 for duplicate detection) are tuned for the sample docs and the chosen embedding model. Other models may need different values.
- File names for new docs come from simple keyword matching (for example `get_task`, `delete_user`), so unusual phrasing falls back to `api_...`.
- There is no authentication on the API or the UI, and anyone who can reach it can edit docs. Keep it bound to `127.0.0.1`, as the Compose file does.
- The Qdrant client, embeddings and LLM clients are created at module import time. A cleaner design would create them in the FastAPI `lifespan`, keep them in `app.state` and close them there, which also makes the service safe for multiple workers and reloads.

## Ideas for next steps

- Integration with Confluence or Git to publish approved docs.
- A configurable documentation format per team.
- Evaluation of search and generation quality on a team's own data.
