import { env } from '../../lib/env';

interface LeaderboardEntry {
  rank: number;
  id: string;
  slug: string;
  name: string;
  rating: number;
  imageUrl: string;
}

async function fetchLeaderboard(): Promise<LeaderboardEntry[]> {
  const res = await fetch(`${env.NEXT_PUBLIC_API_URL}/leaderboard?limit=100`, {
    next: { revalidate: 30 },
  });
  if (!res.ok) return [];
  const data = (await res.json()) as { entries: LeaderboardEntry[] };
  return data.entries ?? [];
}

export default async function Leaderboard() {
  const entries = await fetchLeaderboard();
  return (
    <main className="min-h-screen px-4 py-8 max-w-3xl mx-auto">
      <h1 className="text-2xl font-semibold mb-6">Top Rated</h1>
      <ol className="divide-y divide-zinc-800">
        {entries.map((e) => (
          <li key={e.id} className="flex items-center gap-4 py-3">
            <span className="text-zinc-500 w-8 text-right">#{e.rank}</span>
            {e.imageUrl ? (
              <img src={e.imageUrl} alt={e.name} className="w-12 h-12 rounded-full object-cover" />
            ) : (
              <div className="w-12 h-12 rounded-full bg-zinc-800" />
            )}
            <span className="flex-1">{e.name}</span>
            <span className="text-zinc-400 tabular-nums">{Math.round(e.rating)}</span>
          </li>
        ))}
      </ol>
    </main>
  );
}
