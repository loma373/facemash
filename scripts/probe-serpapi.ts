import 'dotenv/config';
import { getJson } from 'serpapi';

async function main() {
  const key = process.env.SERPAPI_KEY!;
  console.log('Key length:', key.length, 'starts with:', key.slice(0, 4));
  const res = (await getJson({
    engine: 'google_images',
    q: 'Scarlett Johansson',
    api_key: key,
    num: 5,
  })) as Record<string, unknown>;
  console.log('Top-level keys:', Object.keys(res));
  const search_metadata = res['search_metadata'];
  const error = res['error'];
  const images_results = res['images_results'];
  console.log('search_metadata:', search_metadata);
  console.log('error:', error);
  console.log('images_results length:', Array.isArray(images_results) ? images_results.length : 'n/a');
  if (Array.isArray(images_results)) {
    const first = images_results[0] as Record<string, unknown>;
    console.log('first result keys:', Object.keys(first));
    console.log('original:', first['original']);
    console.log('thumbnail:', first['thumbnail']);
    const withOriginal = images_results.filter((r) => (r as Record<string, unknown>)['original']);
    console.log('# results with original:', withOriginal.length, '/', images_results.length);
  }
}
main().catch((e) => {
  console.error('FAIL', e);
  process.exit(1);
});
