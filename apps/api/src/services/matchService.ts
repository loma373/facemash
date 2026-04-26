import type { Redis } from 'ioredis';
import type { Queue } from 'bullmq';
import { Types } from 'mongoose';
import { createEngine } from '@facesmash/rating';
import type { VoteRequest } from '@facesmash/shared';
import { Actress } from '../db/models/actress.js';
import { K, PUBSUB } from '../redis/keys.js';
import { getActiveFormula } from './formulaService.js';

const APPLY_LUA = `
local ratings = KEYS[1]
local leftHash = KEYS[2]
local rightHash = KEYS[3]
local leftId = ARGV[1]
local rightId = ARGV[2]
local newLeft = tonumber(ARGV[3])
local newRight = tonumber(ARGV[4])
local pubsubChannel = ARGV[5]
local payload = ARGV[6]

redis.call('ZADD', ratings, newLeft, leftId)
redis.call('ZADD', ratings, newRight, rightId)
redis.call('HSET', leftHash, 'rating', newLeft)
redis.call('HSET', rightHash, 'rating', newRight)
redis.call('PUBLISH', pubsubChannel, payload)
return 1
`;

export interface ApplyVoteResult {
  leftRatingAfter: number;
  rightRatingAfter: number;
  leftRatingBefore: number;
  rightRatingBefore: number;
  formulaVersion: number;
  kFactorUsed: number | null;
}

export async function applyVote(
  redis: Redis,
  writebackQueue: Queue,
  vote: VoteRequest,
  meta: { userId?: string; sessionId?: string },
): Promise<ApplyVoteResult> {
  const formula = await getActiveFormula();
  const engine = createEngine({ algorithm: formula.algorithm, params: formula.params });

  const [leftDoc, rightDoc] = await Promise.all([
    Actress.findById(vote.leftId).lean(),
    Actress.findById(vote.rightId).lean(),
  ]);
  if (!leftDoc || !rightDoc) {
    throw Object.assign(new Error('Actress not found'), { statusCode: 404, code: 'not_found' });
  }
  if (!leftDoc.active || !rightDoc.active || !leftDoc.imageReady || !rightDoc.imageReady) {
    throw Object.assign(new Error('Actress not eligible'), { statusCode: 409, code: 'not_eligible' });
  }

  const left = { rating: leftDoc.rating, rd: leftDoc.rd, vol: leftDoc.vol };
  const right = { rating: rightDoc.rating, rd: rightDoc.rd, vol: rightDoc.vol };

  const winnerIsLeft = vote.winnerId === vote.leftId;
  const result = engine.update(
    winnerIsLeft ? left : right,
    winnerIsLeft ? right : left,
    {
      winnerMatches: winnerIsLeft ? leftDoc.matchCount : rightDoc.matchCount,
      loserMatches: winnerIsLeft ? rightDoc.matchCount : leftDoc.matchCount,
    },
  );
  const newLeft = winnerIsLeft ? result.winner : result.loser;
  const newRight = winnerIsLeft ? result.loser : result.winner;

  const payload = JSON.stringify({
    leftId: vote.leftId,
    rightId: vote.rightId,
    leftRating: newLeft.rating,
    rightRating: newRight.rating,
    ts: Date.now(),
  });

  await redis.eval(
    APPLY_LUA,
    3,
    K.ratingsActive(),
    K.actress(vote.leftId),
    K.actress(vote.rightId),
    vote.leftId,
    vote.rightId,
    String(newLeft.rating),
    String(newRight.rating),
    PUBSUB.ratingUpdated,
    payload,
  );

  await writebackQueue.add(
    'apply',
    {
      userId: meta.userId ?? null,
      sessionId: meta.sessionId ?? null,
      leftId: vote.leftId,
      rightId: vote.rightId,
      winnerId: vote.winnerId,
      leftRatingBefore: leftDoc.rating,
      rightRatingBefore: rightDoc.rating,
      leftRatingAfter: newLeft.rating,
      rightRatingAfter: newRight.rating,
      leftRdAfter: newLeft.rd,
      rightRdAfter: newRight.rd,
      leftVolAfter: newLeft.vol,
      rightVolAfter: newRight.vol,
      formulaVersion: formula.version,
      ts: new Date().toISOString(),
      _matchId: new Types.ObjectId().toString(),
    },
    {
      attempts: 5,
      backoff: { type: 'exponential', delay: 5000 },
      removeOnComplete: 1000,
      removeOnFail: 5000,
    },
  );

  return {
    leftRatingBefore: leftDoc.rating,
    rightRatingBefore: rightDoc.rating,
    leftRatingAfter: newLeft.rating,
    rightRatingAfter: newRight.rating,
    formulaVersion: formula.version,
    kFactorUsed: formula.algorithm === 'elo' ? formula.params.k_factor : null,
  };
}
