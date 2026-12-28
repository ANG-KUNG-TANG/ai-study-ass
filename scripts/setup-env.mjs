import { randomBytes } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";

const docker = process.argv[2] === "docker";
const target = docker ? ".env.docker" : ".env.local";
const template = await readFile(
  docker ? "docker.env.example" : ".env.example",
  "utf8",
);
const content = template.replace(
  /^JWT_(?:ACCESS|REFRESH)_SECRET=$/gm,
  (line) => line + randomBytes(32).toString("hex"),
);
try {
  await writeFile(target, content, { flag: "wx", mode: 0o600 });
  console.log("Created " + target + " with unique local secrets.");
} catch (error) {
  if (error.code !== "EEXIST") throw error;
  console.log("Keeping existing " + target + ".");
}
