import React, { useEffect, useRef, useState } from "react";
import { removeFamily, updateFamily } from "./offline.js";
import FamilyMembers, { phoneLink } from "./FamilyMembers.jsx";
import FamilyExercise from "./FamilyExercise.jsx";
import { agreementLabel, validRecall } from "./recall.js";

const lists = [
  {
    title: "Sebelum bencana",
    source: "https://www.bnpb.go.id/berita/bnpb-gencarkan-kesiapsiagaan-masyarakat-melalui-buku-keluarga-siaga-bencana",
    sourceTitle: "BNPB · Keluarga Siaga Bencana",
    items: [
      ["prepare-meet", "Sepakati tempat bertemu jika keluarga terpisah."],
      ["prepare-route", "Telusuri jalur evakuasi dan tentukan jalur cadangan."],
      ["prepare-contact", "Bagikan nomor kontak penting kepada anggota keluarga."],
      ["prepare-bag", "Siapkan tas siaga dan sepakati siapa yang membawanya."],
      ["prepare-practice", "Latih pembagian tugas, termasuk siapa yang mendampingi anggota yang perlu bantuan."]
    ]
  },
  {
    title: "Masa pemulihan",
    source: "https://perpustakaan.bnpb.go.id/inlislite/uploaded_files/temporary/DigitalCollection/M2JlYjNjMjg5NjBjOGQyMWUyODA2ZGU1NWMwYjQzYTE1NGNiZGUzYQ%3D%3D.pdf#page=11",
    sourceTitle: "BNPB · Buku Saku Tanggap Tangkas Tangguh, bagian pascagempa",
    items: [
      ["recover-family", "Periksa kondisi anggota keluarga dan catat siapa yang perlu bantuan."],
      ["recover-missing", "Pastikan keberadaan anggota keluarga. Jika ada yang belum ditemukan, laporkan kepada petugas."],
      ["recover-damage", "Sampaikan kerusakan atau kehilangan yang diketahui kepada posko atau petugas setempat."],
      ["recover-news", "Periksa pengumuman resmi untuk mengetahui arahan selanjutnya."]
    ]
  }
];

