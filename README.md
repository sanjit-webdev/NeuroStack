# Multi LLm Backend

Node.js/Express backend that powers an AI chat experience with:

- JWT-based authentication + refresh tokens
- Conversations + messages persisted in Postgres via Prisma
- Multi-provider LLM routing (OpenAI / Gemini / Claude)
- Safety + routing pre-processing
- Background processing using BullMQ + Redis (analytics, summaries, snapshots, user memory)

---

## Tech stack

- **Runtime**: Node.js (ESM modules)
- **Web**: Express
- **DB**: Postgres
- **ORM**: Prisma (custom generated client output in `prisma/generated/client`)
- **Queues / Workers**: BullMQ + ioredis
- **Auth**: JSON Web Tokens (JWT) + refresh token table
- **Validation**: Joi
- **Logging**: Winston + daily rotate
- **Containerization**: Docker + docker-compose

---

## Project structure

```text
.
├─ src/
│  ├─ server.js                  # Boot + clustering (prod)
│  ├─ app.js                     # Express app, middleware, routes, static UI
│  ├─ config/
│  │  ├─ logger.js               # Winston (console + daily rotate)
│  │  └─ database.js             # Sequelize config (currently not used by main modules)
│  ├─ middlewares/               # auth, rate limit, validation, error handling
│  └─ modules/
│     ├─ users/                  # auth/register/login/refresh/logout
│     ├─ admin/                  # export endpoints
│     └─ multi-llm-core/         # chat pipeline + providers + workers + rag
├─ prisma/
│  ├─ schema.prisma              # DB schema
│  ├─ client.js                  # Prisma client (PG adapter) + query extension
│  └─ migrations/                # Prisma migrations
├─ public/index.html             # Simple browser chat UI
├─ docker-compose.yml            # app + worker + postgres + redis + prisma studio
└─ Dockerfile
```

---

## How the server starts

- Entry point: `src/server.js`
- Loads `.env` via `dotenv/config`
- In **production**, uses Node **cluster** to fork a worker per CPU core.
- In other environments, starts a single Express server.

Express app configuration is in `src/app.js`:

- Serves `public/` as static files
- Global JSON body parsing
- Request logging middleware
- Global rate limiter for `/api/`
- API prefix: `/api/${API_VERSION}` where `API_VERSION` defaults to `v1`

---

## Environment variables

Create a `.env` file (see `.env.example`). Key variables:

| Variable | Purpose |
|---|---|
| `PORT` | HTTP port (default `3000`) |
| `NODE_ENV` | `development` / `production` |
| `API_VERSION` | API version prefix, default `v1` |
| `DATABASE_URL` | Postgres connection string |
| `JWT_SECRET` | JWT access token secret |
| `REFRESH_SECRET` | JWT refresh token secret |
| `ADMIN_EXPORT_TOKEN` | Special bearer token that can bypass JWT for `/admin` routes |
| `REDIS_HOST`, `REDIS_PORT` | Redis connection details for BullMQ |
| `REDIS_URL` | Optional URL form (used in docker-compose) |
| `OPENAI_API_KEY` | OpenAI provider key |
| `GEMINI_API_KEY` | Gemini provider key |
| `ANTHROPIC_API_KEY` | Anthropic provider key |

> Security note: never commit real API keys. This repo is configured to ignore `.env`.

---

## Running locally (recommended: Docker)

### 1) Start Postgres + Redis + app + worker

```bash
docker compose up --build
```

This compose file starts:

- `db` (Postgres 15)
- `redis`
- `app` (Express API)
- `worker` (BullMQ background workers)
- `prisma-studio` on port `5555`

### 2) Apply migrations

The Dockerfile CMD runs `npx prisma migrate deploy` before starting the server.

If you run outside Docker, run:

```bash
npx prisma generate
npx prisma migrate deploy
```

---

## Running locally (without Docker)

Prereqs: Node 20+, Postgres, Redis.

```bash
npm install
npx prisma generate
npx prisma migrate deploy

# API server
npm run dev

# in another terminal: workers
npm run workers
```

Scripts (from `package.json`):

- `npm run start` → `node src/server.js`
- `npm run dev` → `nodemon src/server.js`
- `npm run workers` → starts BullMQ workers

---

## Database layer (Prisma)

Schema: `prisma/schema.prisma`

Key entities:

