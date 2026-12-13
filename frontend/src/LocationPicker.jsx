import React, { useEffect, useRef, useState } from "react";
import L from "leaflet";
import AddressSearch from "./AddressSearch.jsx";
import "leaflet/dist/leaflet.css";

export function coordinates({ latitude, longitude }) {
  return [latitude, longitude].map(n => n.toFixed(4)).join(", ");
}

export default function LocationPicker({ point, onPick, onLoad, busy, error }) {
  const host = useRef(null);
  const map = useRef(null);
  const pin = useRef(null);
  const initial = useRef(point);
  const [tileError, setTileError] = useState(false);
  const [formError, setFormError] = useState("");
  const [placeName, setPlaceName] = useState("");
  const [locating, setLocating] = useState(false);
  const attempt = useRef(0);
  useEffect(() => {
    const position = initial.current;
    const instance = L.map(host.current, { scrollWheelZoom: false }).setView(
      position ? [position.latitude, position.longitude] : [-3, 118], position ? 11 : 5
    );
    map.current = instance;
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    }).on("tileerror", () => setTileError(true)).addTo(instance);
    instance.on("click", ({ latlng }) => {
      const { lat, lng } = latlng.wrap();
      attempt.current++; setLocating(false);
      onPick({ latitude: lat, longitude: lng });
      setPlaceName("");
      setFormError("");
    });
    return () => { attempt.current++; instance.remove(); pin.current = null; };
  }, [onPick]);
  useEffect(() => {
    if (!point) return;
    const latlng = [point.latitude, point.longitude];
    if (!map.current.getBounds().contains(latlng)) map.current.panTo(latlng);
    if (pin.current) pin.current.setLatLng(latlng);
    else pin.current = L.circleMarker(latlng, { radius: 9, color: "#fff", weight: 3, fillColor: "#165c49", fillOpacity: 1 }).addTo(map.current);
  }, [point]);
  function locate() {
    setFormError("");
    if (!navigator.geolocation) { setFormError("Lokasi perangkat tidak tersedia. Coba cari alamat rumah."); return; }
    const id = ++attempt.current;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(({ coords: { latitude, longitude } }) => {
      if (id !== attempt.current) return;
      setLocating(false);
      if (latitude < -11.5 || latitude > 6.5 || longitude < 94.5 || longitude > 141.5) {
        setFormError("Lokasi ini di luar cakupan Indonesia. Cari alamat rumahmu."); return;
      }
      onPick({ latitude, longitude }); setPlaceName("Lokasi perangkatmu");
      map.current.setView([latitude, longitude], 16);
    }, err => {
      if (id !== attempt.current) return;
      setLocating(false);
      setFormError(err.code === 1 ? "Izin lokasi belum diberikan. Cari alamat atau pilih rumah di peta." : "Lokasi belum ditemukan. Coba lagi atau cari alamat.");
    }, { timeout: 12000, maximumAge: 30000, enableHighAccuracy: true });
  }
  return <main className={"picker" + (point ? " has-point" : "")}>
    <section className="intro">
      <h1 tabIndex="-1">Di mana rumahmu?</h1>
      <p className="lead">Sedang di rumah? Pakai lokasi perangkatmu. Kalau sedang di tempat lain, cari alamat rumah.</p>
      <button className="locate" disabled={locating || busy} onClick={locate}><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3"/></svg>{locating ? "Mencari lokasi…" : "Pakai lokasi saya"}</button>
      {formError && <p role="alert">{formError}</p>}
    </section>
    <section className="mapcard" aria-label="Pilih lokasi">
      <AddressSearch onChoose={({ title, latitude, longitude }) => {
        attempt.current++; setLocating(false);
        setFormError(""); setPlaceName(title);
        onPick({ latitude, longitude });
        map.current.setView([latitude, longitude], 16);
      }}/>
      <div ref={host} className="map" aria-label="Peta lokasi rumah" />
      <div className="mapbody">
        <strong>{point ? placeName || "Titik rumah terpilih" : "Ketuk peta untuk memilih titik"}</strong>
        <p className="meta">{point ? "Ketuk peta jika titik rumah perlu digeser." : "Perbesar peta untuk menemukan rumahmu."}</p>
        {tileError && <p className="meta">Sebagian peta gagal dimuat. Kamu tetap bisa memakai lokasi perangkat atau mencari alamat.</p>}
        {point && <div className="location-actions">
          {error && <p role="alert">{error}</p>}
          <button className="primary" onClick={onLoad} disabled={busy || locating}>{busy ? "Memuat profil…" : "Buka paket rumah"}</button>
        </div>}
      </div>
    </section>
  </main>;
}