export default function FamilyPlan({ family, onSaved, profile, ready, view, scenario, navigate }) {
  const [shareDetails, setShareDetails] = useState(false);
  const section = useRef(null);
  const lastView = useRef(view);
  useEffect(() => {
    if (lastView.current !== view) {
      section.current?.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    }
    lastView.current = view;
  }, [view]);
  const [tab, setTab] = useState("Rencana");
  const [editing, setEditing] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [message, setMessage] = useState("");
  const [phase, setPhase] = useState(0);
  const [unsaved, setUnsaved] = useState({});
  const draft = { ...family, ...unsaved };
  const text = key => typeof draft[key] === "string" ? draft[key] : "";
  const hasPlan = ["meeting", "backup", "contact", "phone", "pickup", "notes"].some(key => text(key).trim());
  const summary = <dl className="plan-summary">
    <div><dt>Titik kumpul</dt><dd>{text("meeting").trim() || "Belum ditentukan"}</dd></div>
    {text("backup").trim() && <div><dt>Titik kumpul cadangan</dt><dd>{text("backup")}</dd></div>}
    <div><dt>Kontak darurat</dt><dd>{text("contact").trim() || "Belum diisi"}</dd></div>
    {text("phone") && <div><dt>Nomor telepon</dt><dd>{phoneLink(text("phone")) ? <a href={phoneLink(text("phone"))}>Telepon {text("phone")}</a> : text("phone")}</dd></div>}
    <div><dt>Kesepakatan penjemputan</dt><dd>{text("pickup").trim() || "Belum ditentukan"}</dd></div>
    {view === "kartu" && text("notes").trim() && <div><dt>Catatan keluarga</dt><dd>{text("notes")}</dd></div>}
  </dl>;
  const members = draft.members ?? {};
  const recall = validRecall(family?.recall) ? family.recall : null;
  const review = recall?.review.length ? recall.review : [];
  const duties = Object.values(members).filter(member => member.duty);
  const zones = (profile?.hazards ?? []).filter(h => h.detail && !/di luar zona|belum tersedia/i.test(h.detail));
  const preparation = [...lists[0].items, ...zones.map(h => ["zone-" + h.name, "Bahas laporan “" + h.name + "” di Paket rumah bersama keluarga."])];
  const planSteps = [
    { key: "meeting", label: "Tentukan titik kumpul", done: !!text("meeting").trim() },
    { key: "contact", label: "Tentukan kontak keluarga", done: !!(text("contact").trim() || phoneLink(text("phone"))) },
    { key: "members", label: "Tentukan tugas anggota keluarga", done: duties.length > 0 }
  ];
  const preparationDone = preparation.filter(([id]) => draft[id] === true).length;
  const score = preparationDone + planSteps.filter(step => step.done).length;
  const total = preparation.length + planSteps.length;
  const nextStep = planSteps.find(step => !step.done);
  const nextTask = preparation.find(([id]) => draft[id] !== true);
  const nextLabel = nextStep?.label || nextTask?.[1];
  const list = phase === 0 ? { ...lists[0], items: preparation } : lists[1];
  const done = list.items.filter(([id]) => draft[id] === true).length;
  const shareText = ["Kartu siaga keluarga · Satu Atap", text("meeting") && "Titik kumpul: " + text("meeting"),
    text("backup") && "Titik cadangan: " + text("backup"),
    shareDetails && text("contact") && "Kontak: " + text("contact"),
    shareDetails && text("phone") && "Telepon: " + text("phone"),
    shareDetails && text("pickup") && "Penjemputan: " + text("pickup"),
    ...duties.map(m => m.name + ": " + m.duty)].filter(Boolean).join("\n");
  function openView(next) {
    navigate(next === "home" ? "keluarga" : "keluarga/" + next);
    setEditing(false); setTab("Rencana"); setConfirmReset(false); setMessage(""); setShareDetails(false);
  }
  function nextAction() {
    setMessage(""); setConfirmReset(false);
    if (nextStep?.key === "members") { setTab("Anggota"); return; }
    if (nextStep) { setTab("Rencana"); setEditing(true); }
    else { setTab("Checklist"); setPhase(0); }
    requestAnimationFrame(() => document.getElementById("family-" + (nextStep?.key || nextTask?.[0]))?.focus());
  }
  async function share() {
    try {
      if (navigator.share) await navigator.share({ text: shareText });
      else { await navigator.clipboard.writeText(shareText); setMessage("Ringkasan disalin."); }
    } catch (err) {
      if (err.name !== "AbortError") setMessage("Pilih dan salin teks ringkasan di atas.");
    }
  }
  function change(key, value) {
    try {
      onSaved(updateFamily(key, value));
      setUnsaved(previous => {
        const next = { ...previous };
        delete next[key];
        return next;
      });
    } catch {
      setUnsaved(previous => ({ ...previous, [key]: value }));
    }
  }
  if (view === "home") {
    const practice = <section className="paper plan-card"><h2>Kalau kita terpisah</h2>
      <p>Ajak satu anggota keluarga membahas siapa yang dihubungi ketika kalian berada di tempat berbeda.</p>
      {review.length > 0 && <p className="recall-flag">Ada kesepakatan yang ditandai untuk dibahas lagi.</p>}
      <button className="plan-action" onClick={() => openView("latihan")}>{review.length ? "Latihan lagi" : "Latihan bersama"}</button></section>;
    return <div className="family family-start" ref={section} tabIndex={-1} aria-label="Pilihan keluarga">
      {!hasPlan && practice}
      <section className={hasPlan ? "paper plan-card" : "family-card-entry"}><h2>Kartu siaga keluarga</h2>
        {hasPlan ? summary : <p>Simpan kontak, tempat bertemu, dan pembagian tugas di perangkat ini.</p>}
        <button onClick={() => openView("kartu")}>Buka kartu keluarga</button>
        {ready && <small className="offline-receipt">Siap dibuka offline di perangkat ini.</small>}
      </section>
      {hasPlan && practice}
    </div>;
  }
  if (view === "latihan") return <div className="family" ref={section} tabIndex={-1} aria-label="Latihan bersama">
    <button className="back-family" onClick={() => openView("home")}>← Beranda keluarga</button>
    <FamilyExercise key={scenario?.name ?? "umum"} scenario={scenario} family={family} onSaved={onSaved}
      report={profile?.volcano?.report} onComplete={updated => { onSaved(updated); openView("kartu"); }}/>
  </div>;
  return <div className="family" ref={section} tabIndex={-1} aria-label="Kartu siaga keluarga">
    <button className="back-family" onClick={() => openView("home")}>← Beranda keluarga</button>
    <div><h2>Kartu siaga keluarga</h2>
      {family?.practicedAt && <p className="meta">Terakhir berlatih bersama · {new Date(family.practicedAt).toLocaleDateString("id-ID", { dateStyle: "long" })}
        {recall && " · Coba ingat bersama: " + recall.remembered + " dari " + recall.total + " sama"}</p>}</div>
    {review.length > 0 && <section className="recall-flag" aria-label="Perlu dibahas lagi">
      <p><strong>Perlu dibahas lagi:</strong> {review.includes("all") ? "seluruh kesepakatan" : review.map(agreementLabel).join(", ")}.</p>
      <div className="tools"><button className="plan-action" onClick={() => openView("latihan")}>Latihan lagi</button>
        <button className="link" onClick={() => change("recall", { ...recall, review: [] })}>Tandai sudah dibahas</button></div>
    </section>}
    {tab === "Checklist" && <section className="readiness" aria-labelledby="readiness-title">
      <div><h2 id="readiness-title">Kesiapan keluarga</h2><strong>{score} dari {total} selesai</strong></div>
      <progress aria-label="Persiapan selesai" value={score} max={total}/>
      {nextLabel && !(tab === "Rencana" && (editing || !hasPlan) && nextStep?.key === "meeting") &&
        <button className="next-step" onClick={nextAction}>{nextLabel} <span aria-hidden="true">→</span></button>}
      {!nextLabel && <p>Semua langkah persiapan sudah dicatat.</p>}
    </section>}
    {Object.keys(unsaved).length > 0 && <p role="alert">Sebagian perubahan belum tersimpan. Periksa ruang dan izin penyimpanan browser, lalu edit kembali isian tersebut.</p>}
    <div className="family-tabs" role="group" aria-label="Bagian rencana keluarga">{["Rencana","Anggota","Checklist"].map(label =>
      <button key={label} aria-pressed={tab === label} onClick={() => { setTab(label); setMessage(""); setConfirmReset(false); }}>{label}</button>)}</div>
    {tab === "Rencana" && <><section className="paper plan-card" aria-labelledby="plan-title">
      <h2 id="plan-title">{hasPlan || editing ? "Kesepakatan keluarga" : "Di mana kita bertemu?"}</h2>
      {editing ? <div className="plan-fields">
        <label>Titik kumpul<input id="family-meeting" autoFocus value={text("meeting")} maxLength={240} onChange={e => change("meeting", e.target.value)} placeholder="Tempat yang disepakati keluarga" /></label>
        <label>Titik kumpul cadangan<input value={text("backup")} maxLength={240} onChange={e => change("backup", e.target.value)} placeholder="Jika titik utama sulit dijangkau" /></label>
        <label>Kontak darurat<input id="family-contact" value={text("contact")} maxLength={240} onChange={e => change("contact", e.target.value)} placeholder="Siapa yang bisa dihubungi?" /></label>
        <label>Nomor telepon kontak<input type="tel" value={text("phone")} maxLength={32} onChange={e => change("phone", e.target.value)} /></label>
        <label>Kesepakatan penjemputan<input value={text("pickup")} maxLength={240} onChange={e => change("pickup", e.target.value)} /></label>
        {text("phone") && !phoneLink(text("phone")) && <small>Masukkan nomor telepon agar bisa diketuk untuk menelepon.</small>}
        <label>Catatan keluarga<textarea rows={3} value={text("notes")} maxLength={2000} onChange={e => change("notes", e.target.value)} placeholder="Misalnya, siapa yang membawa tas siaga?" /></label>
        <small>Perubahan tersimpan otomatis di perangkat ini.</small>
      </div> : hasPlan ? summary : <p>Kalau terpisah, di mana keluarga akan berkumpul dan siapa yang bisa dihubungi?</p>}
      <button className="plan-action" onClick={() => setEditing(!editing)}>{editing ? "Lihat ringkasan" : hasPlan ? "Ubah rencana" : "Isi rencana keluarga"}</button>
    </section>
    {(hasPlan || duties.length > 0) && !editing && <details className="paper family-share">
      <summary>Bagikan kartu keluarga</summary>
      {(text("contact") || text("phone") || text("pickup")) && <label className="scope-filter"><input type="checkbox" checked={shareDetails} onChange={e => setShareDetails(e.target.checked)}/> Sertakan kontak dan penjemputan</label>}
      <pre>{shareText}</pre><button disabled={!shareText.includes("\n")} onClick={share}>{navigator.share ? "Bagikan ringkasan" : "Salin ringkasan"}</button>
      {message && <p role="status">{message}</p>}</details>}
    <a className="family-location" href={profile ? "#paket" : "#lokasi"}>{profile ? "Lihat laporan di sekitar rumah" : "Pilih lokasi untuk melihat bahaya di sekitar rumah"} →</a>
    {Object.keys(family || {}).length > 0 && <div className="delete">{confirmReset ? <>
      <p>Hapus rencana, anggota, catatan kabar, dan semua centang keluarga dari perangkat ini?</p>
      <button onClick={() => {
        try { removeFamily(); onSaved({}); setUnsaved({}); setEditing(false); setConfirmReset(false); setMessage(""); }
        catch { setMessage("Rencana belum dapat dihapus."); }
      }}>Ya, hapus rencana</button> <button onClick={() => setConfirmReset(false)}>Batal</button>
      {message && <p role="status">{message}</p>}</> :
      <button className="link" onClick={() => { setMessage(""); setConfirmReset(true); }}>Hapus rencana keluarga</button>}</div>}
    </>}
    {tab === "Anggota" && <FamilyMembers members={members} onSaved={onSaved}/>}
    {tab === "Checklist" && <section className="paper family-checks" aria-labelledby="checks-title">
      <h2 id="checks-title">Checklist keluarga</h2>
      <div className="phase-switch" role="group" aria-label="Tahap checklist">
        {lists.map((item, index) => <button key={item.title} aria-pressed={index === phase} onClick={() => setPhase(index)}>{item.title}</button>)}
      </div>
      <p className="meta" role="status">{done} dari {list.items.length} selesai</p>
      <ul className="tasks">{list.items.map(([id, label]) => <li key={id}><label className="task">
        <input id={"family-" + id} type="checkbox" checked={draft[id] === true} onChange={e => change(id, e.target.checked)} /><span>{label}</span>
      </label></li>)}</ul>
      <a className="meta" href={list.source}>{list.sourceTitle} ↗</a>
    </section>}
  </div>;
}
