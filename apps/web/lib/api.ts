import { env } from './env';

export interface ActressPublicDto {
  id: string;
  slug: string;
  name: string;
  rating: number;
  imageUrl: string;
  imageVariants?: { sm: string; md: string; lg: string };
}

export interface PairDto {
  pairId: string;
  left: ActressPublicDto;
  right: ActressPublicDto;
}

export interface VoteRequestDto {
  pairId: string;
  leftId: string;
  rightId: string;
  winnerId: string;
}

export interface VoteResponseDto {
  ok: true;
  leftRatingAfter: number;
  rightRatingAfter: number;
  next: PairDto;
}

export async function fetchNextPair(sessionId: string): Promise<PairDto> {
  const res = await fetch(`${env.NEXT_PUBLIC_API_URL}/match/next`, {
    headers: { 'x-session-id': sessionId },
    cache: 'no-store',
  });
  if (!res.ok) throw new Error(`fetchNextPair failed: ${res.status}`);
  return (await res.json()) as PairDto;
}

export async function postVote(body: VoteRequestDto, sessionId: string): Promise<VoteResponseDto> {
  const res = await fetch(`${env.NEXT_PUBLIC_API_URL}/match`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-session-id': sessionId,
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`postVote failed: ${res.status}`);
  return (await res.json()) as VoteResponseDto;
}
