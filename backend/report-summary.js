import { createHash } from "node:crypto";
import { read } from "./storage.js";
import { adviceItems, missingFacts, validSelection } from "../frontend/src/advice.js";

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

const geminiUrl = "https://generativelanguage.googleapis.com/v1/interactions";
const defaultGeminiModel = "gemini-4-hydrogen";

function geminiText(body) {
  if (!Array.isArray(body?.steps)) return null;
  for (let i = body.steps.length - 1; i >= 0; i--) {
    const step = body.steps[i];
    if (step?.type !== "model_output" || !Array.isArray(step.content)) continue;
    const text = step.content.filter(part => part?.type === "text" && typeof part.text === "string").map(part => part.text).join("");
    if (text) return text;
  }
  return null;
}

function validSummary(points) {
  return Array.isArray(points) && points.length > 0 && points.length <= 4 &&
    points.every(point => typeof point === "string" && point.trim().length > 0 && point.length <= 600);
}

async function simplifyWithGemini(advice, apiKey, model) {
  const response = await fetch(geminiUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
    redirect: "error",
    signal: AbortSignal.timeout(30000),
    body: JSON.stringify({
      model,
      store: false,
      system_instruction: "Ringkas laporan rekomendasi resmi PVMBG menjadi 1 sampai 4 poin singkat dalam bahasa Indonesia yang sederhana dan mudah dipahami masyarakat umum. Wajib pertahankan semua larangan, angka jarak atau radius, arah, nama sektor atau sungai, dan syarat kondisi. Jangan menambahkan fakta, saran, atau prediksi di luar teks asli. Kembalikan hanya JSON dengan properti points berisi array string.",
      input: advice,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            points: { type: "array", items: { type: "string" }, minItems: 1, maxItems: 4 }
          },
          required: ["points"]
        }
      }
    })
  });
  if (!response.ok) throw new Error("Gemini unavailable");
  const text = geminiText(await response.json());
  if (!text) throw new Error("Empty Gemini response");
  const { points } = JSON.parse(text);
  if (!validSummary(points)) throw new Error("Invalid summary");
  // Reject a summary that drops a distance, river or crater name, or direction; the page then shows the source items.
  if (missingFacts(advice, points).length) throw new Error("Incomplete summary");
  return points.map(point => point.trim());
}

export async function reportSummary(req, res) {
  const { code, version } = req.params;
  res.set("Cache-Control", "no-store");
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const geminiModel = process.env.GEMINI_MODEL?.trim() || defaultGeminiModel;
  const model = process.env.OLLAMA_MODEL;
  if (!/^[A-Z0-9_-]{1,24}$/i.test(code) || !/^[a-f0-9]{64}$/.test(version)) return res.sendStatus(400);
  if (!geminiKey && !model) return res.sendStatus(204);
  const report = await read("var-" + code);
  if (!report?.value || reportVersion(report.value) !== version) return res.sendStatus(404);
  const advice = report.value.advice;
  const items = adviceItems(advice);
  if (!geminiKey && items.length < 2) return res.sendStatus(204);
  if (typeof advice !== "string" || !advice.trim() || advice.length > 20000) return res.sendStatus(204);
  const mode = geminiKey ? "gemini" : "ollama";
  const cacheKey = code + ":" + mode;
  let entry = entries.get(cacheKey);
  if (entry?.version !== version || entry.retryAt <= Date.now()) {
    if (generating >= 2) return res.sendStatus(503);
    generating++;
    entry = { version, retryAt: Infinity };
    const task = geminiKey ? simplifyWithGemini(advice, geminiKey, geminiModel) : selectItems(items, model);
    entry.result = task.catch(() => {
      entry.retryAt = Date.now() + 60000;
      return null;
    }).finally(() => generating--);
    entries.set(cacheKey, entry);
  }
  const result = await entry.result;
  if (!result) return res.sendStatus(204);
  return geminiKey ? res.json({ version, summary: result }) : res.json({ version, indices: result });
}
