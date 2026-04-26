import { PhotoPair } from '../components/PhotoPair';
import Link from 'next/link';

export default function Home() {
  return (
    <main className="min-h-screen flex flex-col items-center px-4 py-8">
      <header className="w-full max-w-5xl flex items-center justify-between mb-6">
        <h1 className="text-2xl font-semibold tracking-tight">Facesmash</h1>
        <Link href="/leaderboard" className="text-sm text-zinc-400 hover:text-white">
          Leaderboard →
        </Link>
      </header>
      <p className="text-zinc-400 text-sm mb-6">
        Click the one you think is hotter — or press <kbd className="px-1.5 py-0.5 rounded bg-zinc-800 text-xs">←</kbd> /{' '}
        <kbd className="px-1.5 py-0.5 rounded bg-zinc-800 text-xs">→</kbd>.
      </p>
      <PhotoPair />
    </main>
  );
}
