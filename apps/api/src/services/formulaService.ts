import NodeCache from 'node-cache';
import { FormulaParamsSchema, type FormulaConfig, type FormulaParams } from '@facesmash/shared';
import { FormulaConfigModel } from '../db/models/formulaConfig.js';
import { getRedis, getRedisSubscriber } from '../redis/client.js';
import { K, PUBSUB } from '../redis/keys.js';

const procCache = new NodeCache({ stdTTL: 5, checkperiod: 5, useClones: false });
const KEY = 'formula:current';

let subscribed = false;

export async function getActiveFormula(): Promise<FormulaConfig> {
  const cached = procCache.get<FormulaConfig>(KEY);
  if (cached) return cached;

  const redis = getRedis();
  const fromRedis = await redis.get(K.formulaCurrent());
  if (fromRedis) {
    const parsed = JSON.parse(fromRedis) as FormulaConfig;
    procCache.set(KEY, parsed);
    return parsed;
  }

  const fromMongo = await FormulaConfigModel.findOne({ active: true }).sort({ version: -1 }).lean();
  if (!fromMongo) {
    const seed = await seedDefaultFormula();
    await redis.set(K.formulaCurrent(), JSON.stringify(seed), 'EX', 60);
    procCache.set(KEY, seed);
    return seed;
  }

  const config: FormulaConfig = {
    version: fromMongo.version,
    algorithm: fromMongo.algorithm as 'glicko2' | 'elo',
    params: FormulaParamsSchema.parse(fromMongo.params),
    active: fromMongo.active,
    notes: fromMongo.notes ?? undefined,
    createdBy: fromMongo.createdBy ?? undefined,
    createdAt: new Date(fromMongo.createdAt).toISOString(),
  };
  await redis.set(K.formulaCurrent(), JSON.stringify(config), 'EX', 60);
  procCache.set(KEY, config);
  return config;
}

export async function updateFormula(input: {
  algorithm: 'glicko2' | 'elo';
  params: Partial<FormulaParams>;
  notes?: string;
  createdBy?: string;
}): Promise<FormulaConfig> {
  const last = await FormulaConfigModel.findOne().sort({ version: -1 }).lean();
  const nextVersion = (last?.version ?? 0) + 1;
  const fullParams = FormulaParamsSchema.parse({ ...(last?.params ?? {}), ...input.params });

  await FormulaConfigModel.updateMany({ active: true }, { $set: { active: false } });
  await FormulaConfigModel.create({
    version: nextVersion,
    algorithm: input.algorithm,
    params: fullParams,
    active: true,
    notes: input.notes ?? null,
    createdBy: input.createdBy ?? null,
    createdAt: new Date(),
  });

  const config: FormulaConfig = {
    version: nextVersion,
    algorithm: input.algorithm,
    params: fullParams,
    active: true,
    notes: input.notes,
    createdBy: input.createdBy,
    createdAt: new Date().toISOString(),
  };

  const redis = getRedis();
  await redis.set(K.formulaCurrent(), JSON.stringify(config), 'EX', 60);
  await redis.publish(PUBSUB.formulaChanged, String(nextVersion));
  procCache.del(KEY);
  return config;
}

export function startFormulaInvalidator(): void {
  if (subscribed) return;
  subscribed = true;
  const sub = getRedisSubscriber();
  void sub.subscribe(PUBSUB.formulaChanged);
  sub.on('message', (channel) => {
    if (channel === PUBSUB.formulaChanged) procCache.del(KEY);
  });
}

async function seedDefaultFormula(): Promise<FormulaConfig> {
  const params = FormulaParamsSchema.parse({});
  const doc = await FormulaConfigModel.create({
    version: 1,
    algorithm: 'glicko2',
    params,
    active: true,
    createdBy: 'system',
    createdAt: new Date(),
  });
  return {
    version: doc.version,
    algorithm: 'glicko2',
    params,
    active: true,
    createdAt: new Date(doc.createdAt).toISOString(),
  };
}
