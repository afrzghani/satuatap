import React, { useEffect, useState } from "react";
import NotificationSettings from "./NotificationSettings.jsx";
import { regionMatches } from "./region.js";

const groups = [
  ["gempa", "Gempa bumi"], ["tanah", "Gerakan tanah"], ["letusan", "Letusan"]
];
const cacheKey = "satu-atap:bulletins:";
function saved(kind) {
  try { const record = JSON.parse(localStorage.getItem(cacheKey + kind)); return Array.isArray(record?.value) ? record : null; }
  catch { return null; }
}
function dateLabel(value) {
  return new Date(value).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" }) + " WIB";
}

function BulletinList({ kind, online, region, query, local }) {
  const [record, setRecord] = useState(() => saved(kind));
  const [state, setState] = useState("loading");
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (!online) return;
    const job = new AbortController();
    setState("loading");
    async function refresh() {
      const types = kind === "kabar" ? ["kabar", "klarifikasi"] : [kind];
      const results = await Promise.all(types.map(async type => {
        try {
          const res = await fetch("/api/bulletins/" + type, { signal: job.signal });
          if (!res.ok) return null;
          return await res.json();
        } catch { return null; }
      }));
      if (job.signal.aborted) return;
      const available = results.filter(r => Array.isArray(r?.value));
      if (!available.length) { setState("error"); return; }
      const byId = new Map(available.flatMap(r => r.value).map(item => [item.id, item]));
      const next = { value: [...byId.values()].sort((a,b) => b.date.localeCompare(a.date)),
        fetchedAt: available.map(r => r.fetchedAt).sort()[0], stale: available.some(r => r.stale),
        partial: available.length !== types.length };
      setRecord(next); setState("ready");
      try { localStorage.setItem(cacheKey + kind, JSON.stringify(next)); } catch {}
    }
    const refreshVisible = () => { if (document.visibilityState === "visible") setRetry(n => n + 1); };
    const timer = window.setInterval(refreshVisible, 180000);
    document.addEventListener("visibilitychange", refreshVisible);
    refresh(); return () => {
      job.abort(); window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refreshVisible);
    };
  }, [kind, online, retry]);
  const matches = (record?.value || []).filter(item => {
    const text = [item.title, item.region, item.context].join(" ");
    return (!local || regionMatches(text, region)) && text.toLocaleLowerCase("id").includes(query.trim().toLocaleLowerCase("id"));
  });
  return <section className="bulletins" aria-label={kind === "kabar" ? "Klarifikasi resmi" : "Laporan kejadian"}>
    <div className="bulletin-meta"><small>{record ? (!online || record.stale || state === "error" ? "Salinan tersimpan" : "Diambil") + " · " + dateLabel(record.fetchedAt)
      : !online ? "Belum ada salinan di perangkat ini." : state === "loading" ? "Mengambil laporan MAGMA…" : "Laporan MAGMA belum dapat dimuat."}</small>
      {online && <button className="link" disabled={state === "loading"} onClick={() => setRetry(n => n + 1)}>Perbarui</button>}</div>
    {record?.partial && <p className="meta">Sebagian daftar klarifikasi belum dapat dimuat.</p>}
    {record && !matches.length && <p className="list-empty">{kind === "kabar" ? "Belum ada klarifikasi yang cocok di daftar ini. Coba kata lain." : "Belum ada laporan yang cocok di daftar terbaru."}</p>}
    <ul>{matches.map(item => <li key={item.id}><time dateTime={item.date}>{dateLabel(item.date)}</time>
      <h3>{item.url ? <a href={item.url}>{item.place ? "Gempa di " + item.place : item.title} ↗</a> : item.title}</h3>
      <p className="meta">{[item.magnitude != null && "Magnitudo " + item.magnitude.toLocaleString("id-ID"), item.region].filter(Boolean).join(" · ")}</p></li>)}</ul>
  </section>;
}

export default function Monitor({ profile, online, ready }) {
  const [view, setView] = useState("kejadian");
  const [kind, setKind] = useState(() => new URLSearchParams(location.search).get("topik") === "letusan" ? "letusan" : "gempa");
  const [local, setLocal] = useState(false);
  const [query, setQuery] = useState("");
  const region = profile?.province || profile?.area?.split(",")[1]?.trim() || "";
  const scoped = local && region && kind !== "letusan" && view === "kejadian";
  return <main className="wrap monitor"><h1 tabIndex="-1">Pantau</h1>
    <div className="monitor-tabs" role="group" aria-label="Jenis informasi">{[["kejadian","Kejadian"],["kabar","Cek Kabar"]].map(([id,title]) =>
      <button key={id} aria-pressed={view === id} onClick={() => setView(id)}>{title}</button>)}</div>
    <div className="monitor-content"><section><h2>{view === "kejadian" ? "Laporan kejadian" : "Klarifikasi PVMBG"}</h2>
      {view === "kejadian" ? <>
        <div className="feed-filter">{groups.map(([id, label]) => <button aria-pressed={kind === id} key={id} onClick={() => setKind(id)}>{label}</button>)}</div>
        {region && kind !== "letusan" && <label className="scope-filter"><input type="checkbox" checked={local} onChange={e => setLocal(e.target.checked)}/> Hanya laporan yang menyebut {region}</label>}
      </> : <label className="news-search">Cari topik atau nama gunung<input type="search" placeholder="Misalnya, Anak Krakatau" value={query} onChange={e => setQuery(e.target.value)}/></label>}
      <BulletinList key={view + kind} kind={view === "kabar" ? "kabar" : kind} region={region} local={scoped} query={view === "kabar" ? query : ""} online={online}/>
    </section><aside><NotificationSettings volcano={profile?.volcano} online={online} ready={ready}/></aside></div>
  </main>;
}
