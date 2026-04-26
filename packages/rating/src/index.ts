import type { FormulaConfig } from '@facesmash/shared';
import { Glicko2Engine } from './glicko.js';
import { EloEngine } from './elo.js';
import type { RatingEngine } from './types.js';

export * from './types.js';
export { Glicko2Engine } from './glicko.js';
export { EloEngine } from './elo.js';

export function createEngine(cfg: Pick<FormulaConfig, 'algorithm' | 'params'>): RatingEngine {
  switch (cfg.algorithm) {
    case 'glicko2':
      return new Glicko2Engine(cfg.params);
    case 'elo':
      return new EloEngine(cfg.params);
  }
}
