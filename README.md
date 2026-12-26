# Matchmaking Platform

A competitive matchmaking platform for team-based games. Players sign up, add friends,
form parties, queue for rated matches, chat, and run tournaments with brackets.

The backend is a **modular NestJS monolith**: each domain is its own Nest module with
clear boundaries, sharing one PostgreSQL database and one Redis instance.

---

## Features

- **Accounts:** email + password sign-up with email verification, password reset,
  Discord sign-in and account linking, avatar upload with cropping, email change,
  account deletion, active device list with remote sign-out.
- **Friends:** requests, presence (online / in a party / in a match / in a tournament),
  player profiles with match history and rating.
- **Parties:** 2v2–5v5 parties with invites, join requests and leader transfer.
- **Matchmaking:** solo or party queue per mode, rating-balanced teams, 30-second ready
  check, rated results (OpenSkill).
- **Chat:** direct and group conversations with replies, edits, deletes and read state.
- **Tournaments:** registration with team slots, organizer invites and moves, bracket
  generation by average rating, live matches and spectators.

---

## Tech stack

| Area | Choice |
| --- | --- |
| Frontend | Next.js (App Router), React, TypeScript, Tailwind CSS, TanStack Query, socket.io-client |
| Backend | NestJS, Passport (JWT, local, Discord), class-validator, Socket.IO with the Redis adapter |
| Data | PostgreSQL via Prisma (`@prisma/adapter-pg`), Redis (sessions, queue, locks, rate limits) |
| Storage | Any S3-compatible bucket for avatars (SeaweedFS locally) |
| Mail | SMTP (Mailpit locally) |
| Tooling | pnpm workspaces, Turborepo, ESLint, Prettier, Jest, GitHub Actions, Docker |

---

## Architecture

```
  Browser (Next.js) ──REST + WebSocket──▶  API (NestJS)
                                            ├─ auth · users · friends · parties
                                            ├─ queue (matchmaker tick) · matches · ratings
                                            ├─ chat · tournaments · realtime gateway
                                            │
                     ┌──────────────────────┼───────────────────────┐
                     ▼                      ▼                       ▼
                PostgreSQL               Redis                S3 bucket + SMTP
        users, friendships, parties,  refresh sessions,      avatars, emails
        matches, ratings, chat,       queue tickets, ready
        tournaments                   checks, locks, rate
                                      limits, socket.io pub/sub
```

- **Server-authoritative state.** Match, party and tournament state live on the server.
  The web app renders it from TanStack Query and refetches when a socket event says
  something changed.
- **Multi-instance safe.** Socket.IO uses the Redis adapter, the matchmaker tick runs
  under a Redis lock so only one instance forms matches at a time, ready checks and
  queue claims use atomic Lua scripts, and rate limits are stored in Redis.
- **Sessions.** Short-lived access tokens (JWT, in memory on the client) plus rotating
  refresh tokens in an httpOnly cookie, backed by Redis so devices can be listed and
  signed out.

### Repository layout

```
apps/
  api/        NestJS API (REST + Socket.IO)
  web/        Next.js frontend
packages/
  db/         Prisma schema (multi-file), migrations and the generated client
```

---

## Local development

### Requirements

- Node.js (version in `.nvmrc`)
- pnpm (version in `package.json` → `packageManager`)
- Docker

### Setup

```bash
pnpm install

# PostgreSQL, Redis, Mailpit and SeaweedFS
docker compose up -d

# Environment files
cp packages/db/.env.example packages/db/.env
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
# fill them in (see "Environment variables")

# Database schema
pnpm --filter @matchmaking/db exec prisma migrate deploy
pnpm --filter @matchmaking/db build
```

### Run

```bash
pnpm --filter @matchmaking/api start:dev   # http://localhost:3000
pnpm --filter @matchmaking/web dev         # http://localhost:3001
```

Local services from `docker-compose.yml`:

| Service | Address |
| --- | --- |
| PostgreSQL | `localhost:5433` |
| Redis | `localhost:6380` |
| Mailpit (SMTP / inbox UI) | `localhost:1025` / http://localhost:8025 |
| SeaweedFS (S3 API) | `localhost:8333` |

