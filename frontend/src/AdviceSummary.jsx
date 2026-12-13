import React, { useEffect, useState } from "react";
import { adviceItems, everydayWording, sourceHighlights, validSelection, withSafetyItems } from "./advice.js";
import { summaryStorageKey } from "./offline.js";

function readSelection() {
  try { return JSON.parse(localStorage.getItem(summaryStorageKey)); }
  catch { return null; }
}

function validSummary(points) {
  return Array.isArray(points) && points.length > 0 && points.length <= 4 &&
    points.every(point => typeof point === "string" && point.trim().length > 0);
}

export default function AdviceSummary({ report, online }) {
  const [selection, setSelection] = useState(readSelection);
  const [loading, setLoading] = useState(false);
  const items = adviceItems(report.value.advice);
  const key = report.summaryKey;
  const hasGemini = key && selection?.key === key && validSummary(selection.summary);
  const hasIndices = key && selection?.key === key && validSelection(selection.indices, items.length);
  const hasAi = hasGemini || hasIndices;
  useEffect(() => {
    if (!online || !report.summaryEnabled || hasAi ||
        !/^[A-Z0-9_-]{1,24}\/[a-f0-9]{64}$/i.test(key || "")) {
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    async function load() {
      try {
        const response = await fetch("/api/report-summary/" + key, { signal: controller.signal });
        if (response.status !== 200) return;
        const { version, indices, summary } = await response.json();
        if (controller.signal.aborted || version !== key.split("/")[1]) return;
        if (validSummary(summary)) {
          const result = { key, summary };
          setSelection(result);
          localStorage.setItem(summaryStorageKey, JSON.stringify(result));
        } else if (validSelection(indices, items.length)) {
          const result = { key, indices };
          setSelection(result);
          localStorage.setItem(summaryStorageKey, JSON.stringify(result));
        }
      } catch {
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    load();
    return () => controller.abort();
  }, [online, report.summaryEnabled, key, items.length, hasAi]);

  const fallbackShown = hasIndices ? withSafetyItems(selection.indices, items).map(i => items[i]) : sourceHighlights(items);
  const fallbackPlain = fallbackShown.map(everydayWording);
  const shown = hasGemini ? selection.summary : fallbackPlain;
  const simplified = hasAi || fallbackPlain.some((part, i) => part !== fallbackShown[i]);
  return <>
    <div className="advice-summary">
      <p className="eyebrow">{hasGemini ? "Ringkasan AI (bahasa sederhana)" : hasIndices ? "Ringkasan AI" : simplified ? "Dalam bahasa sederhana" : "Poin laporan PVMBG"}</p>
      {shown.length === 1 ? <p className="advice">{shown[0]}</p> :
        <ul>{shown.map((part, i) => <li className="advice" key={i}>{part}</li>)}</ul>}
      {hasGemini && <p className="advice-note">Dirangkum otomatis dari laporan resmi PVMBG. Buka penjelasan asli di bawah untuk detail lengkap.</p>}
      {!hasAi && loading && <p className="advice-note" role="status">Menyiapkan ringkasan AI…</p>}
    </div>
    <details className="advice-original"><summary>Baca penjelasan asli PVMBG</summary>
      <p className="advice">{report.value.advice}</p></details>
  </>;
}
