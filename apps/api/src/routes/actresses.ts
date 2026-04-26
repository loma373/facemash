import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { Actress } from '../db/models/actress.js';
import { ScrapeJob } from '../db/models/scrapeJob.js';
import { SeedRequestSchema } from '@facesmash/shared';
import { getEnv } from '../env.js';

export default async function actressRoutes(app: FastifyInstance): Promise<void> {
  app.get('/actresses', async (req) => {
    const limit = Math.min(Number((req.query as { limit?: string }).limit ?? 50), 200);
    const docs = await Actress.find({ active: true }).limit(limit).lean();
    return {
      items: docs.map((d) => ({
        id: String(d._id),
        slug: d.slug,
        name: d.name,
        rating: d.rating,
        imageReady: d.imageReady,
        imageUrl: d.imageUrl,
      })),
    };
  });

  app.post('/actresses/seed', { preHandler: requireAdmin }, async (req) => {
    const body = SeedRequestSchema.parse(req.body);
    const created: Array<{ id: string; slug: string; name: string }> = [];
    for (const name of body.names) {
      const slug = slugify(name);
      const existing = await Actress.findOne({ slug }).lean();
      if (existing) {
        await app.scrapeQueue.add(
          'scrape',
          { actressId: String(existing._id), query: existing.name },
          { jobId: `scrape-${String(existing._id)}`, attempts: 5, backoff: { type: 'exponential', delay: 30000 } },
        );
        continue;
      }
      const doc = await Actress.create({ slug, name, imageReady: false, active: true });
      await ScrapeJob.create({ actressId: doc._id, query: name });
      await app.scrapeQueue.add(
        'scrape',
        { actressId: String(doc._id), query: name },
        { jobId: `scrape-${String(doc._id)}`, attempts: 5, backoff: { type: 'exponential', delay: 30000 } },
      );
      created.push({ id: String(doc._id), slug, name });
    }
    return { enqueued: body.names.length, created };
  });
}

function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

async function requireAdmin(req: import('fastify').FastifyRequest, reply: import('fastify').FastifyReply): Promise<void> {
  const key = req.headers['x-admin-key'];
  if (key !== getEnv().ADMIN_API_KEY) {
    reply.code(401).send({ error: { code: 'unauthorized', message: 'admin key required' } });
  }
}

void z;
