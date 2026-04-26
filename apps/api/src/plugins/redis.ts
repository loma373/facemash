import fp from 'fastify-plugin';
import type { Redis } from 'ioredis';
import { getRedis, getRedisSubscriber, disconnectAllRedis } from '../redis/client.js';

declare module 'fastify' {
  interface FastifyInstance {
    redis: Redis;
    redisSub: Redis;
  }
}

export default fp(async (app) => {
  const redis = getRedis();
  const redisSub = getRedisSubscriber();
  await redis.ping();
  app.decorate('redis', redis);
  app.decorate('redisSub', redisSub);
  app.log.info('redis connected');
  app.addHook('onClose', async () => {
    await disconnectAllRedis();
  });
});
