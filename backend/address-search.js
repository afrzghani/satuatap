const endpoint = new URL(process.env.PHOTON_SEARCH_URL || "https://photon.komoot.io/api/");
let nextSearch = 0;

export async function addressSearch(req, res) {
  res.set("Cache-Control", "no-store");
  const query = typeof req.body?.query === "string" ? req.body.query.trim() : "";
  if (query.length < 3 || query.length > 160) {
    return res.status(400).json({ error: "Masukkan 3–160 karakter untuk mencari alamat." });
  }
  if (Date.now() < nextSearch) {
    return res.set("Retry-After", "1").status(429).json({ error: "Tunggu sebentar, lalu cari lagi." });
  }
  nextSearch = Date.now() + 1000;
  try {
    const url = new URL(endpoint);
    url.search = new URLSearchParams({ q: query, countrycode: "id", bbox: "94.5,-11.5,141.5,6.5", limit: "6" });
    const response = await fetch(url, { headers: { Accept: "application/json" }, redirect: "error", signal: AbortSignal.timeout(9000) });
    if (!response.ok) throw new Error("Search unavailable");
    const data = await response.json();
    if (!Array.isArray(data.features)) throw new Error("Invalid search result");
    const results = [];
    for (const item of data.features) {
      const p = item?.properties;
      if (p?.countrycode?.toUpperCase() !== "ID" || item.geometry?.type !== "Point") continue;
      const [longitude, latitude] = item.geometry.coordinates;
      if (!Number.isFinite(latitude) || latitude < -11.5 || latitude > 6.5 ||
          !Number.isFinite(longitude) || longitude < 94.5 || longitude > 141.5) continue;
      const street = [p.street, p.housenumber].filter(Boolean).join(" ");
      const parts = [...new Set([p.name, street, p.district, p.city, p.county, p.state].filter(v => typeof v === "string" && v.trim()))];
      if (parts.length) results.push({ title: parts[0], detail: parts.slice(1).join(", "), latitude, longitude });
    }
    res.json({ results: results.slice(0, 6) });
  } catch {
    res.status(503).json({ error: "Pencarian alamat belum tersedia. Coba lagi atau pilih titik di peta." });
  }
}
