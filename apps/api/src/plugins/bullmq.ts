import fp from 'fastify-plugin';
import { Queue } from 'bullmq';
import { getEnv } from '../env.js';
import { getRedisForBullMQ } from '../redis/client.js';

declare module 'fastify' {
  interface FastifyInstance {
    scrapeQueue: Queue;
    writebackQueue: Queue;
  }
}

export default fp(async (app) => {
  const env = getEnv();
  const connection = getRedisForBullMQ();

  const scrapeQueue = new Queue(env.SCRAPE_QUEUE_NAME, {
    connection,
    prefix: env.BULLMQ_PREFIX,
  });

  const writebackQueue = new Queue(env.WRITEBACK_QUEUE_NAME, {
    connection,
    prefix: env.BULLMQ_PREFIX,
  });

  app.decorate('scrapeQueue', scrapeQueue);
  app.decorate('writebackQueue', writebackQueue);

  app.addHook('onClose', async () => {
    await Promise.allSettled([scrapeQueue.close(), writebackQueue.close()]);
  });
});
