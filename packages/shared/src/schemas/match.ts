import { z } from 'zod';
import { ActressIdSchema, ActressPublicSchema } from './actress.js';

export const PairSchema = z.object({
  pairId: z.string(),
  left: ActressPublicSchema,
  right: ActressPublicSchema,
});

export const VoteRequestSchema = z.object({
  pairId: z.string(),
  leftId: ActressIdSchema,
  rightId: ActressIdSchema,
  winnerId: ActressIdSchema,
}).refine(
  (v) => v.winnerId === v.leftId || v.winnerId === v.rightId,
  { message: 'winnerId must equal leftId or rightId' },
);

export const VoteResponseSchema = z.object({
  ok: z.literal(true),
  leftRatingAfter: z.number(),
  rightRatingAfter: z.number(),
  next: PairSchema,
});

export const NextPairResponseSchema = PairSchema;

export type Pair = z.infer<typeof PairSchema>;
export type VoteRequest = z.infer<typeof VoteRequestSchema>;
export type VoteResponse = z.infer<typeof VoteResponseSchema>;
