import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const directory = process.env.SIGAP_DATA_DIR ? resolve(process.env.SIGAP_DATA_DIR) :
  fileURLToPath(new URL("../.sigap/", import.meta.url));

export async function read(key) {
  try {
    return JSON.parse(await readFile(resolve(directory, key), "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }
}

export async function save(key, record) {
  await mkdir(directory, { recursive: true, mode: 0o700 });
  const file = resolve(directory, key);
  const temp = file + "." + process.pid + ".tmp";
  await writeFile(temp, JSON.stringify(record), { mode: 0o600 });
  await rename(temp, file);
}
