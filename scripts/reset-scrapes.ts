import 'dotenv/config';
import mongoose from 'mongoose';
import { Redis } from 'ioredis';
import { Queue } from 'bullmq';

async function main() {
  const mongoUri = process.env.MONGODB_URI!;
  const redisUrl = process.env.REDIS_URL!;
  const prefix = process.env.BULLMQ_PREFIX ?? 'facesmash';

  await mongoose.connect(mongoUri, { dbName: process.env.MONGODB_DB ?? 'facesmash' });
  const db = mongoose.connection.db!;

  const conn = new Redis(redisUrl, { maxRetriesPerRequest: null });
  const scrape = new Queue('scrape', { connection: conn, prefix });
  await scrape.drain(true);
  await scrape.clean(0, 1000, 'failed');
  await scrape.clean(0, 1000, 'completed');
  await scrape.clean(0, 1000, 'delayed');
  console.log('drained scrape queue');

  await db.collection('scrape_jobs').deleteMany({});
  console.log('cleared scrape_jobs collection');

  const actresses = await db.collection('actresses').find({ imageReady: false }).toArray();
  console.log(`re-enqueueing ${actresses.length} actresses`);
  for (const a of actresses) {
    await scrape.add(
      'scrape',
      { actressId: String(a['_id']), query: a['name'] },
      {
        jobId: `scrape-${String(a['_id'])}`,
        attempts: 5,
        backoff: { type: 'exponential', delay: 30000 },
      },
    );
  }

  await scrape.close();
  await conn.quit();
  await mongoose.disconnect();
  console.log('done');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
