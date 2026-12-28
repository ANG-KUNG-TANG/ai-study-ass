import {
  access,
  mkdir,
  readFile,
  rename,
  rm,
  writeFile,
} from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { z } from "zod";
import { MAX_FILE_SIZE_BYTES } from "@/server/utils/constants";

// Uploads are runtime data. Never include temporary PDFs in deployment traces.
const directory =
  process.env.UPLOAD_DIRECTORY || path.join(process.cwd(), "data", "uploads");
function localPath(key: string) {
  return path.join(/*turbopackIgnore: true*/ directory, key);
}

const storageConfig = z.object({
  UPLOAD_STORAGE: z.enum(["local", "s3"]).default("local"),
  S3_BUCKET: z.string().trim().optional(),
  S3_REGION: z.string().trim().optional(),
  S3_ENDPOINT: z.string().trim().optional(),
});

function createStore() {
  const config = storageConfig.parse(process.env);
  if (config.UPLOAD_STORAGE === "local") return null;
  if (!config.S3_BUCKET || !config.S3_REGION)
    throw new Error("S3_BUCKET and S3_REGION are required for S3 uploads");
  const endpoint = config.S3_ENDPOINT || undefined;
  if (endpoint && new URL(endpoint).protocol !== "https:")
    throw new Error("S3_ENDPOINT must use HTTPS");
  return {
    bucket: config.S3_BUCKET,
    client: new S3Client({
      region: config.S3_REGION,
      endpoint,
      forcePathStyle: Boolean(endpoint),
      maxAttempts: 3,
      requestChecksumCalculation: "WHEN_REQUIRED",
    }),
  };
}

let store: ReturnType<typeof createStore> | undefined;
function location(key: string) {
  if (!/^[a-zA-Z0-9_-]+\.pdf$/.test(key))
    throw new Error("Invalid upload storage key");
  if (store === undefined) store = createStore();
  return store
    ? {
        client: store.client,
        object: { Bucket: store.bucket, Key: "uploads/" + key },
      }
    : null;
}

export async function saveTemporaryUpload(
  noteId: string,
  buffer: Buffer,
): Promise<string> {
  if (!buffer.length || buffer.length > MAX_FILE_SIZE_BYTES)
    throw new Error("Invalid upload size");
  const key = noteId + "-" + randomUUID() + ".pdf";
  const target = location(key);
  if (target) {
    await target.client.send(
      new PutObjectCommand({
        ...target.object,
        Body: buffer,
        ContentType: "application/pdf",
        CacheControl: "no-store",
      }),
    );
  } else {
    await mkdir(directory, { recursive: true });
    const file = localPath(key);
    const temporary = file + ".tmp";
    try {
      await writeFile(temporary, buffer, { mode: 0o600, flag: "wx" });
      await rename(temporary, file);
    } catch (error) {
      await rm(temporary, { force: true }).catch(() => {});
      throw error;
    }
  }
  return key;
}

export async function readTemporaryUpload(key: string): Promise<Buffer> {
  const target = location(key);
  let buffer: Buffer;
  if (target) {
    const { Body, ContentLength } = await target.client.send(
      new GetObjectCommand(target.object),
    );
    if (!Body) throw new Error("Missing upload body");
    if (ContentLength === undefined || ContentLength > MAX_FILE_SIZE_BYTES) {
      if ("destroy" in Body) Body.destroy();
      throw new Error("Invalid stored upload size");
    }
    buffer = Buffer.from(await Body.transformToByteArray());
  } else {
    buffer = await readFile(/*turbopackIgnore: true*/ localPath(key));
  }
  if (!buffer.length) throw new Error("Stored upload is empty");
  return buffer;
}

export async function deleteTemporaryUpload(key: string): Promise<void> {
  const target = location(key);
  if (target) await target.client.send(new DeleteObjectCommand(target.object));
  else await rm(localPath(key), { force: true });
}

export async function temporaryUploadExists(key: string): Promise<boolean> {
  const target = location(key);
  try {
    if (target) await target.client.send(new HeadObjectCommand(target.object));
    else await access(/*turbopackIgnore: true*/ localPath(key));
    return true;
  } catch (error) {
    const cause = error as {
      code?: string;
      $metadata?: { httpStatusCode?: number };
    };
    if (cause.code === "ENOENT" || cause.$metadata?.httpStatusCode === 404)
      return false;
    throw error;
  }
}
