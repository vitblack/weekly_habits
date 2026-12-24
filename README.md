# Weekly Habits

An app for building habits, for families and personal use.
The full plan (in Romanian): [docs/PLAN.md](docs/PLAN.md).

## Structure

```
apps/
  api/      NestJS + Prisma (PostgreSQL), BullMQ, PDF with Chromium
  web/      React + Vite, PWA; browser tests in web/e2e
packages/
  shared/   shared types, Zod schemas and recurrence logic
  print/    the weekly A4 sheet (browser and PDF)
ansible/    server setup; deploy/ and bin/ops handle releases
design/     the A4 calendar prototype and reference material
```

## Requirements

- Node.js 22 (`nvm use`)
- pnpm 10 (`corepack enable`)
- Docker (PostgreSQL + Redis)

## Getting started

```bash
nvm use && corepack enable
pnpm install
pnpm db:up                                    # PostgreSQL (54330) + Redis (63790) in Docker
cp apps/api/.env.example apps/api/.env        # then set a long JWT_ACCESS_SECRET
pnpm --filter @weekly-habits/api vapid        # Web Push keys → VAPID_* in apps/api/.env
pnpm --filter @weekly-habits/api db:migrate   # apply the migrations
pnpm dev                                      # API on :3100, web on :5173
```

Open http://localhost:5173.

### Notifications

- Without the `VAPID_*` keys the API starts, but notifications are off. Without `REDIS_URL` no scheduled reminders are sent.
- Every minute a BullMQ job checks which reminders and summaries are due in each user's time zone. It queues one send job per notification, with a unique ID, so that none is sent twice. When several API instances run, set `NOTIFICATIONS_SCHEDULER=false` on the ones that should not schedule anything.
- Users turn notifications on in the app: **Settings → Turn on notifications**, or from the banner on "Today". On iPhone and iPad they work only after "Add to Home Screen" (iOS 16.4+).
- Push notifications need HTTPS or `localhost`.

### Emails

The password reset emails go through resend.com, with `RESEND_API_KEY` and `MAIL_FROM` in `apps/api/.env`. Without a key, development writes them to the API's log, where the link can be copied from.

## Checks

```bash
pnpm turbo run build typecheck lint test      # the whole monorepo
pnpm --filter @weekly-habits/api test:e2e     # API tests on the database <name>_test
pnpm --filter @weekly-habits/web test:e2e     # Chrome tests + accessibility, database <name>_e2e
pnpm format:check
```

The browser tests use the installed Google Chrome. They start the API (after `pnpm build`) and the web app themselves, on ports 3200 and 5273, with a stand-in for Resend on 3210.

## Deployment

See [docs/DEPLOY.md](docs/DEPLOY.md): one VPS set up with Ansible, with the app running in Podman and deployed with `bin/ops`.

## Status

See [docs/PLAN.md](docs/PLAN.md#stare-implementare).