### Scripts (repo root)

| Command | What it does |
| --- | --- |
| `pnpm lint` | ESLint in every package (no autofix; use `pnpm --filter @matchmaking/api lint:fix` to fix) |
| `pnpm typecheck` | `tsc --noEmit` in every package |
| `pnpm test` | Unit tests (Jest, API) |
| `pnpm build` | Builds the Prisma package, API and web app |

### Database changes

The schema lives in `packages/db/prisma/schema/*.prisma`. After editing it:

```bash
cd packages/db
npx prisma migrate dev --name <change_name>
pnpm build
```

---

## Environment variables

Each app has an `.env.example` listing every key.

**API (`apps/api/.env`)**

| Key | Purpose |
| --- | --- |
| `FRONTEND_URL` | Web origin, used for CORS, Socket.IO and links in emails |
| `DATABASE_URL`, `REDIS_URL` | Connection strings |
| `JWT_ACCESS_SECRET`, `JWT_ACCESS_TTL` | Access token signing and lifetime (e.g. `15m`) |
| `JWT_REFRESH_SECRET`, `JWT_REFRESH_TTL` | Refresh token signing and lifetime in seconds |
| `JWT_LINK_SECRET`, `JWT_LINK_TTL` | One-time token for linking Discord to an existing account, in seconds |
| `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET` | Discord OAuth application |
| `DISCORD_CALLBACK_URL`, `DISCORD_LINK_CALLBACK_URL` | `<api>/auth/discord/callback` and `<api>/auth/discord/link/callback` |
| `SMTP_HOST`, `SMTP_PORT`, `MAIL_FROM` | Outgoing mail |
| `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_SECURE` | Optional SMTP auth; `SMTP_SECURE=true` for implicit TLS (port 465) |
| `EMAIL_VERIFICATION_TTL`, `PASSWORD_RESET_TTL` | One-time email link lifetimes in seconds |
| `STORAGE_*` | S3 endpoint, region, keys, bucket and the public base URL for avatars |
| `TRUST_PROXY` | Number of reverse proxies in front of the API, so rate limits see real client IPs |

**Web (`apps/web/.env.local`)**

| Key | Purpose |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | Public API URL. Inlined at build time, so a new value needs a rebuild |

---

## CI

`.github/workflows/ci.yml` runs on every pull request and on pushes to `main`:

1. `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`
2. Builds both Docker images (not pushed) to catch Dockerfile breakage

---

## Deployment

The production setup is `docker-compose.prod.yml`: PostgreSQL, Redis, a one-off
`migrate` job, the API and the web app. Mail and object storage are external
(any SMTP provider and any S3-compatible bucket).

### Images

| Dockerfile | Target | Runs |
| --- | --- | --- |
| `apps/api/Dockerfile` | `runtime` | `node dist/main.js` on port 3000 |
| `apps/api/Dockerfile` | `migrate` | `prisma migrate deploy`, then exits |
| `apps/web/Dockerfile` | (default) | Next.js standalone server on port 3001 |

Both build from the repository root (`docker build -f apps/api/Dockerfile .`).
The web image needs `NEXT_PUBLIC_API_URL` as a build argument.

### Steps

```bash
cp .env.example .env          # fill in secrets and public URLs
docker compose -f docker-compose.prod.yml up -d --build
```

On every start the `migrate` service applies pending migrations, and the API starts
only after it succeeds.

### Reverse proxy

The API and web ports are bound to `127.0.0.1`. Put a reverse proxy with TLS in front
(Caddy, nginx, Traefik or a cloud load balancer):

- Serve the web app and the API on the **same site**, for example
  `app.example.com` and `api.example.com`. The refresh cookie is `SameSite=Lax`, so a
  different registrable domain would stop sessions from refreshing.
- Forward WebSocket upgrades for `/socket.io/` to the API.
- Set `TRUST_PROXY` to the number of proxies in front of the API.
- Register the production callback URLs in the Discord developer portal.

### Scaling

The API can run as several instances behind a load balancer: realtime fan-out,
matchmaking, sessions and rate limits all go through Redis. The web client connects
with the WebSocket transport only, so the load balancer needs no sticky sessions.
