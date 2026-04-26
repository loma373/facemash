import { z } from 'zod';

export const FormulaParamsSchema = z.object({
  initial_rating: z.number().default(1500),
  initial_rd: z.number().default(350),
  initial_vol: z.number().default(0.06),
  k_factor: z.number().default(32),
  k_schedule: z
    .object({
      provisional_matches: z.number().int().default(30),
      provisional_k: z.number().default(64),
    })
    .default({ provisional_matches: 30, provisional_k: 64 }),
  glicko_tau: z.number().default(0.5),
  min_rating: z.number().default(100),
  max_rating: z.number().default(4000),
  pair_delta_initial: z.number().default(25),
  pair_delta_max: z.number().default(400),
  pair_delta_growth: z.number().default(1.5),
  decay_per_day: z.number().default(0),
});

export const FormulaConfigSchema = z.object({
  version: z.number().int(),
  algorithm: z.enum(['glicko2', 'elo']),
  params: FormulaParamsSchema,
  active: z.boolean(),
  notes: z.string().optional(),
  createdBy: z.string().optional(),
  createdAt: z.string().datetime(),
});

export const FormulaUpdateSchema = z.object({
  algorithm: z.enum(['glicko2', 'elo']),
  params: FormulaParamsSchema.partial(),
  notes: z.string().optional(),
});

export type FormulaParams = z.infer<typeof FormulaParamsSchema>;
export type FormulaConfig = z.infer<typeof FormulaConfigSchema>;
export type FormulaUpdate = z.infer<typeof FormulaUpdateSchema>;
