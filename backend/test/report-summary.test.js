import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { adviceItems, sourceHighlights } from "../../frontend/src/advice.js";

test("kutipan mempertahankan batas wilayah dan syarat dalam butir yang sama", () => {
  const items = adviceItems("1. Contoh zona 2,5 km. Hanya sektor A.\r\n2. Pengamatan.\n3. Warga diminta mengikuti arahan.\n4. Catatan.");
  assert.deepEqual(sourceHighlights(items), [items[0], items[2]]);
  assert.equal(items[0], "Contoh zona 2,5 km. Hanya sektor A.");
});

test("ringkasan terikat pada versi laporan, menolak indeks salah dan menggabungkan permintaan", async t => {
  const dir = await mkdtemp(join(tmpdir(), "satu-atap-summary-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  process.env.SIGAP_DATA_DIR = dir;
  process.env.OLLAMA_MODEL = "model-uji";
  const { save } = await import("../storage.js");
  const { reportSummary, reportVersion } = await import("../report-summary.js");
  const value = { date: "2026-12-12", advice: "1. Poin pertama.\n2. Poin kedua." };
  await save("var-UJI", { value });
  let calls = 0;
  t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(url, "http://127.0.0.1:11434/api/chat");
    assert.deepEqual(JSON.parse(JSON.parse(options.body).messages[1].content), adviceItems(value.advice).map((text, index) => ({ index, text })));
    return Response.json({ message: { content: JSON.stringify({ indices: ++calls === 1 ? [1] : [99] }) } });
  });
  function request(version) {
    return reportSummary({ params: { code: "UJI", version } },
      { set() {}, sendStatus: status => status, json: body => body });
  }
  const version = reportVersion(value);
  const results = await Promise.all([request(version), request(version)]);
  assert.deepEqual(results, Array(2).fill({ version, indices: [1] }));
  assert.equal(calls, 1);
  value.advice += " Koreksi.";
  await save("var-UJI", { value });
  assert.equal(await request(version), 404);
  assert.equal(await request(reportVersion(value)), 204);
});
