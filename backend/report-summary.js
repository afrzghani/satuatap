import { createHash } from "node:crypto";
import { read } from "./storage.js";
import { adviceItems, validSelection } from "../frontend/src/advice.js";

const entries = new Map();
let generating = 0;

export function reportVersion(value) {
  return createHash("sha256").update(JSON.stringify([value.date, value.notice, value.advice])).digest("hex");
}

async function selectItems(items, model) {
  const response = await fetch("http://127.0.0.1:11434/api/chat", {
    method: "POST", headers: { "Content-Type": "application/json" },
    redirect: "error", signal: AbortSignal.timeout(30000),
    body: JSON.stringify({
      model, stream: false, options: { temperature: 0 },
      messages: [
        { role: "system", content: "Pilih hingga tiga butir utama laporan PVMBG yang membantu warga memahami wilayah bahaya dan arahan resmi. Pertahankan butir yang memberi konteks arahan. Kembalikan hanya indeks berbasis nol dalam array indices." },
        { role: "user", content: JSON.stringify(items.map((text, index) => ({ index, text }))) }
      ],
      format: { type: "object", properties: { indices: { type: "array", items: { type: "integer" }, minItems: 1, maxItems: 3 } }, required: ["indices"] }
    })
  });
  if (!response.ok) throw new Error("Model unavailable");
  const body = await response.json();
  const { indices } = JSON.parse(body.message.content);
  if (!validSelection(indices, items.length)) throw new Error("Invalid selection");
  return indices.sort((a, b) => a - b);
}

export async function reportSummary(req, res) {
  const { code, version } = req.params;
  res.set("Cache-Control", "no-store");
  const model = process.env.OLLAMA_MODEL;
  if (!/^[A-Z0-9_-]{1,24}$/i.test(code) || !/^[a-f0-9]{64}$/.test(version)) return res.sendStatus(400);
  if (!model) return res.sendStatus(204);
  const report = await read("var-" + code);
  if (!report?.value || reportVersion(report.value) !== version) return res.sendStatus(404);
  const items = adviceItems(report.value.advice);
  if (items.length < 2 || report.value.advice.length > 20000) return res.sendStatus(204);
  let entry = entries.get(code);
  if (entry?.version !== version || entry.retryAt <= Date.now()) {
    if (generating >= 2) return res.sendStatus(503);
    generating++;
    entry = { version, retryAt: Infinity };
    entry.result = selectItems(items, model).catch(() => {
      entry.retryAt = Date.now() + 60000;
      return null;
    }).finally(() => generating--);
    entries.set(code, entry);
  }
  const indices = await entry.result;
  return indices ? res.json({ version, indices }) : res.sendStatus(204);
}
