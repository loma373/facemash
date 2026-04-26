import { Redis } from 'ioredis';
import { getEnv } from './env.js';

let primary: Redis | null = null;
let bullmq: Redis | null = null;

export function getRedis(): Redis {
  if (!primary) primary = new Redis(getEnv().REDIS_URL);
  return primary;
}

export function getBullMQConnection(): Redis {
  if (!bullmq) {
    bullmq = new Redis(getEnv().REDIS_URL, {
      maxRetriesPerRequest: null,
      enableReadyCheck: false,
    });
  }
  return bullmq;
}

export const RATINGS_ACTIVE = 'ratings:active';
export const ACTRESS_HASH = (id: string): string => `actress:${id}`;
export const PUBSUB_ACTRESS_READY = 'pubsub:actress:ready';
