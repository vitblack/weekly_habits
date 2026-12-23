# Web image: the built app served by Caddy, which also proxies /api. Plain HTTP: the
# server's own Caddy, in front, has the certificates. Build from the repository root:
#   docker build -f apps/web/Dockerfile -t weekly-habits-web .
FROM node:22-slim AS build
WORKDIR /repo
RUN corepack enable
# Dependencies first, so this layer stays cached until a manifest changes.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY packages/shared/package.json packages/shared/
COPY packages/print/package.json packages/print/
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm turbo run build --filter=@weekly-habits/web...

FROM caddy:2-alpine
COPY apps/web/Caddyfile /etc/caddy/Caddyfile
COPY --from=build /repo/apps/web/dist /srv
