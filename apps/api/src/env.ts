import { z } from 'zod';

const EnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  LOG_LEVEL: z.string().default('info'),

  API_PORT: z.coerce.number().int().positive().default(4000),
  API_HOST: z.string().default('0.0.0.0'),
  API_CORS_ORIGIN: z.string().default('http://localhost:3000'),

  MONGODB_URI: z.string().min(1),
  MONGODB_DB: z.string().default('facesmash'),

  REDIS_URL: z.string().min(1),

  BULLMQ_PREFIX: z.string().default('facesmash'),
  SCRAPE_QUEUE_NAME: z.string().default('scrape'),
  WRITEBACK_QUEUE_NAME: z.string().default('rating-writeback'),

  PAIR_WINDOW: z.coerce.number().default(25),
  PAIR_WINDOW_MAX: z.coerce.number().default(400),
  PAIR_WINDOW_GROWTH: z.coerce.number().default(1.5),
  PAIR_RECENT_TTL_SEC: z.coerce.number().default(86400),

  RATING_DEFAULT: z.coerce.number().default(1500),
  RATING_DEFAULT_RD: z.coerce.number().default(350),
  RATING_DEFAULT_VOLATILITY: z.coerce.number().default(0.06),

  SESSION_SECRET: z.string().min(16).default('change-me-32-bytes-min-xxxxxxxxxxxxxxxxxxxxxx'),
  ADMIN_API_KEY: z.string().min(1).default('123456789901234'),
});

export type Env = z.infer<typeof EnvSchema>;

let cached: Env | null = null;
export function getEnv(): Env {
  if (cached) return cached;
  const parsed = EnvSchema.safeParse(process.env);
  if (!parsed.success) {
    console.error('Invalid environment:', parsed.error.flatten().fieldErrors);
    throw new Error('Invalid environment');
  }
  cached = parsed.data;
  return cached;
}
