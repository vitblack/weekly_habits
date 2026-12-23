# Weekly Habits

Aplicație pentru formarea deprinderilor (habits) — familii și uz personal.
Planul complet: [docs/PLAN.md](docs/PLAN.md).

## Structură

```
apps/
  api/      NestJS + Prisma (PostgreSQL), BullMQ, PDF cu Chromium
  web/      React + Vite, PWA; teste de browser în web/e2e
packages/
  shared/   tipuri, scheme Zod și logica de recurență comune
  print/    foaia A4 săptămânală (browser și PDF)
ansible/    pregătirea serverului; deploy/ și bin/ops, livrarea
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
pnpm --filter @weekly-habits/api vapid        # chei Web Push → VAPID_* în apps/api/.env
pnpm --filter @weekly-habits/api db:migrate   # aplică migrațiile
pnpm dev                                      # API pe :3100, web pe :5173
```

Deschide http://localhost:5173.

### Notificări

- Fără cheile `VAPID_*`, API-ul pornește, dar notificările sunt oprite. Fără `REDIS_URL`, nu se trimit reamintiri programate.
- La fiecare minut, un job BullMQ verifică ce reamintiri și rezumate sunt datorate în fusul orar al fiecărui utilizator. Pentru fiecare notificare pune în coadă câte un job de trimitere, cu ID unic, ca să nu plece de două ori. Pe un server cu mai multe instanțe, setează `NOTIFICATIONS_SCHEDULER=false` pe instanțele care nu trebuie să programeze nimic.
- Notificările se pornesc din aplicație: **Setări → Pornește notificările** sau din bannerul de pe „Azi”. Pe iPhone/iPad merg doar după „Adaugă pe ecranul principal” (iOS 16.4+).
- Notificările push au nevoie de HTTPS sau de `localhost`.

## Verificări

```bash
pnpm turbo run build typecheck lint test      # tot monorepo-ul
pnpm --filter @weekly-habits/api test:e2e     # teste API pe baza de date <nume>_test
pnpm --filter @weekly-habits/web test:e2e     # teste în Chrome + accesibilitate, baza <nume>_e2e
pnpm format:check
```

Testele de browser folosesc Google Chrome instalat și pornesc singure API-ul (după `pnpm build`) și aplicația web, pe porturile 3200 și 5273.

## Lansare

Vezi [docs/DEPLOY.md](docs/DEPLOY.md): un VPS pregătit cu Ansible, aplicația în Podman, livrată cu `bin/ops`.

## Stare

Vezi [docs/PLAN.md](docs/PLAN.md#stare-implementare).
