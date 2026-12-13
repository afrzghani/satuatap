import * as webpush from "web-push";
import { createHash } from "node:crypto";
import { read, save } from "./storage.js";
import { currentCatalog } from "./volcano.js";
import { loadFeed } from "./monitor.js";
import { levelLabel } from "../frontend/src/level.js";

let keyPromise;
function keys() {
  keyPromise ??= (async () => {
    const stored = await read("push-keys");
    if (stored) return stored;
    const pair = webpush.generateVAPIDKeys();
    await save("push-keys", pair);
    return pair;
  })().catch(err => { keyPromise = null; throw err; });
  return keyPromise;
}

let queue = Promise.resolve();
function changeRecords(fn) {
  const work = queue.then(async () => {
    const records = await read("push-subscriptions") || {};
    await fn(records);
    await save("push-subscriptions", records);
  });
  queue = work.catch(() => {});
  return work;
}

export function validSubscription(sub) {
  try {
    const u = new URL(sub.endpoint);
    return u.protocol === "https:" && !u.port && !u.username && !u.password &&
      /^(fcm\.googleapis\.com|(?:[a-z0-9-]+\.)*push\.services\.mozilla\.com|(?:[a-z0-9-]+\.)*notify\.windows\.com|(?:[a-z0-9-]+\.)*push\.apple\.com)$/.test(u.hostname) &&
      /^B[A-Za-z0-9_-]{86}$/.test(sub.keys.p256dh) && /^[A-Za-z0-9_-]{22}$/.test(sub.keys.auth);
  } catch { return false; }
}

export function notificationRoutes(app) {
  app.get("/api/notifications/key", async (_req, res) => res.json({ key: (await keys()).publicKey }));
  app.post("/api/notifications", async (req, res) => {
    const { device, code, subscription } = req.body ?? {};
    if (!req.is("application/json") || !/^[a-f0-9-]{36}$/i.test(device ?? "")) return res.sendStatus(400);
    const id = createHash("sha256").update(device).digest("hex");
    if (code === null) {
      await changeRecords(records => { delete records[id]; });
      return res.sendStatus(204);
    }
    if (!/^[a-z0-9_-]{1,24}$/i.test(code ?? "") || !validSubscription(subscription)) return res.sendStatus(400);
    const catalog = await currentCatalog();
    const row = catalog?.value.find(r => r.ga_code === code);
    if (!row) return res.status(503).json({ error: "Katalog gunung belum tersedia. Coba lagi nanti." });
    await changeRecords(records => {
      if (!records[id] && Object.keys(records).length >= 500) throw Object.assign(new Error(), { status: 503 });
      records[id] = { code, name: row.ga_nama_gapi, subscription, status: row.ga_status,
        since: new Date().toISOString(), revision: crypto.randomUUID() };
    });
    return res.sendStatus(204);
  });
}

export function changesFor(record, catalog, eruptions) {
  const current = !catalog?.stale && catalog?.value.find(r => r.ga_code === record.code);
  const status = current?.ga_status ?? record.status;
  const latest = !eruptions?.stale && eruptions?.value.find(r => r.code === record.code && r.date > record.since);
  const messages = [];
  if (status != null && record.status != null && status !== record.status) messages.push("Tingkat aktivitas menurut PVMBG: " + (levelLabel(status) ?? status) + ".");
  if (latest) messages.push("Ada laporan letusan baru dari PVMBG.");
  return { messages, status, since: latest?.date || record.since };
}

let running = false;
async function deliver() {
  if (running) return;
  running = true;
  try {
    const records = await read("push-subscriptions");
    if (!records || !Object.keys(records).length) return;
    const [catalog, eruptions, pair] = await Promise.all([currentCatalog(), loadFeed("letusan"), keys()]);
    for (const [id, record] of Object.entries(records)) {
      const change = changesFor(record, catalog, eruptions);
      if (!change.messages.length) continue;
      try {
        await webpush.sendNotification(record.subscription, JSON.stringify({ title: "Gunung " + record.name, body: change.messages.join(" ") }), {
          TTL: 1800, timeout: 10000, vapidDetails: { subject: process.env.VAPID_SUBJECT || "mailto:webpush@localhost", ...pair }
        });
      } catch (err) {
        if ([404,410].includes(err.statusCode)) await changeRecords(current => {
          if (current[id]?.revision === record.revision) delete current[id];
        });
        continue;
      }
      await changeRecords(current => {
        if (current[id]?.revision === record.revision) Object.assign(current[id], { status: change.status, since: change.since });
      });
    }
  } finally { running = false; }
}

export function startNotifications() {
  return setInterval(() => deliver().catch(() => console.warn("Pemeriksaan notifikasi tertunda.")), 180000).unref();
}
