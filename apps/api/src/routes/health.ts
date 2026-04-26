import type { FastifyInstance } from 'fastify';

const startedAt = Date.now();

export default async function healthRoutes(app: FastifyInstance): Promise<void> {
  app.get('/health', async () => ({
    ok: true as const,
    service: 'facesmash-api',
    version: '0.1.0',
    uptimeSec: Math.round((Date.now() - startedAt) / 1000),
  }));
}
