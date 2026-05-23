# GLP-1 Eligibility Screener

A full-stack, 15-screen conditional eligibility form for GLP-1 weight-loss medication screening. Built as a monorepo with a Next.js frontend, NestJS backend, and a shared eligibility engine.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 15 (App Router), React 19, TypeScript 5 |
| Styling | Tailwind CSS 4 |
| State | Zustand 5 (with persistence) |
| Animations | Framer Motion |
| Backend | NestJS 11, TypeScript 5 |
| ORM | Prisma 6 |
| Database | PostgreSQL 15 |
| Validation | class-validator + Zod |
| Unit tests | Vitest |
| E2E tests | Playwright |
| Monorepo | npm workspaces |

---

## Project Structure

```
glp1-eligibility/
├── apps/
│   ├── api/                  # NestJS backend
│   │   ├── prisma/           # Database schema
│   │   └── src/
│   │       ├── main.ts
│   │       ├── app.module.ts
│   │       ├── prisma/       # PrismaService + PrismaModule
│   │       └── session/      # Controller → Service → Repository
│   │           └── dto/
│   └── web/                  # Next.js frontend
│       ├── app/              # App Router pages + layout
│       ├── components/       # FormRenderer, ScreenRenderer, ProgressBar
│       ├── store/            # Zustand form store
│       └── lib/              # API client
└── packages/
    └── shared-types/         # Shared between API and web
        └── src/
            ├── form/
            │   ├── types.ts  # Zod schemas + inferred TypeScript types
            │   ├── schema.ts # The 15-screen form definition
            │   └── utils.ts  # Branching logic + BMI + evaluation
            └── eligibility/
                └── evaluator.ts  # Pure eligibility function
```

---

## Prerequisites

- **Node.js** ≥ 22
- **npm** ≥ 10
- **Docker** (for the local PostgreSQL container)

---

## Setup & Running Locally

### 1. Clone & install dependencies

```bash
git clone <repo-url>
cd glp1-eligibility
npm install
```

### 2. Start the database

```bash
docker compose up -d
```

This starts a PostgreSQL 15 container on port `5432`.

### 3. Configure environment variables

Copy the example env file for the API:

```bash
cp .env apps/api/.env
```

The root `.env` contains defaults that work with the Docker Compose database:

```env
DATABASE_URL="postgresql://admin:password@localhost:5432/glp1_eligibility"
DIRECT_URL="postgresql://admin:password@localhost:5432/glp1_eligibility"
NEXT_PUBLIC_API_URL="http://localhost:3001"
PORT=3001
```

> **Note:** If you use Supabase or another hosted Postgres, update `DATABASE_URL` and `DIRECT_URL` accordingly. The `DIRECT_URL` is used by Prisma for migrations (bypasses PgBouncer pooling).

### 4. Run database migrations

```bash
cd apps/api
npx prisma db push
```

This pushes the schema to the database and generates the Prisma client.

### 5. Start both services

```bash
# From the repo root — starts API (port 3001) and Web (port 3000) concurrently
npm run dev
```

Or run them individually:

```bash
# Terminal 1 — API
cd apps/api && npm run dev

# Terminal 2 — Web
cd apps/web && npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to see the app.

---

## Running Tests

### Unit tests

```bash
# All workspaces
npm run test

# Eligibility evaluator (shared-types)
cd packages/shared-types && npx vitest run

# API (controller + service)
cd apps/api && npx vitest run
```

### E2E tests (Playwright)

Requires both the API and web server to be running:

```bash
# Install Playwright browsers (first time only)
cd apps/web && npx playwright install

# Run all E2E specs
cd apps/web && npx playwright test

# Run with UI
cd apps/web && npx playwright test --ui
```

---

## API Reference

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/session/start` | Start a new form session. Returns `session` + first screen. |
| `POST` | `/api/session/:id/answer` | Submit an answer. Returns updated session + next screen. |
| `GET` | `/api/session/:id` | Fetch current session state + current screen. |

### Request / Response shapes

**POST `/api/session/start`**
```json
// Request (userId optional)
{ "userId": "user-abc" }

// Response
{
  "id": "uuid",
  "currentScreenId": "age",
  "answers": {},
  "status": "IN_PROGRESS",
  "terminalState": null,
  "screen": { "id": "age", "title": "What is your age?", ... }
}
```

**POST `/api/session/:id/answer`**
```json
// Request
{ "screenId": "age", "answer": 32 }

// Response — same shape as start, but with next screen
```

---

## Architecture Decisions

See [WRITEUP.md](./WRITEUP.md) for a detailed discussion of trade-offs, design decisions, and ambiguities resolved.

### Key points

- **Shared-types package** — the form schema, branching logic, BMI computation, and eligibility evaluator all live in `packages/shared-types`. Both the API and the web import from it. This guarantees the eligibility rules are identical on client and server, and makes the pure evaluator trivially testable.
- **Server-authoritative state** — all branching decisions are made on the API. The frontend never decides which screen comes next; it only renders what the server returns. This prevents users from manipulating the flow via client-side state.
- **Zustand with persistence** — session ID is persisted to `localStorage` via Zustand's `persist` middleware so users can resume mid-flow on refresh.
- **Auto-submit for computed screens** — screens of type `computed` (BMI calculation, final evaluation) are submitted automatically by the frontend after a short delay. The server performs the computation and returns the result screen, keeping all logic backend-side.

---

## Environment Variables Reference

| Variable | Description | Default |
|---|---|---|
| `DATABASE_URL` | Prisma connection URL (supports PgBouncer) | — |
| `DIRECT_URL` | Direct Prisma migration URL (bypasses pooler) | — |
| `NEXT_PUBLIC_API_URL` | API base URL for the web app | `http://localhost:3001` |
| `PORT` | Port the API listens on | `3001` |
| `POSTGRES_USER` | Docker Compose DB user | `admin` |
| `POSTGRES_PASSWORD` | Docker Compose DB password | `password` |
| `POSTGRES_DB` | Docker Compose DB name | `glp1_eligibility` |
