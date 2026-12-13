import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

test("titik tanpa wilayah dan tanpa lapisan tidak disebut di luar zona bahaya", async t => {
  const dir = await mkdtemp(join(tmpdir(), "sigap-profile-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  process.env.SIGAP_DATA_DIR = dir;
  const { fetchLocationProfile } = await import("../location-profile.js");
  const empty = { volcano: null, volcano_advisory: null, ground_movement: null, earthquake: null, tsunami: null };
  let data;
  t.mock.method(globalThis, "fetch", async () => Response.json({ success: true, data }));

  // Seperti respons MAGMA untuk pin di tepi laut Pangandaran (13 Desember 2026).
  data = { provinsi: null, kab_kota: null, ...empty };
  const sea = await fetchLocationProfile(-7.70, 108.65);
  assert.deepEqual(sea.hazards, []);
  assert.match(sea.hazardError, /tidak tersedia/);
  assert.equal(sea.district, "");

  // Wilayah dikenal tetapi tidak ada zona: tetap tampil sebagai di luar zona per lapisan.
  data = { provinsi: "JAWA TENGAH", kab_kota: "MAGELANG", ...empty };
  const land = await fetchLocationProfile(-7.5, 110.2);
  assert.equal(land.hazards.length, 5);
  assert.equal(land.hazardError, undefined);
  assert.ok(land.hazards.every(h => /di luar zona/.test(h.detail)));
});
