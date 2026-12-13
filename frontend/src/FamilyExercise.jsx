import React, { useState } from "react";
import { updateFamilyFields } from "./offline.js";

const fields = [
  ["contact", "Siapa kontak penghubung keluarga?", "Misalnya, orang dewasa yang kalian sepakati"],
  ["pickup", "Bagaimana kesepakatan penjemputannya?", "Untuk anak sekolah, ikuti prosedur penjemputan sekolah"],
  ["backup", "Di mana titik temu cadangan?", "Tempat yang sama-sama kalian kenal"]
];

export default function FamilyExercise({ family, report, onComplete }) {
  const [compare, setCompare] = useState(false);
  const [edits, setEdits] = useState({});
  const [error, setError] = useState("");
  const value = key => edits[key] ?? family?.[key] ?? "";
  function finish(event) {
    event.preventDefault();
    if (!value("contact").trim()) { setError("Sepakati satu kontak penghubung dulu."); return; }
    try {
      const changes = Object.fromEntries(Object.entries(edits).map(([key, val]) => [key, val.trim()]));
      const updated = updateFamilyFields(() => ({ ...changes, practicedAt: new Date().toISOString() }));
      onComplete(updated);
    } catch { setError("Kartu belum tersimpan. Jawaban masih ada di layar ini. Periksa penyimpanan lalu coba lagi."); }
  }
  return <section className="paper exercise">
    <h2>Kalau kita terpisah</h2>
    {!compare ? <>
      <p className="exercise-question">Satu orang sedang di sekolah, yang lain di tempat kerja. Kalau telepon sulit tersambung, siapa yang akan kalian coba hubungi?</p>
      <p>Jawab bergantian sebelum membuka kartu. Lalu bandingkan siapa yang kalian sebut dan di mana kalian berharap bertemu.</p>
      <button className="plan-action" onClick={() => setCompare(true)}>Kami sudah menjawab</button>
    </> : <form className="practice-form" onSubmit={finish}>
      <p>Apakah jawaban kalian sama? Bahas perbedaannya, lalu tulis kesepakatan yang bisa kalian ingat bersama.</p>
      {fields.map(([key, label, hint]) => <label key={key}>{label}{key !== "contact" && " (opsional)"}
        <input autoFocus={key === "contact"} maxLength={240} required={key === "contact"} value={value(key)}
          placeholder={hint} onChange={e => setEdits({ ...edits, [key]: e.target.value })}/></label>)}
      {error && <p role="alert">{error}</p>}
      <button className="plan-action">Simpan ke kartu keluarga</button>
    </form>}
    {report?.value?.advice && <details><summary>Bahas laporan gunung di sekitar rumah</summary>
      <small>MAGMA Indonesia, PVMBG · Laporan {report.value.date}</small>
      <p className="advice">{report.value.advice}</p>
      <p>Tempat mana yang kalian kenal dalam laporan ini? Apa yang perlu ditanyakan kepada petugas setempat?</p>
    </details>}
  </section>;
}
