import { S3Client, GetObjectCommand, PutObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

const s3 = new S3Client({ region: process.env.S3_REGION ?? "eu-central-1" });
const Bucket = process.env.S3_BUCKET ?? "hireflow-media-prod";

export async function presignUpload(key: string, contentType: string): Promise<string> {
  return getSignedUrl(s3, new PutObjectCommand({ Bucket, Key: key, ContentType: contentType }), { expiresIn: 900 });
}

export async function getObjectStream(key: string, _opts?: { audioOnly?: boolean }): Promise<ReadableStream<Uint8Array>> {
  const out = await s3.send(new GetObjectCommand({ Bucket, Key: _opts?.audioOnly ? key.replace(/\.webm$/, ".audio.webm") : key }));
  return out.Body!.transformToWebStream();
}

/** Frames are extracted by the media worker on upload and stored as JPEGs next to the recording. */
export async function getFrameSamples(key: string, opts: { fps: number }): Promise<string[]> {
  const res = await fetch(`${process.env.MEDIA_WORKER_URL}/frames?key=${encodeURIComponent(key)}&fps=${opts.fps}`);
  if (!res.ok) throw new Error(`media worker ${res.status}`);
  return (await res.json()) as string[];
}

export async function deleteObject(key: string) {
  await s3.send(new DeleteObjectCommand({ Bucket, Key: key }));
}
