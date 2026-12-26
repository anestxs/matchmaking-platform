# syntax=docker/dockerfile:1

FROM node:24-slim AS base
RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*
RUN npm install -g pnpm@11.8.0
WORKDIR /repo

FROM base AS build
COPY . .
RUN --mount=type=cache,id=pnpm,target=/root/.cache/pnpm \
  pnpm install --frozen-lockfile
RUN pnpm turbo run build --filter=@matchmaking/api
RUN pnpm deploy --legacy --filter=@matchmaking/api --prod /out

FROM build AS migrate
WORKDIR /repo/packages/db
CMD ["./node_modules/.bin/prisma", "migrate", "deploy"]

FROM node:24-slim AS runtime
RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build --chown=node:node /out ./
USER node
EXPOSE 3000
CMD ["node", "dist/main.js"]
