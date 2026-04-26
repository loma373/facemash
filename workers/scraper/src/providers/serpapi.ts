import { getJson } from 'serpapi';
import { getEnv } from '../env.js';

export interface ImageCandidate {
  url: string;
  title?: string;
  source?: string;
}

export async function searchImages(query: string, limit = 10): Promise<ImageCandidate[]> {
  const env = getEnv();
  if (!env.SERPAPI_KEY) return [];
  const res = (await getJson({
    engine: 'google_images',
    q: query,
    api_key: env.SERPAPI_KEY,
    num: limit,
    safe: 'active',
  })) as {
    images_results?: Array<{ original?: string; thumbnail?: string; title?: string; source?: string }>;
    error?: string;
  };
  if (res.error) {
    throw new Error(`SerpAPI error: ${res.error}`);
  }
  const items = res.images_results ?? [];
  const out: ImageCandidate[] = [];
  for (const it of items) {
    const url = it.original ?? it.thumbnail;
    if (!url) continue;
    const candidate: ImageCandidate = { url };
    if (it.title) candidate.title = it.title;
    if (it.source) candidate.source = it.source;
    out.push(candidate);
    if (out.length >= limit) break;
  }
  return out;
}
