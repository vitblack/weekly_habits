# API image. Build from the repository root:
#   docker build -f apps/api/Dockerfile -t weekly-habits-api .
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
# Generating the Prisma client needs a URL but never connects.
RUN DATABASE_URL=postgresql://build@localhost/build pnpm turbo run build --filter=@weekly-habits/api...

FROM node:22-slim
# Chromium prints the weekly calendar to PDF.
RUN apt-get update \
 && apt-get install -y --no-install-recommends chromium ca-certificates \
 && rm -rf /var/lib/apt/lists/*
ENV NODE_ENV=production \
    PORT=3100 \
    CHROMIUM_PATH=/usr/bin/chromium \
    CHROMIUM_NO_SANDBOX=true
COPY --from=build --chown=node:node /repo /repo
WORKDIR /repo/apps/api
USER node
EXPOSE 3100
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s \
  CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/api/health').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"
# Migrations first, then the server.
CMD ["sh", "-c", "node_modules/.bin/prisma migrate deploy && exec node dist/main.js"]
