import { cp } from "node:fs/promises";
import path from "node:path";

// The standalone server changes cwd. Share the same temporary directory as host workers.
process.env.UPLOAD_DIRECTORY = path.resolve(
  process.env.UPLOAD_DIRECTORY || "data/uploads",
);
process.env.HOSTNAME = process.env.APP_HOST || "127.0.0.1";
await Promise.all(
  ["public", ".next/static"].map((folder) =>
    cp(folder, path.join(".next/standalone", folder), { recursive: true }),
  ),
);
await import("../.next/standalone/server.js");
