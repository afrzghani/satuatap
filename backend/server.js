import express from "express";
import { addressSearch } from "./address-search.js";
import { fetchLocationProfile } from "./location-profile.js";
import { districtAt, districtMatches } from "./admin-area.js";
import { nearestVolcano } from "./volcano.js";
import { reportSummary } from "./report-summary.js";
import { bulletins } from "./monitor.js";
import { notificationRoutes, startNotifications } from "./notifications.js";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { createServer } from "node:http";
import { createServer as createHttpsServer } from "node:https";

const root = fileURLToPath(new URL("../frontend/", import.meta.url));
const app = express();
const production = process.argv.includes("--production");
app.disable("x-powered-by");
app.use((_req, res, next) => {
  res.set("X-Content-Type-Options", "nosniff");
  res.set("Referrer-Policy", "strict-origin-when-cross-origin");
  res.set("X-Frame-Options", "DENY");
  res.set("Permissions-Policy", "camera=(), microphone=(), payment=(), geolocation=(self)");
  if (process.env.TLS_CERT_FILE) res.set("Strict-Transport-Security", "max-age=31536000");
  if (production) res.set("Content-Security-Policy", "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://tile.openstreetmap.org; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'");
  next();
});
app.use(express.json({ limit: "2kb" }));
app.get("/api/health", (_req, res) => res.set("Cache-Control", "no-store").json({ status: "ok" }));
app.post("/api/address-search", addressSearch);
app.get("/api/report-summary/:code/:version", reportSummary);
app.get("/api/bulletins/:kind", bulletins);
notificationRoutes(app);
let inFlight = 0;

app.post("/api/location-profile", async (req, res) => {
  const { latitude, longitude, mode = "live" } = req.body ?? {};
  res.set("Cache-Control", "no-store");
  if (!Number.isFinite(latitude) || Math.abs(latitude) > 90 ||
      !Number.isFinite(longitude) || Math.abs(longitude) > 180) {
    return res.status(400).json({ error: "Koordinat di luar rentang atau bukan angka." });
  }
  if (mode !== "live") return res.status(400).json({ error: "Mode profil tidak dikenal." });
  if (latitude < -11.5 || latitude > 6.5 || longitude < 94.5 || longitude > 141.5) {
    return res.status(400).json({ error: "Pilih titik di wilayah cakupan MAGMA Indonesia." });
  }
  if (inFlight >= 16) return res.set("Retry-After", "5").status(429).json({ error: "Server sedang sibuk. Coba lagi sebentar." });
  inFlight++;
  try {
    const [profile, volcano] = await Promise.all([
      fetchLocationProfile(latitude, longitude).catch(() => null), nearestVolcano(latitude, longitude).catch(() => null)
    ]);
    if (!profile && !volcano) return res.status(502).json({ error: "Data MAGMA belum dapat dimuat. Coba lagi nanti." });
    const area = districtAt(latitude, longitude);
    const sourceDistrict = profile?.district;
    const conflict = area && sourceDistrict && !districtMatches(area, sourceDistrict);
    const result = profile ? { ...profile, volcano } : {
      mode: "live", location: { latitude, longitude }, volcano, hazards: [],
      hazardError: "Profil bahaya MAGMA untuk titik ini belum dapat dimuat."
    };
    if (conflict) {
      result.hazards = [];
      result.province = "";
      result.hazardError = "Wilayah pada respons MAGMA berbeda dari wilayah pin. Profil bahaya titik ini belum dapat dipastikan.";
    }
    res.json({ ...result, area, areaSource: "geoBoundaries-IDN-ADM2-2020" });
  } catch {
    res.status(502).json({ error: "Data MAGMA belum dapat dimuat. Coba lagi nanti." });
  } finally {
    inFlight--;
  }
});
app.use("/api", (_req, res) => res.status(404).json({ error: "Endpoint tidak tersedia." }));
app.use((err, _req, res, next) => {
  if (res.headersSent) return next(err);
  const status = err.status >= 400 && err.status < 500 ? err.status : 500;
  res.status(status).json({ error: status === 413 ? "Permintaan terlalu besar." : "Permintaan gagal diproses." });
});

const { TLS_CERT_FILE, TLS_KEY_FILE } = process.env;
if (!!TLS_CERT_FILE !== !!TLS_KEY_FILE) throw new Error("Provide both TLS_CERT_FILE and TLS_KEY_FILE");
const server = TLS_CERT_FILE ? createHttpsServer({
  cert: await readFile(TLS_CERT_FILE), key: await readFile(TLS_KEY_FILE), minVersion: "TLSv1.2"
}, app) : createServer(app);
if (production) {
  app.use(express.static(root + "dist"));
} else {
  const { createServer } = await import("vite");
  const modules = fileURLToPath(new URL("../node_modules/", import.meta.url));
  const vite = await createServer({ root, server: { middlewareMode: true, hmr: { server }, fs: { allow: [root, modules] } } });
  app.use(vite.middlewares);
}
const port = Number(process.env.PORT || 5173);
const host = production ? process.env.HOST || "127.0.0.1" : "127.0.0.1";
server.listen(port, host, () => console.log("Satu Atap berjalan di " + (TLS_CERT_FILE ? "https" : "http") + "://" + host + ":" + server.address().port));
startNotifications();
