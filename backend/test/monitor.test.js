import test from "node:test";
import assert from "node:assert/strict";
import { normalizeFeed } from "../monitor.js";
import { changesFor, validSubscription } from "../notifications.js";
import { everydayWording } from "../../frontend/src/advice.js";

test("kejadian memakai zona waktu laporan dan tautan publik resmi", () => {
  const [item] = normalizeFeed("gempa", { data: [{ id: "1", judul: "Kajian", local_datetime: "2026-12-12 07:00:00", time_zone: "WIB", share: { url: "https://magma.esdm.go.id/kajian" } }] });
  assert.equal(item.date, "2026-12-12T00:00:00.000Z");
  assert.equal(item.url, "https://magma.esdm.go.id/kajian");
  assert.throws(() => normalizeFeed("gempa", {}));
});

test("notifikasi hanya untuk perubahan pada gunung yang diikuti", () => {
  const record = { code: "MER", status: "II", since: "2026-12-12T00:00:00.000Z" };
  const catalog = { value: [{ ga_code: "MER", ga_status: "III" }] };
  const eruptions = { value: [{ code: "MER", date: "2026-12-12T01:00:00.000Z" }] };
  const result = changesFor(record, catalog, eruptions);
  assert.equal(result.messages.length, 2);
  assert.equal(changesFor({ ...record, ...result }, catalog, eruptions).messages.length, 0);
  assert.equal(changesFor(record, { ...catalog, stale: true }, { ...eruptions, stale: true }).messages.length, 0);
  assert.equal(validSubscription({ endpoint: "http://localhost/push", keys: {} }), false);
});

test("bahasa sederhana mempertahankan larangan, angka, arah, dan kondisi", () => {
  assert.equal(everydayWording("Masyarakat agar tidak melakukan kegiatan apapun di sektor barat sejauh maksimal 3 km saat hujan."),
    "Warga diminta untuk tidak berkegiatan di sektor barat hingga 3 km saat hujan.");
});

test("filter wilayah Pantau mengenali singkatan provinsi pada laporan gempa", async () => {
  const { regionMatches } = await import("../../frontend/src/region.js");
  const tomohon = "ANALISIS GEOLOGI KEJADIAN GEMPA BUMI DI 1 KM BARATDAYA TOMOHON-SULUT 1 km BaratDaya TOMOHON-SULUT";
  const gunungkidul = "ANALISIS GEOLOGI KEJADIAN GEMPA BUMI DI 136 KM BARATDAYA GUNUNGKIDUL-DIY";
  assert.equal(regionMatches(tomohon, "SULAWESI UTARA"), true);
  assert.equal(regionMatches(gunungkidul, "DAERAH ISTIMEWA YOGYAKARTA"), true);
  assert.equal(regionMatches(tomohon, "JAWA TIMUR"), false);
  assert.equal(regionMatches("GEMPA DI KAB. SULUTAN", "SULAWESI UTARA"), false);
  assert.equal(regionMatches("Gempa di Halmahera, Maluku Utara", "MALUKU UTARA"), true);
  assert.equal(regionMatches("Gempa di Kepulauan Tanimbar", ""), true);
});
