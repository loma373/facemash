'use client';
import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchNextPair, postVote, type PairDto } from '../lib/api';

export function PhotoPair() {
  const qc = useQueryClient();
  const sessionId = useSessionId();
  const [current, setCurrent] = useState<PairDto | null>(null);

  const { data: initial, isLoading, error } = useQuery({
    queryKey: ['pair', 'initial', sessionId],
    queryFn: () => fetchNextPair(sessionId!),
    enabled: !!sessionId,
  });

  useEffect(() => {
    if (initial && !current) setCurrent(initial);
  }, [initial, current]);

  const vote = useMutation({
    mutationFn: (winnerId: string) => {
      if (!current || !sessionId) throw new Error('no current pair');
      return postVote(
        {
          pairId: current.pairId,
          leftId: current.left.id,
          rightId: current.right.id,
          winnerId,
        },
        sessionId,
      );
    },
    onSuccess: (res) => {
      setCurrent(res.next);
      void qc.invalidateQueries({ queryKey: ['pair'] });
    },
  });

  useEffect(() => {
    if (!current || vote.isPending) return;
    const handler = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        vote.mutate(current.left.id);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        vote.mutate(current.right.id);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [current, vote]);

  if (!sessionId || isLoading) return <Skeleton />;
  if (error || !current) {
    return (
      <div className="text-zinc-400">
        Couldn’t load a pair. Make sure the API is running and there are at least 2 actresses with images.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full max-w-5xl">
      <PhotoCard
        actress={current.left}
        disabled={vote.isPending}
        onClick={() => vote.mutate(current.left.id)}
      />
      <PhotoCard
        actress={current.right}
        disabled={vote.isPending}
        onClick={() => vote.mutate(current.right.id)}
      />
    </div>
  );
}

function PhotoCard({
  actress,
  disabled,
  onClick,
}: {
  actress: PairDto['left'];
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="group relative aspect-[4/5] overflow-hidden rounded-2xl bg-panel border border-zinc-800 hover:border-accent transition-colors disabled:opacity-60"
    >
      {actress.imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={actress.imageUrl}
          alt={actress.name}
          className="w-full h-full object-cover"
          draggable={false}
        />
      ) : (
        <div className="w-full h-full bg-zinc-800" />
      )}
      <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-black/80 to-transparent text-left">
        <div className="text-lg font-medium">{actress.name}</div>
      </div>
    </button>
  );
}

function Skeleton() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full max-w-5xl">
      {[0, 1].map((i) => (
        <div key={i} className="aspect-[4/5] rounded-2xl bg-zinc-900 animate-pulse" />
      ))}
    </div>
  );
}

function useSessionId(): string | null {
  const ref = useRef<string | null>(null);
  const [id, setId] = useState<string | null>(null);
  useEffect(() => {
    if (ref.current) return;
    const stored = typeof window !== 'undefined' ? window.localStorage.getItem('facesmash_sid') : null;
    const sid = stored ?? crypto.randomUUID();
    if (!stored && typeof window !== 'undefined') window.localStorage.setItem('facesmash_sid', sid);
    ref.current = sid;
    setId(sid);
  }, []);
  return id;
}
