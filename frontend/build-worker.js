import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";

const dist = new URL("./dist/", import.meta.url);
const assets = await readdir(new URL("assets/", dist));
const paths = ["/index.html", "/manifest.webmanifest", "/icon-192.png", "/icon-512.png",
  ...assets.sort().map(name => "/assets/" + name)];
const template = await readFile(new URL("./worker-template.js", import.meta.url), "utf8");
const hash = createHash("sha256").update(template);
for (const path of paths) hash.update(path).update(await readFile(new URL(path.slice(1), dist)));
const cacheName = "sigap-shell-" + hash.digest("hex").slice(0, 16);
await writeFile(new URL("sw.js", dist), template
  .replace("__SHELL_CACHE__", JSON.stringify(cacheName))
  .replace("__SHELL_FILES__", JSON.stringify(paths)));
