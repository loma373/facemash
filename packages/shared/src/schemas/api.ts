import { z } from 'zod';
import { ActressPublicSchema } from './actress.js';

export const HealthResponseSchema = z.object({
  ok: z.literal(true),
  service: z.string(),
  version: z.string(),
  uptimeSec: z.number(),
});

export const LeaderboardResponseSchema = z.object({
  entries: z.array(
    ActressPublicSchema.extend({
      rank: z.number().int().positive(),
    }),
  ),
});

export const ErrorResponseSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
  }),
});

export type HealthResponse = z.infer<typeof HealthResponseSchema>;
export type LeaderboardResponse = z.infer<typeof LeaderboardResponseSchema>;
