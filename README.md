# Weekly Habits

Aplicație pentru formarea deprinderilor (habits) — familii și uz personal.
Planul complet: [docs/PLAN.md](docs/PLAN.md).

## Structură

```
apps/
  api/      NestJS + Prisma (PostgreSQL)
  web/      React + Vite
packages/
  shared/   tipuri, scheme Zod și logica de recurență comune
design/     prototipul calendarului A4 și materiale de referință
```

## Cerințe

- Node.js 22 (`nvm use`)
- pnpm 10 (`corepack enable`)
- Docker (PostgreSQL + Redis)

## Pornire

```bash
nvm use && corepack enable
pnpm install
pnpm db:up                                    # PostgreSQL (54330) + Redis (63790) în Docker
cp apps/api/.env.example apps/api/.env        # apoi pune un JWT_ACCESS_SECRET lung
pnpm --filter @weekly-habits/api db:migrate   # aplică migrațiile
pnpm dev                                      # API pe :3100, web pe :5173
```

Deschide http://localhost:5173.

## Verificări

```bash
pnpm turbo run build typecheck lint test      # tot monorepo-ul
pnpm --filter @weekly-habits/api test:e2e     # teste API pe baza de date <nume>_test
pnpm format:check
```

## Stare

Vezi [docs/PLAN.md](docs/PLAN.md#stare-implementare).
