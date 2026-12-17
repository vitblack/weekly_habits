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
pnpm install
pnpm db:up          # PostgreSQL + Redis în Docker
pnpm dev            # api + web
```
