import type { FastifyInstance } from 'fastify';
import { Actress } from '../db/models/actress.js';
import { K } from '../redis/keys.js';

export default async function leaderboardRoutes(app: FastifyInstance): Promise<void> {
  app.get('/leaderboard', async (req) => {
    const limit = Math.min(Number((req.query as { limit?: string }).limit ?? 100), 500);
    const raw = await app.redis.zrange(K.ratingsActive(), 0, limit - 1, 'REV', 'WITHSCORES');
    const ids: string[] = [];
    const scores = new Map<string, number>();
    for (let i = 0; i < raw.length; i += 2) {
      const id = raw[i]!;
      const score = Number(raw[i + 1]!);
      ids.push(id);
      scores.set(id, score);
    }
    const docs = await Actress.find({ _id: { $in: ids } }).lean();
    const byId = new Map(docs.map((d) => [String(d._id), d]));
    const entries = ids
      .map((id, idx) => {
        const doc = byId.get(id);
        if (!doc) return null;
        return {
          rank: idx + 1,
          id,
          slug: doc.slug,
          name: doc.name,
          rating: scores.get(id) ?? doc.rating,
          imageUrl: doc.imageUrl ?? '',
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
    return { entries };
  });
}
