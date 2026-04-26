import pino from 'pino';
import { Actress, ScrapeJob } from './models.js';
import { findCandidates, downloadFirstUsable, makeVariants } from './scrape.js';
import { putImage } from './s3.js';
import { getRedis, RATINGS_ACTIVE, ACTRESS_HASH, PUBSUB_ACTRESS_READY } from './redisClient.js';
import { getEnv } from './env.js';

const log = pino({ name: 'scraper' });

export interface ScrapeJobPayload {
  actressId: string;
  query: string;
}

export async function runScrape(payload: ScrapeJobPayload): Promise<void> {
  const env = getEnv();
  const redis = getRedis();
  const lockKey = `lock:scrape:${payload.actressId}`;
  const acquired = await redis.set(lockKey, '1', 'EX', 600, 'NX');
  if (!acquired) {
    log.info({ actressId: payload.actressId }, 'scrape locked, skip');
    return;
  }

  await ScrapeJob.updateOne(
    { actressId: payload.actressId },
    { $set: { status: 'running', enqueuedAt: new Date() }, $inc: { attempts: 1 } },
    { upsert: true },
  );

  try {
    const candidates = await findCandidates(payload.query);
    if (candidates.length === 0) throw new Error('no_candidates');

    const img = await downloadFirstUsable(candidates);
    if (!img) throw new Error('no_usable_image');

    const variants = await makeVariants(img.buffer);
    const baseKey = `actresses/${payload.actressId}`;
    const [sm, md, lg] = await Promise.all([
      putImage(`${baseKey}/sm.webp`, variants.sm),
      putImage(`${baseKey}/md.webp`, variants.md),
      putImage(`${baseKey}/lg.webp`, variants.lg),
    ]);

    await Actress.updateOne(
      { _id: payload.actressId },
      {
        $set: {
          imageUrl: md,
          imageVariants: { sm, md, lg },
          imageSourceUrl: img.sourceUrl,
          imageReady: true,
          lastScrapedAt: new Date(),
        },
      },
    );

    const initial = env.RATING_DEFAULT;
    await redis
      .multi()
      .zadd(RATINGS_ACTIVE, 'NX', initial, payload.actressId)
      .hset(ACTRESS_HASH(payload.actressId), { rating: initial, image_url: md })
      .publish(PUBSUB_ACTRESS_READY, payload.actressId)
      .exec();

    await ScrapeJob.updateOne(
      { actressId: payload.actressId },
      { $set: { status: 'succeeded', resultUrl: img.sourceUrl, finishedAt: new Date(), providerUsed: 'serpapi' } },
    );
    log.info({ actressId: payload.actressId }, 'scrape succeeded');
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    await ScrapeJob.updateOne(
      { actressId: payload.actressId },
      { $set: { status: 'failed', lastError: message, finishedAt: new Date() } },
    );
    await Actress.updateOne({ _id: payload.actressId }, { $inc: { scrapeAttempts: 1 } });
    log.error({ err, actressId: payload.actressId }, 'scrape failed');
    throw err;
  } finally {
    await redis.del(lockKey);
  }
}
