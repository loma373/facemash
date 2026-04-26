import { z } from 'zod';

const EnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  LOG_LEVEL: z.string().default('info'),

  MONGODB_URI: z.string().min(1),
  MONGODB_DB: z.string().default('facesmash'),

  REDIS_URL: z.string().min(1),

  BULLMQ_PREFIX: z.string().default('facesmash'),
  SCRAPE_QUEUE_NAME: z.string().default('scrape'),
  WRITEBACK_QUEUE_NAME: z.string().default('rating-writeback'),
  SCRAPE_CONCURRENCY: z.coerce.number().default(4),
  WRITEBACK_CONCURRENCY: z.coerce.number().default(2),

  R2_ENDPOINT: z.string().default(''),
  R2_REGION: z.string().default('auto'),
  R2_BUCKET: z.string().default('facesmash-images'),
  R2_ACCESS_KEY_ID: z.string().default(''),
  R2_SECRET_ACCESS_KEY: z.string().default(''),
  R2_FORCE_PATH_STYLE: z.coerce.boolean().default(true),
  R2_PUBLIC_BASE_URL: z.string().default(''),

  SERPAPI_KEY: z.string().default(''),
  PLAYWRIGHT_HEADLESS: z.coerce.boolean().default(true),
  SCRAPE_USER_AGENT: z.string().default('Mozilla/5.0 (compatible; FacesmashBot/0.1)'),
  SCRAPE_RATE_LIMIT_PER_MIN: z.coerce.number().default(20),

  RATING_DEFAULT: z.coerce.number().default(1500),
  RATING_DEFAULT_RD: z.coerce.number().default(350),
  RATING_DEFAULT_VOLATILITY: z.coerce.number().default(0.06),
});

let cached: z.infer<typeof EnvSchema> | null = null;
export function getEnv(): z.infer<typeof EnvSchema> {
  if (cached) return cached;
  const parsed = EnvSchema.safeParse(process.env);
  if (!parsed.success) {
    console.error('Invalid environment:', parsed.error.flatten().fieldErrors);
    throw new Error('Invalid environment');
  }
  cached = parsed.data;
  return cached;
}
