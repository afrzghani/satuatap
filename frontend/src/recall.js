// Agreements a family practises remembering together, in the order they are asked.
export const agreements = [
  ["meeting", "Di mana titik kumpul utama kita?", "Tempat yang mudah dicapai semua anggota keluarga"],
  ["contact", "Siapa kontak penghubung keluarga?", "Misalnya, orang dewasa yang kalian sepakati"],
  ["pickup", "Bagaimana kesepakatan penjemputannya?", "Untuk anak sekolah, ikuti prosedur penjemputan sekolah"],
  ["backup", "Di mana titik temu cadangan?", "Tempat yang sama-sama kalian kenal"]
];

export function agreementLabel(key) {
  return { meeting: "Titik kumpul", contact: "Kontak penghubung", pickup: "Penjemputan", backup: "Titik temu cadangan" }[key] ?? key;
}

// Only agreements that have an answer can be recalled.
export function recallItems(family) {
  return agreements.filter(([key]) => typeof family?.[key] === "string" && family[key].trim())
    .map(([key, question]) => ({ key, question, answer: family[key].trim() }));
}

// marks: { [key]: "same" | "different" }. Every item must be marked before a result exists.
export function recallResult(items, marks) {
  if (!items.length || items.some(item => marks[item.key] !== "same" && marks[item.key] !== "different")) return null;
  const review = items.filter(item => marks[item.key] === "different").map(item => item.key);
  return { total: items.length, remembered: items.length - review.length, review };
}

// Stored on the family record. A marked review keeps every agreement that was recalled differently;
// if all matched but the family still marks it, the whole practice is flagged.
export function recallRecord(result, markForReview, at = new Date().toISOString()) {
  return { at, total: result.total, remembered: result.remembered,
    review: markForReview ? (result.review.length ? result.review : ["all"]) : [] };
}

export function validRecall(recall) {
  return !!recall && Number.isFinite(Date.parse(recall.at)) && Number.isInteger(recall.total) && recall.total > 0 &&
    Number.isInteger(recall.remembered) && recall.remembered >= 0 && recall.remembered <= recall.total &&
    Array.isArray(recall.review);
}
