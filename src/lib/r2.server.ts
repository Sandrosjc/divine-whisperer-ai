import {
  DeleteObjectCommand,
  HeadBucketCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

const env = process.env;

function getR2Config() {
  const accountId = env["R2_ACCOUNT_ID"];
  const accessKeyId = env["R2_ACCESS_KEY_ID"];
  const secretAccessKey = env["R2_SECRET_ACCESS_KEY"];
  const bucket = env["R2_BUCKET"];
  const publicUrl = env["R2_PUBLIC_URL"]?.replace(/\/+$/, "");

  if (!accountId || !accessKeyId || !secretAccessKey || !bucket || !publicUrl) {
    return null;
  }

  return { accountId, accessKeyId, secretAccessKey, bucket, publicUrl };
}

export function isR2Configured(): boolean {
  return getR2Config() !== null;
}

function getR2Client(): S3Client {
  const config = getR2Config();
  if (!config) throw new Error("Cloudflare R2 is not configured.");

  return new S3Client({
    region: "auto",
    endpoint: `https://${config.accountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey,
    },
  });
}

export async function uploadFileToR2(input: {
  key: string;
  body: PutObjectCommand["input"]["Body"];
  contentType: string;
}): Promise<string> {
  const config = getR2Config();
  if (!config) throw new Error("Cloudflare R2 is not configured.");

  await getR2Client().send(
    new PutObjectCommand({
      Bucket: config.bucket,
      Key: input.key,
      Body: input.body,
      ContentType: input.contentType,
    }),
  );

  return `${config.publicUrl}/${input.key.split("/").map(encodeURIComponent).join("/")}`;
}

export async function getPresignedUploadUrl(input: {
  key: string;
  contentType: string;
  expiresInSeconds?: number;
}): Promise<string> {
  const config = getR2Config();
  if (!config) throw new Error("Cloudflare R2 is not configured.");

  const expiresIn = Math.min(3600, Math.max(60, input.expiresInSeconds ?? 900));
  const command = new PutObjectCommand({
    Bucket: config.bucket,
    Key: input.key,
    ContentType: input.contentType,
  });

  return getSignedUrl(getR2Client(), command, { expiresIn });
}

export async function deleteFileFromR2(key: string): Promise<void> {
  const config = getR2Config();
  if (!config) throw new Error("Cloudflare R2 is not configured.");

  await getR2Client().send(
    new DeleteObjectCommand({ Bucket: config.bucket, Key: key }),
  );
}

export async function checkR2Bucket(): Promise<boolean> {
  const config = getR2Config();
  if (!config) return false;

  try {
    await getR2Client().send(new HeadBucketCommand({ Bucket: config.bucket }));
    return true;
  } catch {
    return false;
  }
}
