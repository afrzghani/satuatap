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

test("ringkasan Gemini memakai Interactions API, menyimpan hasil per versi, dan menolak data salah", async t => {
  const dir = await mkdtemp(join(tmpdir(), "satu-atap-gemini-"));
  const prevKey = process.env.GEMINI_API_KEY;
  const prevModel = process.env.GEMINI_MODEL;
  const prevOllama = process.env.OLLAMA_MODEL;
  t.after(async () => {
    if (prevKey === undefined) delete process.env.GEMINI_API_KEY; else process.env.GEMINI_API_KEY = prevKey;
    if (prevModel === undefined) delete process.env.GEMINI_MODEL; else process.env.GEMINI_MODEL = prevModel;
    if (prevOllama === undefined) delete process.env.OLLAMA_MODEL; else process.env.OLLAMA_MODEL = prevOllama;
    await rm(dir, { recursive: true, force: true });
  });
  process.env.SIGAP_DATA_DIR = dir;
  process.env.GEMINI_API_KEY = "test-ai-studio-key";
  delete process.env.GEMINI_MODEL;
  delete process.env.OLLAMA_MODEL;
  const { save } = await import("../storage.js");
  const { reportSummary, reportVersion } = await import("../report-summary.js");
  const value = { date: "2026-12-13", advice: "Masyarakat dilarang beraktivitas dalam radius 3 km dari kawah." };
  await save("var-GMN", { value });
  let calls = 0;
  t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(url, "https://generativelanguage.googleapis.com/v1/interactions");
    assert.equal(options.headers["x-goog-api-key"], "test-ai-studio-key");
    const payload = JSON.parse(options.body);
    assert.equal(payload.model, "gemini-4-hydrogen");
    assert.equal(payload.store, false);
    assert.equal(payload.input, value.advice);
    const points = ++calls === 1 ? ["Jangan berkegiatan dalam jarak 3 km dari kawah."] : [];
    return Response.json({
      steps: [{ type: "model_output", content: [{ type: "text", text: JSON.stringify({ points }) }] }]
    });
  });
  function request(version) {
    return reportSummary({ params: { code: "GMN", version } },
      { set() {}, sendStatus: status => status, json: body => body });
  }
  const version = reportVersion(value);
  const results = await Promise.all([request(version), request(version)]);
  assert.deepEqual(results, Array(2).fill({ version, summary: ["Jangan berkegiatan dalam jarak 3 km dari kawah."] }));
  assert.equal(calls, 1);
  value.advice += " Waspada lahar di sungai.";
  await save("var-GMN", { value });
  assert.equal(await request(version), 404);
  assert.equal(await request(reportVersion(value)), 204);
});
