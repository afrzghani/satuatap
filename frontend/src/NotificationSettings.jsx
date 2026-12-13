import React, { useEffect, useState } from "react";

const settingKey = "satu-atap:notifications";
// Some browsers and networks never answer a push subscription; do not leave the button stuck.
function withTimeout(promise, ms, message) {
  let timer;
  return Promise.race([promise, new Promise((_, reject) => { timer = setTimeout(() => reject(Error(message)), ms); })])
    .finally(() => clearTimeout(timer));
}
function readSetting() {
  try { return JSON.parse(localStorage.getItem(settingKey)); } catch { return null; }
}

export default function NotificationSettings({ volcano, ready, online }) {
  const [setting, setSetting] = useState(readSetting);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const supported = window.isSecureContext && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
  const enabled = !!setting?.name;
  const code = volcano?.code || volcano?.report?.summaryKey?.split("/")[0];
  useEffect(() => {
    if (enabled && supported && Notification.permission !== "granted") setError("Izin notifikasi dinonaktifkan di pengaturan browser.");
  }, [enabled, supported]);
  async function toggle() {
    setBusy(true); setError("");
    try {
      if (!enabled && await Notification.requestPermission() !== "granted") throw Error("Izin notifikasi belum diberikan. Kamu tetap bisa membaca laporan di Pantau.");
      const device = setting?.device || crypto.randomUUID();
      if (!setting?.device) localStorage.setItem(settingKey, JSON.stringify({ device }));
      const reg = await navigator.serviceWorker.ready;
      let sub = await reg.pushManager.getSubscription();
      if (!enabled && !sub) {
        const res = await fetch("/api/notifications/key");
        if (!res.ok) throw Error("Kunci notifikasi belum tersedia.");
        const { key } = await res.json();
        const bytes = Uint8Array.from(atob(key.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
        sub = await withTimeout(reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes }), 20000,
          "Browser belum menanggapi permintaan notifikasi. Periksa koneksi atau pengaturan browser, lalu coba lagi.");
      }
      const res = await fetch("/api/notifications", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ device, code: enabled ? null : code, subscription: enabled ? null : sub }) });
      if (!res.ok) throw Error("Pengaturan belum tersimpan di server. Coba lagi saat terhubung.");
      const next = enabled ? { device } : { device, name: volcano.name };
      localStorage.setItem(settingKey, JSON.stringify(next)); setSetting(next);
      if (enabled && sub) await sub.unsubscribe();
    } catch (err) { setError(err.name === "Error" ? err.message : "Notifikasi belum bisa diatur. Periksa izin dan koneksi browser."); }
    finally { setBusy(false); }
  }
  return <section className="notification-row"><div><h2>Notifikasi gunung api</h2>
    <p>{enabled ? "Mengikuti Gunung " + setting.name + "." : !supported ? "Browser ini belum mendukung Web Push." :
      !code ? "Buka paket rumah dahulu untuk memilih gunung terdekat." :
      !ready ? "Notifikasi tersedia setelah aplikasi offline siap pada versi produksi." :
      "Dapatkan kabar letusan atau perubahan tingkat aktivitas Gunung " + volcano.name + "."}</p></div>
    {supported && (code || enabled) && <button disabled={busy || !ready || !online} onClick={toggle}>{busy ? "Memproses…" : enabled ? "Matikan" : "Aktifkan"}</button>}
    {error && <p role="status">{error}</p>}</section>;
}
