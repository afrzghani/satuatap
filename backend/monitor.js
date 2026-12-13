import { cached } from "./volcano.js";

const feeds = {
  gempa: "v2/earthquake-tsunami",
  tanah: "v2/ground-movement",
  letusan: "v2/volcano/ven",
  kabar: "v2/press-release?search=hoaks&limit=30",
  klarifikasi: "v2/press-release?search=klarifikasi&limit=30"
};

function publicLink(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && ["magma.esdm.go.id", "vsi.esdm.go.id"].includes(url.host) ? url.href : null;
  } catch { return null; }
}

export function normalizeFeed(kind, data) {
  if (!Array.isArray(data?.data)) throw new Error("Invalid bulletin feed");
  return data.data.map(row => {
    const date = row.iso_datetime || (row.local_datetime && row.time_zone === "WIB"
      ? row.local_datetime.replace(" ", "T") + "+07:00" : row.date);
    const title = kind === "letusan" ? row.nama_gunung_api && "Letusan Gunung " + row.nama_gunung_api : row.judul || row.title;
    if (!row.id || typeof title !== "string" || !Number.isFinite(Date.parse(date))) return null;
    return { id: String(row.id), title, date: new Date(date).toISOString(),
      place: kind === "gempa" && typeof row.lokasi === "string" ? row.lokasi : "",
      magnitude: kind === "gempa" && Number.isFinite(row.magnitude) ? row.magnitude : null,
      region: row.provinsi || row.kota_terdekat || row.volcano?.name || "", code: row.code_ga || null,
      context: kind === "gempa" ? String(row.deskripsi ?? "").replace(/<[^>]+>/g, " ").slice(0, 500) : "",
      url: publicLink(row.share?.url || row.detail_url) };
  }).filter(Boolean).sort((a,b) => b.date.localeCompare(a.date));
}

export function loadFeed(kind) {
  return cached("bulletins-" + kind, feeds[kind], data => normalizeFeed(kind, data), 180000);
}

export async function bulletins(req, res) {
  const { kind } = req.params;
  if (!Object.hasOwn(feeds, kind)) return res.sendStatus(404);
  res.set("Cache-Control", "no-store");
  const record = await loadFeed(kind);
  return record ? res.json(record) : res.status(503).json({ error: "Laporan dari MAGMA belum dapat dimuat." });
}
