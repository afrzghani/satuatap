import React, { useState } from "react";
import { updateFamilyFields } from "./offline.js";
import { agreementLabel, agreements, recallItems, recallRecord, recallResult } from "./recall.js";

const saveError = "Kartu belum tersimpan. Jawaban masih ada di layar ini. Periksa penyimpanan lalu coba lagi.";

export default function FamilyExercise({ family, report, scenario, onSaved, onComplete }) {
  const [step, setStep] = useState("question");
  const [edits, setEdits] = useState({});
  const [error, setError] = useState("");
  const [items, setItems] = useState([]);
  const [index, setIndex] = useState(0);
  const [shown, setShown] = useState(false);
  const [marks, setMarks] = useState({});
  const value = key => edits[key] ?? family?.[key] ?? "";
  const requiredKey = scenario?.field ?? "contact";
  const fields = scenario ? agreements.filter(([key]) => key === requiredKey) : agreements;

  function hasAnswer() {
    if (value(requiredKey).trim()) return true;
    setError("Isi kesepakatan untuk " + agreementLabel(requiredKey).toLowerCase() + " terlebih dahulu.");
    return false;
  }

  function saveAgreement(extra = {}) {
    const changes = Object.fromEntries(Object.entries(edits).map(([key, val]) => [key, val.trim()]));
    return updateFamilyFields(() => ({ ...changes, ...extra }));
  }
  function finish(event) {
    event.preventDefault();
    if (!hasAnswer()) return;
    try { onComplete(saveAgreement({ practicedAt: new Date().toISOString() })); }
    catch { setError(saveError); }
  }
  function startRecall(event) {
    const form = event.currentTarget.form;
    if (!form.reportValidity() || !hasAnswer()) return;
    try {
      const saved = saveAgreement();
      onSaved(saved);
      const answers = recallItems(saved);
      setEdits({});
      setItems(scenario ? answers.filter(answer => answer.key === requiredKey) : answers);
      setIndex(0); setShown(false); setMarks({}); setError("");
      setStep("recall");
    } catch { setError(saveError); }
  }
  function mark(key, answer) {
    setMarks({ ...marks, [key]: answer });
  }
  function next() {
    if (index + 1 < items.length) { setIndex(index + 1); setShown(false); }
    else setStep("result");
  }
  function complete(markForReview) {
    const result = recallResult(items, marks);
    try {
      onComplete(updateFamilyFields(() => ({ practicedAt: new Date().toISOString(), recall: recallRecord(result, markForReview) })));
    } catch { setError("Hasil latihan belum tersimpan. Periksa penyimpanan lalu coba lagi."); }
  }

  const item = items[index];
  const result = step === "result" ? recallResult(items, marks) : null;
  return <section className="paper exercise">
    <h2>{step === "recall" || step === "result" ? "Coba ingat bersama" : scenario ? "Latihan keluarga · " + scenario.name : "Kalau kita terpisah"}</h2>
    {step === "question" && <>
      <p className="exercise-question">{scenario?.question ?? "Satu orang sedang di sekolah, yang lain di tempat kerja. Kalau telepon sulit tersambung, siapa yang akan kalian coba hubungi?"}</p>
      <p>Jawab bergantian sebelum membuka kartu, lalu bandingkan jawaban kalian.</p>
      <button className="plan-action" onClick={() => setStep("agree")}>Kami sudah menjawab</button>
    </>}
    {step === "agree" && <form className="practice-form" onSubmit={finish}>
      <p>{scenario ? "Bandingkan jawaban kalian. Kesepakatan di bawah ini tersimpan di kartu keluarga dan juga digunakan dalam latihan lain." :
        "Apakah jawaban kalian sama? Bahas perbedaannya, lalu tulis kesepakatan yang bisa kalian ingat bersama."}</p>
      {fields.map(([key, label, hint], index) => <label key={key}>{label}{key !== requiredKey && " (opsional)"}
        <input autoFocus={index === 0} maxLength={240} required={key === requiredKey} value={value(key)}
          placeholder={hint} onChange={e => setEdits({ ...edits, [key]: e.target.value })}/></label>)}
      {error && <p role="alert">{error}</p>}
      <div className="tools">
        <button type="button" className="plan-action" onClick={startRecall}>Coba ingat bersama</button>
        <button>Simpan ke kartu keluarga</button>
      </div>
      <small>Coba ingat bersama menyembunyikan jawaban agar kalian bisa menceritakannya kembali tanpa melihat.</small>
    </form>}
    {step === "recall" && item && <div className="recall" aria-live="polite">
      <p className="meta">Kesepakatan {index + 1} dari {items.length}</p>
      <p className="exercise-question">{item.question}</p>
      {!shown ? <>
        <p>Satu orang menceritakan jawabannya tanpa melihat layar. Setelah itu buka jawaban yang tersimpan.</p>
        <button className="plan-action" onClick={() => setShown(true)}>Tampilkan jawaban</button>
      </> : <>
        <p className="recall-answer">{item.answer}</p>
        <div className="recall-choice" role="group" aria-label="Apakah jawabannya sama?">
          <button aria-pressed={marks[item.key] === "same"} onClick={() => mark(item.key, "same")}>Sama</button>
          <button aria-pressed={marks[item.key] === "different"} onClick={() => mark(item.key, "different")}>Berbeda</button>
        </div>
        {marks[item.key] && <button className="plan-action" onClick={next}>{index + 1 < items.length ? "Kesepakatan berikutnya" : "Lihat hasil"}</button>}
      </>}
    </div>}
    {step === "result" && result && <div className="recall">
      <p className="exercise-question">{result.remembered} dari {result.total} kesepakatan diingat sama.</p>
      {result.review.length ? <p>Bahas lagi: {result.review.map(agreementLabel).join(", ")}. Sepakati ulang jawabannya, lalu ubah kartu keluarga bila perlu.</p>
        : <p>Semua kesepakatan diingat sama. Ulangi latihan ini sesekali agar tetap ingat.</p>}
      {error && <p role="alert">{error}</p>}
      <div className="tools">
        <button className="plan-action" onClick={() => complete(false)}>Simpan hasil</button>
        <button onClick={() => complete(true)}>Tandai untuk dibahas lagi</button>
      </div>
    </div>}
    {step === "recall" && !item && <p>Belum ada kesepakatan untuk diingat. <button className="link" onClick={() => setStep("agree")}>Isi kesepakatan</button></p>}
    {report?.value?.advice && (!scenario || scenario.name === "Erupsi gunung api") && step !== "recall" && <details><summary>Bahas laporan gunung di sekitar rumah</summary>
      <small>MAGMA Indonesia, PVMBG · Laporan {report.value.date}</small>
      <p className="advice">{report.value.advice}</p>
      <p>Tempat mana yang kalian kenal dalam laporan ini? Apa yang perlu ditanyakan kepada petugas setempat?</p>
    </details>}
  </section>;
}
