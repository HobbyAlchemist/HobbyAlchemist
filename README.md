# AI Venture OS

Selvhostet control plane for portefølje, mandat, godkjenninger og nødstopp.

## Stack

- `apps/api` — Fastify + TypeScript + Drizzle + Postgres
- `apps/web` — Nuxt 3 + TypeScript (Executive Command Center, mobil først)
- Docker Compose + Caddy
- pnpm monorepo

## Kom i gang

```bash
cp .env.example .env
# sett OWNER_PASSWORD og SESSION_SECRET
docker compose up --build
```

Åpne http://localhost:8080 — logg inn med eierpassordet fra `.env`.

### Utvikling uten Docker (API/web lokalt)

Kjør Postgres (f.eks. via Compose), deretter:

```bash
pnpm install
pnpm --filter api db:migrate
pnpm dev:api
pnpm dev:web
```

## Sikkerhet (fase 0)

- Single-owner auth (cookie-sesjon)
- Kill-switch, policy og kapitaltak muteres **kun** via `/owner/*`
- `/agent/*` nekter eksplisitt slike skriv — klart for agent-tools i senere faser
- Audit er append-only

## Faser

- **Fase 0 (denne):** fundament, skjema, login, tom ECC-home
- **Fase 1:** Create New Venture-flyt, plan, approvals, knowledge
