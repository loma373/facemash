import type { ImageCandidate } from './serpapi.js';

export async function searchImagesPlaywright(_query: string, _limit = 10): Promise<ImageCandidate[]> {
  // Fallback stub. Implement with playwright when SerpAPI is unavailable.
  // Kept as a thin module so it can be wired in later without restructuring.
  return [];
}
