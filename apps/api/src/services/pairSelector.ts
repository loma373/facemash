import type { Redis } from 'ioredis';
import { Actress } from '../db/models/actress.js';
import { K, pairToken } from '../redis/keys.js';
import { getActiveFormula } from './formulaService.js';
import type { ActressPublic, Pair } from '@facesmash/shared';
import { randomUUID } from 'node:crypto';

const MAX_ATTEMPTS = 6;
const FETCH_LIMIT = 64;

export async function selectPair(redis: Redis, userId: string): Promise<Pair> {
  const cfg = (await getActiveFormula()).params;
  let delta = cfg.pair_delta_initial;
  const deltaMax = cfg.pair_delta_max;
  const growth = cfg.pair_delta_growth;

  const anchor = await redis.zrandmember(K.ratingsActive(), 1, 'WITHSCORES');
  if (!anchor || anchor.length < 2) {
    throw Object.assign(new Error('No eligible actresses'), { statusCode: 503, code: 'no_pool' });
  }
  const anchorId = anchor[0]!;
  const anchorScore = Number(anchor[1]!);

  let lastCandidates: string[] = [];

  for (let i = 0; i < MAX_ATTEMPTS; i += 1) {
    const lo = anchorScore - delta;
    const hi = anchorScore + delta;
    const raw = await redis.zrangebyscore(K.ratingsActive(), lo, hi, 'LIMIT', 0, FETCH_LIMIT);
    const candidates = raw.filter((id) => id !== anchorId);
    lastCandidates = candidates;

    if (candidates.length === 0) {
      delta = Math.min(delta * growth, deltaMax);
      continue;
    }

    const unseen = await filterUnseen(redis, userId, anchorId, candidates);
    if (unseen.length > 0) {
      const opponentId = unseen[Math.floor(Math.random() * unseen.length)]!;
      await markSeen(redis, userId, anchorId, opponentId, cfg.pair_delta_max);
      return await hydratePair(anchorId, opponentId);
    }

    delta = Math.min(delta * growth, deltaMax);
  }

  if (lastCandidates.length === 0) {
    throw Object.assign(new Error('No candidates after max attempts'), {
      statusCode: 503,
      code: 'no_candidates',
    });
  }
  const opponentId = lastCandidates[Math.floor(Math.random() * lastCandidates.length)]!;
  return hydratePair(anchorId, opponentId);
}

async function filterUnseen(
  redis: Redis,
  userId: string,
  anchorId: string,
  candidates: string[],
): Promise<string[]> {
  const tokens = candidates.map((c) => pairToken(anchorId, c));
  const supportsBloom = await hasBloom(redis);

  if (supportsBloom) {
    const exists = (await redis.call('BF.MEXISTS', K.seen(userId), ...tokens)) as number[];
    return candidates.filter((_, i) => exists[i] === 0);
  }

  const pipeline = redis.pipeline();
  for (const t of tokens) pipeline.sismember(K.seen(userId), t);
  const results = (await pipeline.exec()) ?? [];
  return candidates.filter((_, i) => {
    const entry = results[i];
    return entry && entry[1] === 0;
  });
}

async function markSeen(redis: Redis, userId: string, a: string, b: string, ttl: number): Promise<void> {
  const token = pairToken(a, b);
  const supportsBloom = await hasBloom(redis);
  if (supportsBloom) {
    await redis.call('BF.ADD', K.seen(userId), token);
    await redis.expire(K.seen(userId), Math.max(86400, ttl));
    return;
  }
  await redis.sadd(K.seen(userId), token);
  await redis.expire(K.seen(userId), 86400);
}

let bloomChecked: boolean | null = null;
async function hasBloom(redis: Redis): Promise<boolean> {
  if (bloomChecked !== null) return bloomChecked;
  try {
    await redis.call('BF.RESERVE', '__probe__', 0.01, 100, 'NONSCALING');
    await redis.del('__probe__');
    bloomChecked = true;
  } catch {
    bloomChecked = false;
  }
  return bloomChecked;
}

async function hydratePair(leftId: string, rightId: string): Promise<Pair> {
  const docs = await Actress.find({ _id: { $in: [leftId, rightId] } }).lean();
  const map = new Map(docs.map((d) => [String(d._id), d]));
  const left = map.get(leftId);
  const right = map.get(rightId);
  if (!left || !right) {
    throw Object.assign(new Error('Actress not found while hydrating pair'), { statusCode: 500 });
  }
  return {
    pairId: randomUUID(),
    left: toPublic(left),
    right: toPublic(right),
  };
}

interface ActressLike {
  _id: unknown;
  slug: string;
  name: string;
  rating: number;
  imageUrl?: string | null;
  imageVariants?: { sm: string; md: string; lg: string } | null;
}

function toPublic(doc: ActressLike): ActressPublic {
  return {
    id: String(doc._id),
    slug: doc.slug,
    name: doc.name,
    rating: doc.rating,
    imageUrl: doc.imageUrl ?? '',
    imageVariants: doc.imageVariants ?? undefined,
  };
}
