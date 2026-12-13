import React, { useCallback, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import LocationPicker, { coordinates } from "./LocationPicker.jsx";
import FamilyPlan from "./FamilyPlan.jsx";
import AdviceSummary from "./AdviceSummary.jsx";
import Monitor from "./Monitor.jsx";
import DisasterEducation, { guides } from "./DisasterEducation.jsx";
import ReportLanguage from "./ReportLanguage.jsx";
import { levelLabel, levelNumber } from "./level.js";
import { readPack, readFamily, storePack, removePack, useOfflineSupport } from "./offline.js";
import "./style.css";

const stamp = value => new Date(value).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" });

function Report({ profile, online }) {
  const v = profile.volcano;
  const r = v?.report;
  const old = r && Date.now() - Date.parse(r.value.date + "T00:00:00Z") > 48 * 3600000;
  return <div className="reportgrid">
    <section className="paper"><p className="eyebrow">Gunung api terdekat</p>
      {v ? <><h2>{v.name}</h2>
        <dl className="facts"><div><dt>Jarak garis lurus</dt><dd>{v.distanceKm.toLocaleString("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} km</dd></div>
        <div><dt>Tingkat aktivitas</dt><dd className={levelNumber(v.status) ? "level level-" + levelNumber(v.status) : undefined}>
          {levelLabel(v.status) ?? (v.status != null && String(v.status).trim() ? String(v.status) : "Belum tersedia")}</dd></div></dl>
        <p className="meta">{v.stale && "Salinan tersimpan · "}{v.coordinatesOnly ? "Koordinat dari dokumentasi MAGMA" : "Katalog MAGMA"} · {stamp(v.fetchedAt)}</p>
        <hr/><h3>Rekomendasi resmi</h3>
        {r ? <><p className="meta">{r.stale && "Salinan tersimpan · "}{old && "Laporan lama · "}Laporan {r.value.date}</p>
          <AdviceSummary report={r} online={online}/>
          <small>Diambil {stamp(r.fetchedAt)}{r.value.notice && " · No. " + r.value.notice}</small>
          {r.value.url && <a href={r.value.url}>Laporan di MAGMA Indonesia ↗</a>}</> :
          <p>Rekomendasi belum tersedia. <a href="https://magma.esdm.go.id/">Buka MAGMA Indonesia</a></p>}
        {v.retryAt && Date.parse(v.retryAt) > Date.now() && <p className="meta">Coba perbarui setelah {stamp(v.retryAt)}.</p>}
      </> : <p>Daftar gunung belum tersedia.</p>}
      <ReportLanguage profile={profile}/></section>
    <section className="paper"><p className="eyebrow">Titik rumah</p><h2>Profil bahaya</h2>
      {profile.hazardError && <p role="status">{profile.hazardError}</p>}
      {profile.hazards.map(h => <div className="hazard" key={h.name}><h3>{h.name}</h3><p>{h.detail}</p></div>)}
      {profile.fetchedAt && <p className="meta">{profile.source} · Diambil {stamp(profile.fetchedAt)}. Waktu terbit tidak tersedia dari sumber.</p>}
    </section>
  </div>;
}

const destinations = [
  { id: "keluarga", label: "Keluarga", icon: <><circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2M16 5a3 3 0 0 1 0 6m1 3a5 5 0 0 1 4 5v1"/></> },
  { id: "lokasi", label: "Lokasi", icon: <><path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 0 1 14 0Z"/><circle cx="12" cy="10" r="2.4"/></> },
  { id: "paket", label: "Paket rumah", icon: <><path d="m3 10 9-7 9 7M5.5 9v11h13V9"/><path d="M10 20v-6h4v6"/></> },
  { id: "pantau", label: "Pantau", icon: <><path d="M3 12h4l3-7 4 14 3-7h4"/></> },
  { id: "edukasi", label: "Edukasi", icon: <path d="M12 6C9 4 5 4 2 5v14c3-1 7-1 10 1 3-2 7-2 10-1V5c-3-1-7-1-10 1Zm0 0v14"/> },
];

const familyRoutes = new Set(["keluarga/kartu", "keluarga/latihan",
  ...Object.keys(guides).map(id => "keluarga/latihan/" + id)]);

function currentRoute() {
  const route = window.location.hash.slice(1);
  return familyRoutes.has(route) || destinations.some(item => item.id === route) ? route : "keluarga";
}

function App() {
  const { online, ready, problem } = useOfflineSupport();
  const [pack, setPack] = useState(readPack);
  const [profile, setProfile] = useState(pack?.profile ?? null);
  const [route, setRoute] = useState(currentRoute);
  const [screen, familyView, scenarioId] = route.split("/");
  const [educationTopic, setEducationTopic] = useState(scenarioId ?? "gempa");
  const [family, setFamily] = useState(readFamily);
  const [point, setPoint] = useState(profile?.location ?? null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const controller = useRef(null);
  useEffect(() => () => controller.current?.abort(), []);
  useEffect(() => {
    function followLink() {
      controller.current?.abort(); setBusy(false); setError(""); setConfirmDelete(false);
      setRoute(currentRoute());
    }
    window.addEventListener("hashchange", followLink);
    return () => window.removeEventListener("hashchange", followLink);
  }, []);
  useEffect(() => {
    function syncFamily() { setFamily(readFamily()); }
    window.addEventListener("storage", syncFamily);
    return () => window.removeEventListener("storage", syncFamily);
  }, []);
  useEffect(() => {
    const id = "#" + route;
    if (window.location.hash !== id) window.history.replaceState(null, "", id);
    document.title = destinations.find(item => item.id === screen).label + " · Satu Atap";
    document.querySelector("main h1")?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [screen, route]);
  const navigate = useCallback(next => {
    if (window.location.hash !== "#" + next) window.history.pushState(null, "", "#" + next);
    setRoute(next);
  }, []);
  const pick = useCallback(next => {
    controller.current?.abort();
    setBusy(false); setError(""); setPoint(next);
  }, []);
  const load = useCallback(async location => {
    controller.current?.abort();
    const job = new AbortController();
    controller.current = job;
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/location-profile", { method: "POST",
        headers: { "Content-Type": "application/json" }, body: JSON.stringify(location), signal: job.signal });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Profil gagal dimuat.");
      if (job.signal.aborted) return;
      if (data.location?.latitude !== location.latitude || data.location?.longitude !== location.longitude)
        throw new Error("Koordinat laporan berbeda dari titik pilihan. Coba muat ulang.");
      setProfile(data); setPoint(data.location); navigate("paket"); setConfirmDelete(false);
      try { setPack(storePack(data)); }
      catch { setError("Profil terbuka, tetapi belum tersimpan. Periksa ruang dan izin penyimpanan browser."); }
    } catch (err) {
      if (!job.signal.aborted) setError(err instanceof TypeError ? "Profil gagal dimuat. Periksa koneksi lalu coba lagi." : err.message);
    } finally {
      if (!job.signal.aborted) setBusy(false);
    }
  }, [navigate]);
  const pendingPoint = !!point && (point.latitude !== profile?.location.latitude || point.longitude !== profile?.location.longitude);
  useEffect(() => {
    if (screen === "paket" && pendingPoint && online) load(point);
  }, [screen, pendingPoint, online, point, load]);
  function forget() {
    try {
      removePack(); controller.current?.abort(); setBusy(false); setPack(null); setProfile(null);
      navigate("keluarga"); setPoint(null); setConfirmDelete(false); setError("");
    } catch { setError("Paket belum dapat dihapus dari perangkat."); }
  }
  const saved = pack?.profile === profile && !!profile;
  return <>
    <header className="bar"><div className="wrap top"><div className="brand"><img src="/icon-192.png" alt="" />Satu Atap</div>
      {!online && <span role="status">Offline</span>}
      <nav className="main-nav" aria-label="Navigasi utama">{destinations.map(({ id, label, icon }) =>
        <a href={"#" + id} key={id} aria-current={screen === id ? "page" : undefined}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icon}</svg>
          {label}
        </a>)}</nav></div></header>
    {screen === "paket" && pendingPoint && <main className="wrap empty"><h1 tabIndex="-1">Titik rumah pilihan</h1>
      <p>{coordinates(point)}</p>
      <p role="status">{online ? error || "Mengambil laporan untuk titik ini…" : "Hubungkan internet untuk mengambil laporan titik ini."}</p>
      {online && error && <button onClick={() => load(point)}>Coba lagi</button>}
      {!online && profile && <button onClick={() => setPoint(profile.location)}>Buka paket rumah sebelumnya</button>}
    </main>}
    {screen === "paket" && !pendingPoint && profile && <main className="wrap result">
      <div className="hero"><p className="eyebrow">Paket siaga rumah</p>
        <h1 tabIndex="-1">{(profile.areaSource && profile.area) || "Titik rumah pilihan"}</h1>
        <p>{coordinates(profile.location)}</p>
        {profile.areaSource && profile.area && <small>Batas wilayah: geoBoundaries · BPS, WFP, OCHA ROAP (2020)</small>}
        {!profile.areaSource && <small>Perbarui data untuk mencocokkan nama wilayah dengan pin.</small>}
        {saved && <p className="receipt">{!online ? "Salinan offline" : "Tersimpan di perangkat"} · {stamp(pack.savedAt)}{online && ready && " · Siap dibuka offline"}</p>}
        {saved && online && !ready && <small>{problem || "Menyiapkan akses offline…"}</small>}
      </div>
      <div className="tools">{online && <><a className="secondary action-link" href="#lokasi">Ubah titik rumah</a>
        <button className="link" disabled={busy} onClick={() => load(profile.location)}>{busy ? "Memperbarui…" : "Perbarui data"}</button></>}</div>
      {error && <p role="alert">{error}</p>}
      <Report profile={profile} online={online}/>
      {pack && <div className="delete">{confirmDelete ? <>Hapus lokasi dan laporan rumah dari perangkat ini? <button onClick={forget}>Ya, hapus</button> <button onClick={() => setConfirmDelete(false)}>Batal</button></> :
        <button className="link" onClick={() => setConfirmDelete(true)}>Hapus paket dari perangkat</button>}</div>}
    </main>}
    {screen === "paket" && !pendingPoint && !profile && <main className="wrap empty"><h1 tabIndex="-1">Belum ada paket rumah</h1>
      <p>{online ? "Pilih lokasi rumah untuk melihat laporan gunung api dan profil bahaya di sekitarnya." : "Saat kembali online, pilih lokasi rumah untuk menyimpan laporannya."}</p>
      {online && <a className="action-link" href="#lokasi">Pilih lokasi rumah</a>}</main>}
    {screen === "lokasi" && (online ? <LocationPicker point={point} onPick={pick} onLoad={() => load(point)} busy={busy} error={error}/> :
      <main className="wrap empty"><h1 tabIndex="-1">Lokasi rumah</h1><p>Peta dan pencarian alamat bisa dibuka saat terhubung ke internet.</p>
        <a className="action-link" href={profile ? "#paket" : "#keluarga"}>{profile ? "Buka paket rumah" : "Buka rencana keluarga"}</a></main>)}
    {screen === "keluarga" && <main className="wrap family-page"><h1 tabIndex="-1">Rencana keluarga</h1>
      <FamilyPlan family={family} onSaved={setFamily} profile={profile} ready={ready}
        view={familyView ?? "home"} scenario={guides[scenarioId]} navigate={navigate}/></main>}
    {screen === "pantau" && <Monitor profile={profile} online={online} ready={ready}/>}
    {screen === "edukasi" && <DisasterEducation hazard={educationTopic} onHazardChange={setEducationTopic}/>}
    <footer className="wrap"><strong>MAGMA Indonesia, PVMBG</strong><span>Bukan kanal peringatan resmi PVMBG.</span></footer>
  </>;
}
createRoot(document.getElementById("root")).render(<App />);
