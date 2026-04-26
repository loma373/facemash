import { request } from 'undici';
import sharp from 'sharp';
import { searchImages, type ImageCandidate } from './providers/serpapi.js';
import { searchImagesPlaywright } from './providers/playwright.js';
import { getEnv } from './env.js';

const MAX_BYTES = 8 * 1024 * 1024;
const MIN_WIDTH = 320;

export interface ScrapedImage {
  buffer: Buffer;
  contentType: string;
  sourceUrl: string;
}

export async function findCandidates(query: string): Promise<ImageCandidate[]> {
  const env = getEnv();
  if (env.SERPAPI_KEY) return searchImages(query);
  return searchImagesPlaywright(query);
}

export async function downloadFirstUsable(candidates: ImageCandidate[]): Promise<ScrapedImage | null> {
  for (const c of candidates.slice(0, 3)) {
    try {
      const img = await tryDownload(c.url);
      if (img) return img;
    } catch {
      // try next
    }
  }
  return null;
}

async function tryDownload(url: string): Promise<ScrapedImage | null> {
  const env = getEnv();
  const ac = new AbortController();
  const timeout = setTimeout(() => ac.abort(), 10_000);
  try {
    const { statusCode, headers, body } = await request(url, {
      method: 'GET',
      headers: { 'user-agent': env.SCRAPE_USER_AGENT },
      signal: ac.signal,
      maxRedirections: 5,
    });
    if (statusCode >= 400) return null;
    const ct = String(headers['content-type'] ?? '');
    if (!ct.startsWith('image/')) return null;
    const chunks: Buffer[] = [];
    let total = 0;
    for await (const chunk of body) {
      const buf = chunk instanceof Buffer ? chunk : Buffer.from(chunk as Uint8Array);
      total += buf.length;
      if (total > MAX_BYTES) return null;
      chunks.push(buf);
    }
    const buffer = Buffer.concat(chunks);
    const meta = await sharp(buffer).metadata();
    if (!meta.width || meta.width < MIN_WIDTH) return null;
    return { buffer, contentType: ct, sourceUrl: url };
  } finally {
    clearTimeout(timeout);
  }
}

export async function makeVariants(buffer: Buffer): Promise<{ sm: Buffer; md: Buffer; lg: Buffer }> {
  const sizes = { sm: 320, md: 640, lg: 1080 } as const;
  const out: Record<keyof typeof sizes, Buffer> = { sm: Buffer.alloc(0), md: Buffer.alloc(0), lg: Buffer.alloc(0) };
  for (const [name, width] of Object.entries(sizes)) {
    out[name as keyof typeof sizes] = await sharp(buffer)
      .rotate()
      .resize({ width, fit: 'cover', position: 'attention' })
      .toFormat('webp', { quality: 82 })
      .toBuffer();
  }
  return out;
}
