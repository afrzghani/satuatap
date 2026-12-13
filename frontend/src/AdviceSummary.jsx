import React, { useEffect, useState } from "react";
import { adviceItems, everydayWording, sourceHighlights, validSelection } from "./advice.js";
import { summaryStorageKey } from "./offline.js";

function readSelection() {
  try { return JSON.parse(localStorage.getItem(summaryStorageKey)); }
  catch { return null; }
}

export default function AdviceSummary({ report, online }) {
  const [selection, setSelection] = useState(readSelection);
  const items = adviceItems(report.value.advice);
  const key = report.summaryKey;
  const selected = key && selection?.key === key && validSelection(selection.indices, items.length);
  useEffect(() => {
    if (!online || !report.summaryEnabled || selected || items.length < 2 ||
        !/^[A-Z0-9_-]{1,24}\/[a-f0-9]{64}$/i.test(key || "")) return;
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch("/api/report-summary/" + key, { signal: controller.signal });
        if (response.status !== 200) return;
        const { version, indices } = await response.json();
        if (controller.signal.aborted || version !== key.split("/")[1] || !validSelection(indices, items.length)) return;
        const result = { key, indices };
        setSelection(result);
        localStorage.setItem(summaryStorageKey, JSON.stringify(result));
      } catch { /* The source recommendations are already visible. */ }
    }
    load();
    return () => controller.abort();
  }, [online, report.summaryEnabled, key, items.length, selected]);

  const shown = selected ? selection.indices.map(i => items[i]) : sourceHighlights(items);
  const plain = shown.map(everydayWording);
  const simplified = plain.some((part, i) => part !== shown[i]);
  return <>
    <div className="advice-summary">
      <p className="eyebrow">{selected ? "Ringkasan AI" : simplified ? "Dalam bahasa sederhana" : "Poin laporan PVMBG"}</p>
      {plain.length === 1 ? <p className="advice">{plain[0]}</p> :
        <ul>{plain.map((part, i) => <li className="advice" key={i}>{part}</li>)}</ul>}
    </div>
    {(simplified || shown.length < items.length) && <details><summary>Baca rekomendasi lengkap</summary>
      <p className="advice">{report.value.advice}</p></details>}
  </>;
}
