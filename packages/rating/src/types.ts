export interface Rating {
  rating: number;
  rd: number;
  vol: number;
}

export interface MatchResult {
  winner: Rating;
  loser: Rating;
}

export interface RatingEngine {
  readonly name: 'glicko2' | 'elo';
  initial(): Rating;
  update(winner: Rating, loser: Rating, opts?: { winnerMatches?: number; loserMatches?: number }): MatchResult;
}
