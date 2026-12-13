import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { read, save } from "./storage.js";
import { magmaFetch } from "./quota.js";
import { reportVersion } from "./report-summary.js";

const base = "https://vsi.esdm.go.id/data/api/";
const hour = 3600000;
const pending = new Map();
const refreshAfter = new Map();
const reference = JSON.parse(await readFile(new URL("./data/volcano-locations.json", import.meta.url), "utf8"));
const referenceList = {
  fetchedAt: reference.retrievedAt,
  value: catalog(reference.locations.map(row => ({
    ga_code: row.code, ga_nama_gapi: row.name, ga_lat_gapi: row.latitude, ga_lon_gapi: row.longitude
  })))
};

function once(key, load) {
  if (!pending.has(key)) pending.set(key, load().finally(() => pending.delete(key)));
  return pending.get(key);
}

function tokenKey() {
  return "auth-" + createHash("sha256").update(process.env.MAGMA_APP_ID || "").digest("hex");
}

function accessToken() {
  return once("login", async () => {
    if (process.env.MAGMA_ACCESS_TOKEN) return process.env.MAGMA_ACCESS_TOKEN;
    const { MAGMA_APP_ID: app_id, MAGMA_SECRET_KEY: secret_key } = process.env;
    if (!app_id || !secret_key) throw new Error("Missing backend credentials");
    const key = tokenKey();
    const previous = await read(key);
    if (previous?.token && previous.expires > Date.now()) return previous.token;
    if (previous?.retryAt > Date.now()) throw new Error("Login cooldown");
    const retryAt = Date.now() + hour;
    await save(key, { retryAt });
    const url = new URL("login/stakeholder", base);
    url.search = new URLSearchParams({ app_id, secret_key });
    const response = await magmaFetch(url, { method: "POST", signal: AbortSignal.timeout(10000) });
    if (!response.ok) {
      console.warn("Login MAGMA gagal (HTTP %d).", response.status);
      throw new Error("Login unavailable");
    }
    const result = await response.json();
    const date = /^(\d{4}-\d{2}-\d{2})(?:$|[ T])/.exec(result.expired_at)?.[1];
    const expires = Date.parse(date + "T00:00:00Z") + 24 * hour;
    if (typeof result.token !== "string" || !result.token.trim()) throw new Error("Invalid login response");
    // A successful login consumes the hourly allowance even if the expiry format changes.
    await save(key, { token: result.token, expires: Number.isFinite(expires) ? expires : retryAt, retryAt });
    return result.token;
  });
}

export async function cached(key, path, select, ttl = 60000) {
  return once(key, async () => {
    const previous = await read(key);
    if (previous && Date.now() - Date.parse(previous.fetchedAt) < ttl) return previous;
    if (refreshAfter.get(key) > Date.now()) return previous ? { ...previous, stale: true } : null;
    refreshAfter.set(key, Date.now() + ttl);
    try {
      const token = await accessToken();
      const response = await magmaFetch(new URL(path, base), {
        headers: { Authorization: "Bearer " + token }, redirect: "error", signal: AbortSignal.timeout(10000)
      });
      if (response.status === 401) {
        const record = await read(tokenKey());
        if (record?.token === token) await save(tokenKey(), { retryAt: record.retryAt });
      }
      if (!response.ok) throw new Error("MAGMA unavailable");
      const record = { value: select(await response.json()), fetchedAt: new Date().toISOString() };
      await save(key, record);
      return record;
    } catch {
      return previous ? { ...previous, stale: true } : null;
    }
  });
}

function catalog(rows) {
  if (!Array.isArray(rows)) throw new Error("Invalid volcano list");
  const valid = rows.filter(row => /^[A-Z0-9_-]+$/i.test(row?.ga_code || "") && row.ga_nama_gapi &&
    Number.isFinite(row.ga_lat_gapi) && Math.abs(row.ga_lat_gapi) <= 90 &&
    Number.isFinite(row.ga_lon_gapi) && Math.abs(row.ga_lon_gapi) <= 180);
  if (!valid.length) throw new Error("Empty volcano list");
  return valid;
}

function distanceKm(latitude, longitude, row) {
  const rad = Math.PI / 180;
  const a = Math.sin((row.ga_lat_gapi - latitude) * rad / 2) ** 2 +
    Math.cos(latitude * rad) * Math.cos(row.ga_lat_gapi * rad) *
    Math.sin((row.ga_lon_gapi - longitude) * rad / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(Math.min(1, a)));
}

export async function nearestVolcano(latitude, longitude) {
  const available = await currentCatalog();
  const list = available ?? referenceList;
  let nearest;
  let distance = Infinity;
  for (const row of list.value) {
    const km = distanceKm(latitude, longitude, row);
    if (km < distance) {
      nearest = row;
      distance = km;
    }
  }
  const code = nearest.ga_code;
  const report = await cached("var-" + code, "v2/volcano/var/" + code, result => {
    const item = result.data?.[0];
    const varData = item?.laporan_terakhir;
    if (item?.gunung_api?.code !== code || typeof varData?.rekomendasi !== "string" ||
        !varData.rekomendasi.trim() || !varData.tanggal) throw new Error("Incomplete report");
    return { date: varData.tanggal, notice: varData.noticenumber, advice: varData.rekomendasi,
      url: /^https:\/\/magma\.esdm\.go\.id\//.test(item.share?.url) ? item.share.url : null };
  });
  const session = !available && !process.env.MAGMA_ACCESS_TOKEN ? await read(tokenKey()) : null;
  const retryAt = session && !session.token && session.retryAt > Date.now() ? new Date(session.retryAt).toISOString() : null;
  return { code, name: nearest.ga_nama_gapi, distanceKm: distance, status: nearest.ga_status ?? null,
    since: nearest.since?.date, fetchedAt: list.fetchedAt, stale: Boolean(list.stale),
    report: report && { ...report, summaryKey: code + "/" + reportVersion(report.value), summaryEnabled: Boolean(process.env.GEMINI_API_KEY?.trim() || process.env.OLLAMA_MODEL) },
    coordinatesOnly: !available, retryAt };
}

export function currentCatalog() {
  return cached("catalog", "v2/volcano/list", catalog);
}
