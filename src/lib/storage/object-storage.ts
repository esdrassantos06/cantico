import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { parseServerEnv } from "@/lib/env";

export function isObjectStorageConfigured(): boolean {
  const env = parseServerEnv();
  return Boolean(
    env.S3_ENDPOINT &&
      env.S3_ACCESS_KEY_ID &&
      env.S3_SECRET_ACCESS_KEY &&
      env.S3_BUCKET,
  );
}

function getClient(): S3Client {
  const env = parseServerEnv();
  if (
    !env.S3_ENDPOINT ||
    !env.S3_ACCESS_KEY_ID ||
    !env.S3_SECRET_ACCESS_KEY ||
    !env.S3_BUCKET
  ) {
    throw new Error("Armazenamento de imagens não configurado.");
  }
  return new S3Client({
    region: env.S3_REGION,
    endpoint: env.S3_ENDPOINT,
    forcePathStyle: true,
    credentials: {
      accessKeyId: env.S3_ACCESS_KEY_ID,
      secretAccessKey: env.S3_SECRET_ACCESS_KEY,
    },
  });
}

export function mediaUrlForKey(key: string): string {
  return `/api/media/${key}`;
}

export function keyFromMediaUrl(url: string | null): string | null {
  if (!url?.startsWith("/api/media/")) return null;
  const key = url.slice("/api/media/".length);
  return key || null;
}

export async function uploadPublicObject(input: {
  key: string;
  body: Uint8Array;
  contentType: string;
}): Promise<string> {
  const env = parseServerEnv();
  const client = getClient();
  await client.send(
    new PutObjectCommand({
      Bucket: env.S3_BUCKET,
      Key: input.key,
      Body: input.body,
      ContentType: input.contentType,
      CacheControl: "public, max-age=31536000, immutable",
    }),
  );
  return mediaUrlForKey(input.key);
}

export async function deletePublicObjectByUrl(url: string | null): Promise<void> {
  const key = keyFromMediaUrl(url);
  if (!key) return;
  const env = parseServerEnv();
  try {
    const client = getClient();
    await client.send(
      new DeleteObjectCommand({ Bucket: env.S3_BUCKET, Key: key }),
    );
  } catch {
    // Limpeza best-effort do objeto antigo.
  }
}

export async function getPublicObject(key: string) {
  const env = parseServerEnv();
  const client = getClient();
  const response = await client.send(
    new GetObjectCommand({ Bucket: env.S3_BUCKET, Key: key }),
  );
  return response;
}
