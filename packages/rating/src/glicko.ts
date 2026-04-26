import type { FormulaParams } from '@facesmash/shared';
import type { Rating, RatingEngine, MatchResult } from './types.js';

const SCALE = 173.7178;

export class Glicko2Engine implements RatingEngine {
  readonly name = 'glicko2' as const;
  constructor(private readonly params: FormulaParams) {}

  initial(): Rating {
    return {
      rating: this.params.initial_rating,
      rd: this.params.initial_rd,
      vol: this.params.initial_vol,
    };
  }

  update(winner: Rating, loser: Rating): MatchResult {
    return {
      winner: this.singleUpdate(winner, loser, 1),
      loser: this.singleUpdate(loser, winner, 0),
    };
  }

  private singleUpdate(self: Rating, opp: Rating, score: 0 | 1): Rating {
    const tau = this.params.glicko_tau;
    const mu = (self.rating - 1500) / SCALE;
    const phi = self.rd / SCALE;
    const sigma = self.vol;

    const oppMu = (opp.rating - 1500) / SCALE;
    const oppPhi = opp.rd / SCALE;

    const g = 1 / Math.sqrt(1 + (3 * oppPhi * oppPhi) / (Math.PI * Math.PI));
    const E = 1 / (1 + Math.exp(-g * (mu - oppMu)));

    const v = 1 / (g * g * E * (1 - E));
    const delta = v * g * (score - E);

    const a = Math.log(sigma * sigma);
    const phi2 = phi * phi;
    const tau2 = tau * tau;
    const f = (x: number): number => {
      const ex = Math.exp(x);
      const num = ex * (delta * delta - phi2 - v - ex);
      const den = 2 * (phi2 + v + ex) * (phi2 + v + ex);
      return num / den - (x - a) / tau2;
    };

    let A = a;
    let B: number;
    if (delta * delta > phi2 + v) {
      B = Math.log(delta * delta - phi2 - v);
    } else {
      let k = 1;
      while (f(a - k * tau) < 0) k += 1;
      B = a - k * tau;
    }
    let fA = f(A);
    let fB = f(B);
    const eps = 1e-6;
    let iter = 0;
    while (Math.abs(B - A) > eps && iter < 100) {
      const C = A + ((A - B) * fA) / (fB - fA);
      const fC = f(C);
      if (fC * fB <= 0) {
        A = B;
        fA = fB;
      } else {
        fA = fA / 2;
      }
      B = C;
      fB = fC;
      iter += 1;
    }
    const newSigma = Math.exp(A / 2);

    const phiStar = Math.sqrt(phi2 + newSigma * newSigma);
    const newPhi = 1 / Math.sqrt(1 / (phiStar * phiStar) + 1 / v);
    const newMu = mu + newPhi * newPhi * g * (score - E);

    const newRating = clamp(newMu * SCALE + 1500, this.params);
    const newRd = Math.max(30, Math.min(350, newPhi * SCALE));

    return { rating: newRating, rd: newRd, vol: newSigma };
  }
}

function clamp(rating: number, p: FormulaParams): number {
  return Math.max(p.min_rating, Math.min(p.max_rating, rating));
}
