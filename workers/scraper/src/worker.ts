import './loadEnv.js';
import { Worker } from 'bullmq';
import pino from 'pino';
import { getEnv } from './env.js';
import { connectMongo } from './db.js';
import { getBullMQConnection } from './redisClient.js';
import { runScrape, type ScrapeJobPayload } from './pipeline.js';

const log = pino({ name: 'scrape-worker' });

async function main(): Promise<void> {
  const env = getEnv();
  await connectMongo();

  const worker = new Worker<ScrapeJobPayload>(
    env.SCRAPE_QUEUE_NAME,
    async (job) => runScrape(job.data),
    {
      connection: getBullMQConnection(),
      prefix: env.BULLMQ_PREFIX,
      concurrency: env.SCRAPE_CONCURRENCY,
      limiter: { max: env.SCRAPE_RATE_LIMIT_PER_MIN, duration: 60_000 },
    },
  );

  worker.on('failed', (job, err) => {
    log.error({ jobId: job?.id, err }, 'job failed');
  });
  worker.on('completed', (job) => {
    log.info({ jobId: job.id }, 'job completed');
  });

  for (const sig of ['SIGINT', 'SIGTERM'] as const) {
    process.on(sig, () => {
      log.info({ sig }, 'shutting down');
      void worker.close().then(() => process.exit(0));
    });
  }

  log.info({ queue: env.SCRAPE_QUEUE_NAME }, 'scrape worker started');
}

void main();