- **User**: email/passwordHash, referral code, optional sponsor relation
- **RefreshToken**: one-to-many user refresh tokens
- **Conversation**: belongs to user, contains messages
- **Message**: role-based (USER/ASSISTANT/SYSTEM/TOOL) with AI metadata
- **MessageSummary**: cached per-message summaries (for context building)
- **UsageLog**: token usage + cost + success/failure attribution
- **UserMemory**: long-term extracted facts/preferences per user
- **ConversationContextSnapshot**: rolling conversation context snapshots every N messages

Prisma client is configured in `prisma/client.js`:

- Uses `@prisma/adapter-pg` + `pg.Pool`
- Extends Prisma to prevent updating `User.refCode` after creation

---

## API

Base prefix: `/api/${API_VERSION}` (defaults to `/api/v1`).

### Health

`GET /health`

Returns `status`, `api_version`, `prefix`, and `uptime`.

### Auth / Users (`/users`)

All routes are rate limited.

- `POST /api/v1/users/register`
  - Body: `{ email, password, sponsor_code? }`
- `POST /api/v1/users/login`
  - Body: `{ email, password }`
  - Returns: user info + `accessToken` + `refreshToken`
- `POST /api/v1/users/refresh`
  - Body: `{ refreshToken }`
  - Returns: `{ accessToken }`
- `POST /api/v1/users/logout`
  - Body: `{ refreshToken }` (revokes refresh token)

### Multi-LLM Core (`/multi-llm`)

Requires `Authorization: Bearer <accessToken>`.

- `POST /api/v1/multi-llm/chat`
  - Body: `{ message: string, conversationId?: string }`
  - Returns: `{ assistant, answer, conversationId }`

- `POST /api/v1/multi-llm/chat/list`
  - Body: `{ conversationId: string }`
  - Returns: messages for that conversation (scoped to authenticated user)

### Admin (`/admin`)

- `GET /api/v1/admin/export/genealogy.csv`

Security behavior in `src/middlewares/auth.middleware.js`:

- Accepts a normal JWT access token, **or**
- If the request baseUrl includes `/admin` and the bearer token equals `ADMIN_EXPORT_TOKEN`, the middleware bypasses JWT verification.

---

## Multi-LLM Core module (high level)

Main flow: `src/modules/multi-llm-core/multi.llm.core.service.js`

1. Create (or reuse) a **Conversation**
2. Persist the **USER** message
3. Create a placeholder **ASSISTANT** message (initially `success: false`)
4. **Preprocess** for safety + routing (`pipeline/preprocess.pipeline.js`)
5. Build prompt including:
   - Conversation snapshots (`ConversationContextSnapshot`)
   - Recent assistant message summaries (`MessageSummary`)
   - Long-term user memory (`UserMemory`)
6. Call provider through the gateway with fallback (`providers/provider.gateway.js`)
7. Update assistant message with content + provider + model + latency
8. Log token usage and cost (UsageLog)
9. Enqueue background jobs:
   - last message summary
   - conversation snapshot
   - user memory extraction

Providers:

- OpenAI: `providers/openai.provider.js`
- Gemini: `providers/gemini.provider.js`
- Claude: `providers/claude.provider.js`

Gateway fallback order:

- Uses requested provider first; if it fails, tries other providers.

---

## Background jobs (BullMQ workers)

Run all workers with:

```bash
npm run workers
```

Workers are imported in `src/modules/multi-llm-core/infra/workers/index.js`:

- **Analytics worker**: persists `UsageLog`
- **Last conversation summary worker**: summarizes last user/assistant exchange and upserts `MessageSummary`
- **Conversation snapshot worker**: every 10 messages, creates `ConversationContextSnapshot`
- **User memory worker**: extracts stable user facts/preferences and upserts `UserMemory`
- **Extract-text worker**: extracts `Document.extractedText` in background after uploads

Redis connection: `src/modules/multi-llm-core/infra/redis.client.js`

---

## Logging

Winston config: `src/config/logger.js`

- Console logs
- Daily rotate logs into `logs/YYYY-MM-DD/app-YYYY-MM-DD.log`
- Errors into `logs/YYYY-MM-DD/error-YYYY-MM-DD.log`

Request logging middleware: `src/middlewares/requestLogger.js`

---

## Deployment

### Docker

- `Dockerfile` builds the app, installs deps, generates Prisma client.
- Container CMD runs `prisma migrate deploy` then starts `nodemon src/server.js`.

### GitHub Actions

Workflow: `.github/workflows/ci-cd.yml`

- On push to `main`, deploys via SSH to a DigitalOcean host
- Runs `docker compose up --build -d` on the server

---

## Notes / Known caveats

- There is a Sequelize config file (`src/config/database.js`) but the main code paths use Prisma.
- `rag/embeddings.js` and `rag/retriever.js` are being developed.
