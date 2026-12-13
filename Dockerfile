# syntax=docker/dockerfile:1.7

FROM node:22-alpine AS base
WORKDIR /app
RUN apk add --no-cache libc6-compat openssl
ENV NEXT_TELEMETRY_DISABLED=1

FROM base AS deps
COPY package.json package-lock.json ./
# The npm tarball store lives in a cache mount, so it neither re-downloads on
# every lockfile change nor ends up in the image.
RUN --mount=type=cache,target=/root/.npm \
    npm ci --ignore-scripts --no-audit --no-fund

# Production dependencies + generated Prisma client. This stage only depends on
# the lockfile and the schema, so Docker reuses its layer between code changes
# and only `.next` has to be rewritten in the final image.
FROM deps AS prod-deps
# `prisma generate` validates the datasource in the schema; no real DB is used.
ENV DATABASE_URL="postgresql://build:build@localhost:5432/build"
COPY prisma/schema.prisma ./prisma/schema.prisma
RUN --mount=type=cache,target=/root/.npm \
    --mount=type=cache,target=/root/.cache/prisma \
    npm prune --omit=dev --no-audit --no-fund \
 && npx prisma generate

FROM deps AS builder
COPY . .
# `.next/cache` keeps the SWC/webpack incremental data and `~/.cache/prisma`
# the downloaded engines between builds. Both are cache mounts (not image
# layers), which is what makes rebuilds after a code change much faster.
RUN --mount=type=cache,target=/app/.next/cache \
    --mount=type=cache,target=/root/.cache/prisma \
    npm run build

FROM base AS runner
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

COPY --chown=node:node package.json package-lock.json ./
COPY --chown=node:node --from=prod-deps /app/node_modules ./node_modules
RUN mkdir -p /data/uploads && chown node:node /data/uploads

COPY --chown=node:node --from=builder /app/.next ./.next
COPY --chown=node:node --from=builder /app/public ./public
COPY --chown=node:node --from=builder /app/prisma ./prisma
COPY --chown=node:node server.mjs next.config.mjs ./
COPY --chown=node:node docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh

RUN chmod +x /usr/local/bin/docker-entrypoint.sh

USER node
EXPOSE 3000

ENTRYPOINT ["docker-entrypoint.sh"]
CMD ["node", "server.mjs"]
