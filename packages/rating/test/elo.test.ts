import { describe, it, expect } from 'vitest';
import { EloEngine } from '../src/elo.js';
import { FormulaParamsSchema } from '@facesmash/shared';

const params = FormulaParamsSchema.parse({});

describe('EloEngine', () => {
  it('equal ratings: winner gains exactly K/2 (rounded)', () => {
    const engine = new EloEngine(params);
    const a = { rating: 1500, rd: 0, vol: 0 };
    const b = { rating: 1500, rd: 0, vol: 0 };
    const { winner, loser } = engine.update(a, b);
    expect(winner.rating).toBeCloseTo(1516, 0);
    expect(loser.rating).toBeCloseTo(1484, 0);
  });

  it('underdog upset: bigger swing', () => {
    const engine = new EloEngine(params);
    const winner = { rating: 1300, rd: 0, vol: 0 };
    const loser = { rating: 1700, rd: 0, vol: 0 };
    const result = engine.update(winner, loser);
    expect(result.winner.rating).toBeGreaterThan(1320);
    expect(result.loser.rating).toBeLessThan(1680);
  });

  it('clamps to min/max', () => {
    const engine = new EloEngine(params);
    const winner = { rating: 3990, rd: 0, vol: 0 };
    const loser = { rating: 200, rd: 0, vol: 0 };
    const result = engine.update(winner, loser);
    expect(result.winner.rating).toBeLessThanOrEqual(params.max_rating);
    expect(result.loser.rating).toBeGreaterThanOrEqual(params.min_rating);
  });

  it('uses provisional K for new players', () => {
    const engine = new EloEngine(params);
    const a = { rating: 1500, rd: 0, vol: 0 };
    const b = { rating: 1500, rd: 0, vol: 0 };
    const provisional = engine.update(a, b, { winnerMatches: 0, loserMatches: 0 });
    const seasoned = engine.update(a, b, { winnerMatches: 100, loserMatches: 100 });
    expect(provisional.winner.rating - 1500).toBeGreaterThan(seasoned.winner.rating - 1500);
  });
});
