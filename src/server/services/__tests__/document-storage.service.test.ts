import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

const send = jest.fn();
jest.mock("@aws-sdk/client-s3", () => ({
  S3Client: jest.fn(() => ({ send })),
  ...Object.fromEntries(
    ["Put", "Get", "Head", "Delete"].map((op) => [
      op + "ObjectCommand",
      jest.fn((input) => ({ op, input })),
    ]),
  ),
}));

const original = process.env;
let dir: string;

beforeEach(async () => {
  jest.resetModules();
  send.mockReset();
  dir = await mkdtemp(path.join(tmpdir(), "study-"));
  process.env = { ...original, UPLOAD_DIRECTORY: dir, UPLOAD_STORAGE: "local" };
});
afterEach(async () => {
  process.env = original;
  await rm(dir, { force: true, recursive: true });
});

it("saves, reads and removes a local PDF without leaving a staging file", async () => {
  const storage = await import("../document-storage.service");
  const pdf = Buffer.from("%PDF-1.7");
  const key = await storage.saveTemporaryUpload("note-1", pdf);
  expect(await readdir(dir)).toEqual([key]);
  expect(await storage.temporaryUploadExists(key)).toBe(true);
  expect(await storage.readTemporaryUpload(key)).toEqual(pdf);
  await storage.deleteTemporaryUpload(key);
  await storage.deleteTemporaryUpload(key);
  expect(await storage.temporaryUploadExists(key)).toBe(false);
  await expect(storage.readTemporaryUpload("../file.pdf")).rejects.toThrow(
    "Invalid",
  );
  await expect(storage.saveTemporaryUpload("../unsafe", pdf)).rejects.toThrow(
    "Invalid",
  );
  expect(await readdir(dir)).toEqual([]);
});

it("shares one private object key across web and worker operations", async () => {
  Object.assign(process.env, {
    UPLOAD_STORAGE: "s3",
    S3_REGION: "auto",
    S3_BUCKET: "example",
    S3_ENDPOINT: "https://objects.example.org",
  });
  const storage = await import("../document-storage.service");
  const pdf = Buffer.from("pdf contents");
  const key = await storage.saveTemporaryUpload("note-2", pdf);
  const object = { Bucket: "example", Key: "uploads/" + key };
  expect(send).toHaveBeenCalledWith({
    op: "Put",
    input: {
      ...object,
      Body: pdf,
      ContentType: "application/pdf",
      CacheControl: "no-store",
    },
  });
  send.mockResolvedValueOnce({
    Body: { transformToByteArray: async () => pdf },
    ContentLength: pdf.length,
  });
  expect(await storage.readTemporaryUpload(key)).toEqual(pdf);
  expect(send).toHaveBeenLastCalledWith({ op: "Get", input: object });
  send.mockRejectedValueOnce({ $metadata: { httpStatusCode: 404 } });
  expect(await storage.temporaryUploadExists(key)).toBe(false);
  send.mockRejectedValueOnce(new Error("Access denied"));
  await expect(storage.temporaryUploadExists(key)).rejects.toThrow(
    "Access denied",
  );
  await storage.deleteTemporaryUpload(key);
  expect(send).toHaveBeenLastCalledWith({ op: "Delete", input: object });
  expect(await readdir(dir)).toEqual([]);
});

it("fails closed when the bucket is missing", async () => {
  Object.assign(process.env, { UPLOAD_STORAGE: "s3", S3_BUCKET: "" });
  const storage = await import("../document-storage.service");
  await expect(
    storage.saveTemporaryUpload("note", Buffer.from("pdf")),
  ).rejects.toThrow("S3_BUCKET");
  expect(send).not.toHaveBeenCalled();
  expect(await readdir(dir)).toEqual([]);
});
