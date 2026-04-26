import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { getEnv } from './env.js';

let client: S3Client | null = null;
function getClient(): S3Client {
  if (client) return client;
  const env = getEnv();
  client = new S3Client({
    region: env.R2_REGION,
    endpoint: env.R2_ENDPOINT || undefined,
    forcePathStyle: env.R2_FORCE_PATH_STYLE,
    credentials: env.R2_ACCESS_KEY_ID
      ? { accessKeyId: env.R2_ACCESS_KEY_ID, secretAccessKey: env.R2_SECRET_ACCESS_KEY }
      : undefined,
  });
  return client;
}

export async function putImage(key: string, body: Buffer, contentType = 'image/webp'): Promise<string> {
  const env = getEnv();
  await getClient().send(
    new PutObjectCommand({
      Bucket: env.R2_BUCKET,
      Key: key,
      Body: body,
      ContentType: contentType,
      CacheControl: 'public, max-age=31536000, immutable',
    }),
  );
  if (env.R2_PUBLIC_BASE_URL) return `${env.R2_PUBLIC_BASE_URL.replace(/\/$/, '')}/${key}`;
  return `${env.R2_ENDPOINT.replace(/\/$/, '')}/${env.R2_BUCKET}/${key}`;
}
