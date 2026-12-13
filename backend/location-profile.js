import { createHmac, randomBytes } from "node:crypto";
import { magmaFetch } from "./quota.js";

const salt = randomBytes(32);
const recent = new Map();
const layers = [
  ["volcano", "Kawasan rawan bencana gunung api", ["namobj", "remark"]],
  ["volcano_advisory", "Pemodelan gunung api (sementara)", ["namobj", "remark"]],
  ["ground_movement", "Kerentanan gerakan tanah", ["unsur", "keterangan"]],
  ["earthquake", "Kawasan rawan gempa bumi", ["kelas", "namobj"]],
  ["tsunami", "Kawasan rawan tsunami", ["unsur", "wilayah", "tahun"]]
];

export async function fetchLocationProfile(latitude, longitude) {
  const key = createHmac("sha256", salt).update(latitude + "," + longitude).digest("hex");
  const cached = recent.get(key);
  if (cached?.until > Date.now()) return { ...await cached.value, location: { latitude, longitude } };
  if (recent.size >= 256) recent.delete(recent.keys().next().value);
  const value = lookup(latitude, longitude);
  recent.set(key, { until: Date.now() + 60000, value });
  return { ...await value, location: { latitude, longitude } };
}

async function lookup(latitude, longitude) {
  const url = new URL("https://vsi.esdm.go.id/data/api/public/geohazard/my-location");
  url.search = new URLSearchParams({ lat: latitude, lng: longitude });
  const response = await magmaFetch(url, {
    headers: { Accept: "application/json" }, signal: AbortSignal.timeout(15000)
  });
  if (!response.ok) throw new Error("MAGMA unavailable");
  const { success, data } = await response.json();
  if (success !== true || !data) throw new Error("Invalid MAGMA response");

  const hazards = layers.map(([key, name, fields]) => {
    const zone = data[key];
    if (zone === null) return { name, detail: "Titik berada di luar zona yang dipetakan pada lapisan ini." };
    if (!zone || typeof zone !== "object" || Array.isArray(zone)) throw new Error("Invalid layer");
    const details = fields.map(field => zone[field]).filter(value =>
      typeof value === "number" || (typeof value === "string" && value.trim())
    );
    if (key === "volcano" && [1, 2, 3].includes(Number(zone.indga))) {
      details.unshift("KRB " + zone.indga);
    }
    return { name, detail: details.join(" · ") || "Keterangan zona belum tersedia." };
  });
  const district = typeof data.kab_kota === "string" ? data.kab_kota.trim() : "";
  const province = typeof data.provinsi === "string" ? data.provinsi.trim() : "";
  const profile = { mode: "live", source: "MAGMA Indonesia, PVMBG", district, province,
    publishedAt: null, fetchedAt: new Date().toISOString(), hazards };
  // No region and no layer at all means MAGMA has no map data here (often at sea or off the map edge),
  // not that the point is outside every hazard zone.
  if (!district && !province && layers.every(([key]) => data[key] === null)) {
    return { ...profile, hazards: [],
      hazardError: "Data bahaya MAGMA untuk titik ini tidak tersedia. Titik mungkin berada di laut atau di luar cakupan peta. Geser pin ke daratan atau periksa peta kawasan rawan bencana di MAGMA Indonesia." };
  }
  return profile;
}
