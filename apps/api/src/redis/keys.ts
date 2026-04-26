export const K = {
  ratingsActive: () => 'ratings:active',
  actress: (id: string) => `actress:${id}`,
  actressBySlug: (slug: string) => `actress:slug:${slug}`,
  seen: (userId: string) => `seen:${userId}`,
  pairQueue: (userId: string) => `pair:queue:${userId}`,
  formulaCurrent: () => 'formula:current',
  formulaCurrentVersion: () => 'formula:current:version',
  leaderboardTop: () => 'leaderboard:top',
  leaderboardTrending1h: () => 'leaderboard:trending:1h',
  rlVote: (userId: string) => `rl:vote:${userId}`,
  rlIp: (ip: string) => `rl:ip:${ip}`,
  session: (token: string) => `session:${token}`,
  scrapeLock: (actressId: string) => `lock:scrape:${actressId}`,
  ratingLock: (actressId: string) => `lock:rating:${actressId}`,
} as const;

export const PUBSUB = {
  formulaChanged: 'pubsub:formula:changed',
  ratingUpdated: 'pubsub:rating:updated',
  actressReady: 'pubsub:actress:ready',
} as const;

export function pairToken(a: string, b: string): string {
  return a < b ? `${a}:${b}` : `${b}:${a}`;
}
