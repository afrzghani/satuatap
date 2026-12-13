import React, { useState } from "react";
import { updateFamily } from "./offline.js";

const states = ["Belum ada kabar", "Sudah dihubungi", "Sudah berkumpul"];
const blank = { name: "", phone: "", duty: "" };

export function phoneLink(phone = "") {
  const value = phone.replace(/[\s().-]/g, "");
  return /^\+?\d{5,15}$/.test(value) ? "tel:" + value : undefined;
}

export default function FamilyMembers({ members, onSaved }) {
  const [editor, setEditor] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [error, setError] = useState("");
  const rows = Object.entries(members);
  function write(fn) {
    try {
      onSaved(updateFamily("members", current => fn({ ...current })));
      setError(""); return true;
    } catch {
      setError("Perubahan belum tersimpan. Periksa penyimpanan browser dan coba lagi."); return false;
    }
  }
  function submit(event) {
    event.preventDefault();
    const { id, name, phone, duty } = editor;
    if (!name.trim()) { setError("Isi nama panggilan anggota."); return; }
    if (phone.trim() && !phoneLink(phone)) { setError("Periksa nomor telepon atau kosongkan dulu."); return; }
    if (write(current => {
      if (id && !current[id]) throw Error("Missing member");
      current[id || crypto.randomUUID()] = { ...current[id], name: name.trim(), phone: phone.trim(), duty: duty.trim() };
      return current;
    })) setEditor(null);
  }
  return <section className="paper family-members">
    <div className="section-actions"><h2>Anggota keluarga</h2>
      {!editor && <button onClick={() => { setEditor(blank); setConfirm(null); setError(""); }}>Tambah anggota</button>}</div>
    {rows.length === 0 && !editor && <p className="meta">Catat siapa yang membawa perlengkapan, mendampingi anggota lain, atau menghubungi keluarga.</p>}
    {editor && <form className="member-form" onSubmit={submit}>
      <label>Nama panggilan<input autoFocus required maxLength={80} value={editor.name} onChange={e => setEditor({ ...editor, name: e.target.value })}/></label>
      <label>Nomor telepon (opsional)<input type="tel" maxLength={32} value={editor.phone} onChange={e => setEditor({ ...editor, phone: e.target.value })}/></label>
      <label>Tugas saat terpisah atau evakuasi<input maxLength={240} placeholder="Misalnya, membawa tas siaga" value={editor.duty} onChange={e => setEditor({ ...editor, duty: e.target.value })}/></label>
      <div className="tools"><button className="plan-action">{editor.id ? "Simpan perubahan" : "Tambahkan"}</button><button type="button" onClick={() => { setEditor(null); setError(""); }}>Batal</button></div>
    </form>}
    {error && <p role="alert">{error}</p>}
    {rows.length > 0 && <p className="meta">Kabar dicatat manual di perangkat ini. {rows.filter(([, m]) => m.status === states[2]).length} dari {rows.length} anggota tercatat berkumpul.</p>}
    <ul className="member-list">{rows.map(([id, m]) => <li key={id}>
      <div className="section-actions"><h3>{m.name}</h3>
        <button className="link" disabled={!!editor} aria-label={"Ubah anggota " + m.name} onClick={() => { setEditor({ ...blank, ...m, id }); setConfirm(null); setError(""); }}>Ubah</button></div>
      <p>{m.duty || "Tugas belum ditentukan."}</p>
      {phoneLink(m.phone) && <a className="call-member" href={phoneLink(m.phone)}>Telepon {m.name} · {m.phone}</a>}
      <label className="member-status">Kabar {m.name}
        <select value={m.status || states[0]} onChange={e => {
          const status = e.target.value;
          write(current => {
            if (!current[id]) throw Error("Missing member");
            current[id] = { ...current[id], status, checkedAt: new Date().toISOString() };
            return current;
          });
        }}>{states.map(state => <option key={state}>{state}</option>)}</select></label>
      {m.checkedAt && <small>Dicatat {new Date(m.checkedAt).toLocaleString("id-ID", {dateStyle:"medium",timeStyle:"short"})}</small>}
      {confirm === id ? <div className="delete">Hapus {m.name} beserta tugas dan catatan kabarnya?
        <div className="tools"><button onClick={() => { if (write(current => { delete current[id]; return current; })) setConfirm(null); }}>Ya, hapus anggota</button>
        <button onClick={() => setConfirm(null)}>Batal</button></div></div> :
        <button className="link remove-member" disabled={!!editor} onClick={() => setConfirm(id)}>Hapus anggota</button>}
    </li>)}</ul>
  </section>;
}
