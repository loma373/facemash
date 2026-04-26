import { z } from 'zod';

export const ActressIdSchema = z.string().regex(/^[a-f0-9]{24}$/, 'invalid ObjectId');

export const ImageVariantsSchema = z.object({
  sm: z.string().url(),
  md: z.string().url(),
  lg: z.string().url(),
});

export const ActressPublicSchema = z.object({
  id: ActressIdSchema,
  slug: z.string(),
  name: z.string(),
  rating: z.number(),
  imageUrl: z.string().url(),
  imageVariants: ImageVariantsSchema.optional(),
});

export const ActressFullSchema = ActressPublicSchema.extend({
  rd: z.number(),
  vol: z.number(),
  matchCount: z.number().int().nonnegative(),
  winCount: z.number().int().nonnegative(),
  lossCount: z.number().int().nonnegative(),
  imageSourceUrl: z.string().url().optional(),
  imageReady: z.boolean(),
  active: z.boolean(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export const SeedRequestSchema = z.object({
  names: z.array(z.string().min(1)).min(1).max(1000),
});

export type ActressId = z.infer<typeof ActressIdSchema>;
export type ActressPublic = z.infer<typeof ActressPublicSchema>;
export type ActressFull = z.infer<typeof ActressFullSchema>;
export type ImageVariants = z.infer<typeof ImageVariantsSchema>;
export type SeedRequest = z.infer<typeof SeedRequestSchema>;
