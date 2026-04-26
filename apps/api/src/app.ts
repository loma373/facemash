import Fastify, { type FastifyInstance } from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import sensible from '@fastify/sensible';
import rateLimit from '@fastify/rate-limit';
import { getEnv } from './env.js';
import mongoPlugin from './plugins/mongo.js';
import redisPlugin from './plugins/redis.js';
import bullmqPlugin from './plugins/bullmq.js';
import errorHandlerPlugin from './plugins/errorHandler.js';
import healthRoutes from './routes/health.js';
import matchRoutes from './routes/match.js';
import actressRoutes from './routes/actresses.js';
import leaderboardRoutes from './routes/leaderboard.js';
import formulaAdminRoutes from './routes/admin/formula.js';
import { startFormulaInvalidator } from './services/formulaService.js';

export async function buildApp(): Promise<FastifyInstance> {
  const env = getEnv();
  const app = Fastify({
    logger: {
      level: env.LOG_LEVEL,
      transport:
        env.NODE_ENV === 'development'
          ? { target: 'pino-pretty', options: { colorize: true, translateTime: 'HH:MM:ss.l' } }
          : undefined,
    },
  });

  await app.register(helmet, { contentSecurityPolicy: false });
  await app.register(cors, { origin: env.API_CORS_ORIGIN, credentials: true });
  await app.register(sensible);
  await app.register(rateLimit, {
    max: 200,
    timeWindow: '1 minute',
    redis: undefined,
  });

  await app.register(errorHandlerPlugin);
  await app.register(mongoPlugin);
  await app.register(redisPlugin);
  await app.register(bullmqPlugin);

  startFormulaInvalidator();

  await app.register(healthRoutes);
  await app.register(matchRoutes);
  await app.register(actressRoutes);
  await app.register(leaderboardRoutes);
  await app.register(formulaAdminRoutes);

  return app;
}
