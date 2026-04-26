# Facesmash by Claude

A photo-comparison rating app: two actresses, click left or right, ratings update via a configurable Glicko-2 engine, next pair = two actresses with the closest current ratings.

## Stack

- **Web**: Next.js 15 (App Router) + Tailwind + shadcn/ui + TanStack Query
- **API**: Fastify 5 + Mongoose 8 + ioredis 5 + BullMQ 5
- **Scraper**: BullMQ worker with SerpAPI primary + Playwright fallback, sharp for variants, Cloudflare R2 for storage
- **Rating**: Glicko-2 (Elo as runtime fallback) — formula loaded from MongoDB, hot-cached in Redis
- **Pair selection**: Redis ZSET (`ratings:active`) + Bloom filter (`seen:{userId}`) — sub-millisecond at 1M actresses

## Quick start

```bash
corepack enable
docker compose up -d mongo redis
cp .env.example .env
pnpm install
pnpm dev
```

See `/Users/bookkr/.claude/plans/we-are-building-a-lazy-babbage.md` for the full architecture.

## Workspaces

- `apps/web` — Next.js voting UI
- `apps/api` — Fastify HTTP API
- `workers/scraper` — BullMQ image-scrape worker
- `packages/shared` — zod schemas + types shared across apps
- `packages/rating` — framework-free Glicko-2 + Elo engines
- `packages/config` — shared tsconfig base
