import './loadEnv.js';
import { Worker } from 'bullmq';
import { Types } from 'mongoose';
import pino from 'pino';
import { getEnv } from './env.js';
import { connectMongo } from './db.js';
import { getBullMQConnection } from './redisClient.js';
import { Actress, Match } from './models.js';

const log = pino({ name: 'writeback-worker' });

interface WritebackPayload {
  userId: string | null;
  sessionId: string | null;
  leftId: string;
  rightId: string;
  winnerId: string;
  leftRatingBefore: number;
  rightRatingBefore: number;
  leftRatingAfter: number;
  rightRatingAfter: number;
  leftRdAfter: number;
  rightRdAfter: number;
  leftVolAfter: number;
  rightVolAfter: number;
  formulaVersion: number;
  ts: string;
  _matchId: string;
}

async function processBatch(jobs: WritebackPayload[]): Promise<void> {
  const matchDocs = jobs.map((j) => ({
    _id: new Types.ObjectId(j._matchId),
    userId: j.userId ? new Types.ObjectId(j.userId.replace(/^s:/, '').slice(0, 24).padEnd(24, '0')) : null,
    sessionId: j.sessionId,
    leftId: new Types.ObjectId(j.leftId),
    rightId: new Types.ObjectId(j.rightId),
    winnerId: new Types.ObjectId(j.winnerId),
    leftRatingBefore: j.leftRatingBefore,
    rightRatingBefore: j.rightRatingBefore,
    leftRatingAfter: j.leftRatingAfter,
    rightRatingAfter: j.rightRatingAfter,
    formulaVersion: j.formulaVersion,
    ts: new Date(j.ts),
  }));
  await Match.insertMany(matchDocs, { ordered: false });

  const ops = jobs.flatMap((j) => {
    const winnerIsLeft = j.winnerId === j.leftId;
    return [
      {
        updateOne: {
          filter: { _id: new Types.ObjectId(j.leftId) },
          update: {
            $set: { rating: j.leftRatingAfter, rd: j.leftRdAfter, vol: j.leftVolAfter },
            $inc: {
              matchCount: 1,
              winCount: winnerIsLeft ? 1 : 0,
              lossCount: winnerIsLeft ? 0 : 1,
            },
          },
        },
      },
      {
        updateOne: {
          filter: { _id: new Types.ObjectId(j.rightId) },
          update: {
            $set: { rating: j.rightRatingAfter, rd: j.rightRdAfter, vol: j.rightVolAfter },
            $inc: {
              matchCount: 1,
              winCount: winnerIsLeft ? 0 : 1,
              lossCount: winnerIsLeft ? 1 : 0,
            },
          },
        },
      },
    ];
  });

  if (ops.length > 0) await Actress.bulkWrite(ops as never, { ordered: false });
}

async function main(): Promise<void> {
  const env = getEnv();
  await connectMongo();

  const worker = new Worker<WritebackPayload>(
    env.WRITEBACK_QUEUE_NAME,
    async (job) => processBatch([job.data]),
    {
      connection: getBullMQConnection(),
      prefix: env.BULLMQ_PREFIX,
      concurrency: env.WRITEBACK_CONCURRENCY,
    },
  );

  worker.on('failed', (job, err) => {
    log.error({ jobId: job?.id, err }, 'writeback failed');
  });

  for (const sig of ['SIGINT', 'SIGTERM'] as const) {
    process.on(sig, () => {
      log.info({ sig }, 'shutting down');
      void worker.close().then(() => process.exit(0));
    });
  }

  log.info({ queue: env.WRITEBACK_QUEUE_NAME }, 'writeback worker started');
}

void main();
