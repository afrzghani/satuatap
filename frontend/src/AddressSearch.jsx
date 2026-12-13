import React, { useEffect, useRef, useState } from "react";

export default function AddressSearch({ onChoose }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const active = useRef(null);
  useEffect(() => () => active.current?.abort(), []);

  async function search(event) {
    event.preventDefault();
    active.current?.abort();
    const controller = new AbortController();
    active.current = controller;
    setBusy(true); setMessage(""); setResults([]);
    try {
      const response = await fetch("/api/address-search", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: query.trim() }), signal: controller.signal });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Pencarian gagal.");
      if (controller.signal.aborted) return;
      setResults(data.results);
      setMessage(data.results.length ? "Pilih alamat yang sesuai." : "Alamat belum ditemukan. Coba nama jalan dan kota, atau ketuk peta.");
    } catch (err) {
      if (!controller.signal.aborted) setMessage(err instanceof TypeError ? "Periksa koneksi internet lalu coba lagi." : err.message);
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  }
  return <section className="address-search" aria-label="Pencarian alamat">
    <form role="search" onSubmit={search}>
      <label htmlFor="address-query">Cari alamat rumah
        <input id="address-query" type="search" enterKeyHint="search" placeholder="Nama jalan, desa, atau kota" value={query}
          minLength={3} maxLength={160} onChange={e => {
            active.current?.abort(); setBusy(false); setQuery(e.target.value); setResults([]); setMessage("");
          }} /></label>
      <button disabled={busy || query.trim().length < 3}>{busy ? "Mencari…" : "Cari"}</button>
    </form>
    <small>Pencarian melalui Photon · © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a></small>
    {message && <p role="status">{message}</p>}
    {results.length > 0 && <ul>{results.map((r,i) => <li key={i}><button onClick={() => {
      onChoose(r); setQuery(r.title); setResults([]); setMessage("Titik dipilih. Ketuk peta jika posisi rumah perlu disesuaikan.");
    }}><strong>{r.title}</strong>{r.detail && <small>{r.detail}</small>}</button></li>)}</ul>}
  </section>;
}
