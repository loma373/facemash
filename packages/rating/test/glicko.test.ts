import { describe, it, expect } from 'vitest';
import { Glicko2Engine } from '../src/glicko.js';
import { FormulaParamsSchema } from '@facesmash/shared';

const params = FormulaParamsSchema.parse({});

describe('Glicko2Engine', () => {
  it('winner gains, loser loses', () => {
    const engine = new Glicko2Engine(params);
    const a = engine.initial();
    const b = engine.initial();
    const { winner, loser } = engine.update(a, b);
    expect(winner.rating).toBeGreaterThan(a.rating);
    expect(loser.rating).toBeLessThan(b.rating);
  });

  it('rating deviation shrinks after a match', () => {
    const engine = new Glicko2Engine(params);
    const a = engine.initial();
    const b = engine.initial();
    const { winner } = engine.update(a, b);
    expect(winner.rd).toBeLessThan(a.rd);
  });

  it('underdog win produces larger rating change than expected win', () => {
    const engine = new Glicko2Engine(params);
    const expectedWinner = { rating: 1700, rd: 200, vol: 0.06 };
    const expectedLoser = { rating: 1300, rd: 200, vol: 0.06 };
    const upsetWinner = { rating: 1300, rd: 200, vol: 0.06 };
    const upsetLoser = { rating: 1700, rd: 200, vol: 0.06 };

    const expected = engine.update(expectedWinner, expectedLoser);
    const upset = engine.update(upsetWinner, upsetLoser);

    expect(upset.winner.rating - 1300).toBeGreaterThan(expected.winner.rating - 1700);
  });
});
