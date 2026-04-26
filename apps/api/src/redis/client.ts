import { Redis } from 'ioredis';
import { getEnv } from '../env.js';

let primary: Redis | null = null;
let subscriber: Redis | null = null;
let bullmq: Redis | null = null;

export function getRedis(): Redis {
  if (!primary) {
    primary = new Redis(getEnv().REDIS_URL, { lazyConnect: false });
  }
  return primary;
}

export function getRedisSubscriber(): Redis {
  if (!subscriber) {
    subscriber = new Redis(getEnv().REDIS_URL, { lazyConnect: false });
  }
  return subscriber;
}

export function getRedisForBullMQ(): Redis {
  if (!bullmq) {
    bullmq = new Redis(getEnv().REDIS_URL, {
      maxRetriesPerRequest: null,
      enableReadyCheck: false,
      lazyConnect: false,
    });
  }
  return bullmq;
}

export async function disconnectAllRedis(): Promise<void> {
  await Promise.allSettled([
    primary?.quit(),
    subscriber?.quit(),
    bullmq?.quit(),
  ]);
  primary = subscriber = bullmq = null;
}
