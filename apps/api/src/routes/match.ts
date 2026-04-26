import type { FastifyInstance } from 'fastify';
import { VoteRequestSchema } from '@facesmash/shared';
import { selectPair } from '../services/pairSelector.js';
import { applyVote } from '../services/matchService.js';

export default async function matchRoutes(app: FastifyInstance): Promise<void> {
  app.get('/match/next', async (req) => {
    const userId = userKey(req);
    const pair = await selectPair(app.redis, userId);
    return pair;
  });

  app.post('/match', async (req, reply) => {
    const body = VoteRequestSchema.parse(req.body);
    const userId = userKey(req);
    const result = await applyVote(app.redis, app.writebackQueue, body, {
      userId,
      sessionId: typeof req.headers['x-session-id'] === 'string' ? req.headers['x-session-id'] : undefined,
    });
    const next = await selectPair(app.redis, userId);
    return reply.send({
      ok: true as const,
      leftRatingAfter: result.leftRatingAfter,
      rightRatingAfter: result.rightRatingAfter,
      next,
    });
  });
}

function userKey(req: { ip: string; headers: Record<string, unknown> }): string {
  const sid = req.headers['x-session-id'];
  if (typeof sid === 'string' && sid.length > 0) return `s:${sid}`;
  return `ip:${req.ip}`;
}
