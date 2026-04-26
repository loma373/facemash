import type { FormulaParams } from '@facesmash/shared';
import type { Rating, RatingEngine, MatchResult } from './types.js';

export class EloEngine implements RatingEngine {
  readonly name = 'elo' as const;
  constructor(private readonly params: FormulaParams) {}

  initial(): Rating {
    return { rating: this.params.initial_rating, rd: 0, vol: 0 };
  }

  update(winner: Rating, loser: Rating, opts: { winnerMatches?: number; loserMatches?: number } = {}): MatchResult {
    const kWin = this.kFor(opts.winnerMatches ?? Number.POSITIVE_INFINITY);
    const kLose = this.kFor(opts.loserMatches ?? Number.POSITIVE_INFINITY);

    const expectedWin = 1 / (1 + Math.pow(10, (loser.rating - winner.rating) / 400));
    const expectedLose = 1 - expectedWin;

    const newWinner = clamp(winner.rating + kWin * (1 - expectedWin), this.params);
    const newLoser = clamp(loser.rating + kLose * (0 - expectedLose), this.params);

    return {
      winner: { rating: newWinner, rd: 0, vol: 0 },
      loser: { rating: newLoser, rd: 0, vol: 0 },
    };
  }

  private kFor(matchCount: number): number {
    if (matchCount < this.params.k_schedule.provisional_matches) {
      return this.params.k_schedule.provisional_k;
    }
    return this.params.k_factor;
  }
}

function clamp(rating: number, p: FormulaParams): number {
  return Math.max(p.min_rating, Math.min(p.max_rating, rating));
}
