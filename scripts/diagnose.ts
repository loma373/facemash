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

  console.log('--- COUNTS ---');
  console.log('actresses:', await db.collection('actresses').countDocuments());
  console.log('actresses image_ready:', await db.collection('actresses').countDocuments({ imageReady: true }));
  console.log('matches:', await db.collection('matches').countDocuments());
  console.log('scrape_jobs:', await db.collection('scrape_jobs').countDocuments());

  console.log('\n--- SCRAPE JOBS BY STATUS ---');
  const byStatus = await db
    .collection('scrape_jobs')
    .aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }])
    .toArray();
  console.log(byStatus);

  console.log('\n--- RECENT SCRAPE JOBS (last 5) ---');
  const recent = await db
    .collection('scrape_jobs')
    .find({})
    .sort({ enqueuedAt: -1 })
    .limit(5)
    .toArray();
  for (const j of recent) {
    console.log({
      actressId: String(j['actressId']),
      status: j['status'],
      attempts: j['attempts'],
      lastError: j['lastError'],
      providerUsed: j['providerUsed'],
      finishedAt: j['finishedAt'],
    });
  }

  console.log('\n--- BULLMQ ---');
  const conn = new Redis(redisUrl, { maxRetriesPerRequest: null });
  const scrape = new Queue('scrape', { connection: conn, prefix });
  const writeback = new Queue('rating-writeback', { connection: conn, prefix });
  console.log('scrape queue:', await scrape.getJobCounts('waiting', 'active', 'completed', 'failed', 'delayed'));
  console.log('writeback queue:', await writeback.getJobCounts('waiting', 'active', 'completed', 'failed', 'delayed'));

  const failed = await scrape.getJobs(['failed'], 0, 5);
  console.log('\n--- FAILED SCRAPE JOBS ---');
  for (const j of failed) {
    console.log({ id: j.id, name: j.name, data: j.data, failedReason: j.failedReason, attemptsMade: j.attemptsMade });
  }

  console.log('\n--- REDIS KEYS ---');
  console.log('ratings:active ZCARD:', await conn.zcard('ratings:active'));
  const sampleKeys = await conn.keys('actress:*');
  console.log('actress:* keys:', sampleKeys.length);

  console.log('\n--- ENV PROBE ---');
  console.log('SERPAPI_KEY set:', !!process.env.SERPAPI_KEY, 'length:', process.env.SERPAPI_KEY?.length ?? 0);
  console.log('R2_ENDPOINT:', process.env.R2_ENDPOINT);
  console.log('R2_BUCKET:', process.env.R2_BUCKET);
  console.log('R2_ACCESS_KEY_ID set:', !!process.env.R2_ACCESS_KEY_ID, 'length:', process.env.R2_ACCESS_KEY_ID?.length ?? 0);
  console.log('R2_PUBLIC_BASE_URL:', process.env.R2_PUBLIC_BASE_URL);

  await scrape.close();
  await writeback.close();
  await conn.quit();
  await mongoose.disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
