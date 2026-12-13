import assert from "node:assert/strict";
import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

test("profil bersamaan, token ditolak, salinan bertanggal dan anggaran permintaan", async t => {
  const dir = await mkdtemp(join(tmpdir(), "sigap-test-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  process.env.SIGAP_DATA_DIR = dir;
  process.env.MAGMA_REQUEST_BUDGET = "6";
  process.env.MAGMA_APP_ID = "test";
  process.env.MAGMA_SECRET_KEY = "test-only";
  delete process.env.MAGMA_ACCESS_TOKEN;
  const { nearestVolcano } = await import("../volcano.js");
  const { fetchLocationProfile } = await import("../location-profile.js");
  const { magmaFetch } = await import("../quota.js");
  let now = Date.now();
  t.mock.method(Date, "now", () => now);
  const calls = [];
  let deny = false;
  const advice = "1. Teks contoh.\r\n2. Baris kedua.";
  t.mock.method(globalThis, "fetch", async (input, options) => {
    const path = new URL(input).pathname;
    calls.push(path);
    if (path.endsWith("/my-location")) return Response.json({ success: true, data: {
      provinsi: "JAWA TENGAH", kab_kota: "MAGELANG", volcano: null,
      volcano_advisory: null, ground_movement: null, earthquake: null, tsunami: null
    } });
    if (path.endsWith("/stakeholder")) return Response.json({ token: "test-session", expired_at: "2099-01-01 00:00:00" });
    assert.equal(options.headers.Authorization, "Bearer test-session");
    if (deny) return new Response(null, { status: 401 });
    if (path.endsWith("/list")) return Response.json([{ ga_code: "MER", ga_nama_gapi: "Merapi",
      ga_lat_gapi: -7.542, ga_lon_gapi: 110.442, ga_status: 3 }]);
    if (path.endsWith("/var/MER")) return Response.json({ data: [{ gunung_api: { code: "MER" },
      laporan_terakhir: { tanggal: "2026-12-12", rekomendasi: advice } }] });
    assert.fail("Unexpected request");
  });
  const point = [-7.542, 110.442];
  const load = () => Promise.all([fetchLocationProfile(...point), nearestVolcano(...point)]);
  const [[profile, first]] = await Promise.all([load(), load(), load()]);
  assert.equal(calls.length, 4);
  assert.equal(profile.hazards.length, 5);
  assert.equal(first.distanceKm, 0);
  assert.equal(first.report.value.advice, advice);
  now += 61000;
  deny = true;
  const saved = await nearestVolcano(...point);
  assert.ok(saved.stale && saved.report.stale);
  assert.equal(saved.report.value.advice, advice);
  assert.equal(saved.report.fetchedAt, first.report.fetchedAt);
  assert.equal(calls.length, 5);
  assert.equal(calls.filter(p => p.endsWith("/stakeholder")).length, 1);
  const authFile = (await readdir(dir)).find(name => name.startsWith("auth-"));
  assert.equal(JSON.parse(await readFile(join(dir, authFile))).token, undefined);
  const publicUrl = "https://vsi.esdm.go.id/data/api/public/geohazard/my-location";
  const attempts = await Promise.allSettled([magmaFetch(publicUrl, {}), magmaFetch(publicUrl, {})]);
  assert.equal(attempts.filter(x => x.status === "fulfilled").length, 1);
  assert.equal(calls.length, 6);
});
