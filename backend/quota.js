import { read, save } from "./storage.js";

// One backend process owns this volume. Reserve before sending, including failed requests.
const limit = Number(process.env.MAGMA_REQUEST_BUDGET ?? 4500);
if (!Number.isInteger(limit) || limit < 0 || limit > 5000) throw new Error("Invalid MAGMA_REQUEST_BUDGET");
let queue = Promise.resolve();

async function reserve() {
  const hour = Math.floor(Date.now() / 3600000);
  const usage = (await read("request-budget")) ?? {};
  for (const key of Object.keys(usage)) {
    if (Number(key) < hour - 24) delete usage[key];
  }
  if (Object.values(usage).reduce((sum, count) => sum + count, 0) >= limit) {
    throw new Error("Local MAGMA budget reached");
  }
  usage[hour] = (usage[hour] ?? 0) + 1;
  await save("request-budget", usage);
}

export async function magmaFetch(url, options) {
  const reservation = queue.then(reserve);
  queue = reservation.catch(() => {});
  await reservation;
  return fetch(url, { ...options, redirect: "error" });
}
