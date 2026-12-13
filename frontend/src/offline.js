import { useEffect, useState } from "react";

const storageKey = "sigap:pack:v1:live";
export const summaryStorageKey = "satu-atap:report-summary:v1";

export function readPack() {
  try {
    const pack = JSON.parse(localStorage.getItem(storageKey));
    const p = pack?.profile;
    if (pack?.version !== 1 || !Number.isFinite(Date.parse(pack.savedAt)) ||
        p?.mode !== "live" || !Array.isArray(p.hazards) ||
        !Number.isFinite(p.location?.latitude) || !Number.isFinite(p.location?.longitude)) return null;
    if (p.hazards.some(h => typeof h?.name !== "string" || typeof h.detail !== "string")) return null;
    if (p.volcano && (!Number.isFinite(p.volcano.distanceKm) || typeof p.volcano.name !== "string" ||
        (p.volcano.report && typeof p.volcano.report.value?.advice !== "string"))) return null;
    return pack;
  } catch {
    return null;
  }
}

export function storePack(profile) {
  if (profile.mode !== "live") throw new Error("Invalid profile");
  const pack = { version: 1, savedAt: new Date().toISOString(), profile, family: readFamily() };
  localStorage.setItem(storageKey, JSON.stringify(pack));
  return pack;
}

export function readFamily() {
  try {
    const pack = JSON.parse(localStorage.getItem(storageKey));
    return pack?.version === 1 ? pack.family ?? {} : {};
  } catch {
    return {};
  }
}

export function updateFamily(field, value) {
  return updateFamilyFields(family => ({
    [field]: typeof value === "function" ? value(family[field]) : value
  }));
}

export function updateFamilyFields(changes) {
  const pack = JSON.parse(localStorage.getItem(storageKey)) ?? { version: 1 };
  const family = { ...pack.family, ...changes(pack.family ?? {}) };
  localStorage.setItem(storageKey, JSON.stringify({ ...pack, family }));
  return family;
}

export function removePack() {
  const family = readFamily();
  localStorage.removeItem(summaryStorageKey);
  if (Object.keys(family).length) localStorage.setItem(storageKey, JSON.stringify({ version: 1, family }));
  else localStorage.removeItem(storageKey);
}

export function removeFamily() {
  const pack = JSON.parse(localStorage.getItem(storageKey));
  if (pack?.profile) localStorage.setItem(storageKey, JSON.stringify({ ...pack, family: {} }));
  else localStorage.removeItem(storageKey);
}

export function useOfflineSupport() {
  const [online, setOnline] = useState(navigator.onLine);
  const [ready, setReady] = useState(false);
  const [problem, setProblem] = useState("");
  useEffect(() => {
    let mounted = true;
    const update = () => setOnline(navigator.onLine);
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    async function register() {
      if (!import.meta.env.PROD) {
        setProblem("Paket offline tersedia pada versi produksi lokal.");
        return;
      }
      if (!navigator.serviceWorker || !window.isSecureContext) {
        setProblem("Penyimpanan offline memerlukan browser yang mendukung HTTPS atau localhost.");
        return;
      }
      try {
        const reg = await navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" });
        const worker = reg.installing || reg.waiting;
        if (worker && !reg.active) {
          await new Promise((resolve, reject) => {
            function check() {
              if (worker.state === "activated" || worker.state === "redundant") {
                worker.removeEventListener("statechange", check);
                if (worker.state === "activated") resolve();
                else reject(new Error("Install failed"));
              }
            }
            worker.addEventListener("statechange", check);
            check();
          });
        }
        await navigator.serviceWorker.ready;
        if (mounted) setReady(true);
      } catch {
        if (mounted) setProblem("Aplikasi belum siap dibuka offline. Hubungkan internet lalu muat ulang.");
      }
    }
    register();
    return () => {
      mounted = false;
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);
  return { online, ready, problem };
}
