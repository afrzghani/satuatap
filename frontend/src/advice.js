// Keep qualifications and geographic limits in the same item as the original instruction.
export function adviceItems(advice) {
  // Some reports start with a bare "Rekomendasi" heading line; it is not an instruction.
  return advice.trim().replace(/^rekomendasi[ \t]*:?[ \t]*\r?\n/i, "").split(/\r?\n(?=[ \t]*\d{1,2}[.)][ \t]+)/)
    .map(part => part.trim().replace(/^\d{1,2}[.)][ \t]+/, "")).filter(Boolean);
}

// Distances, radii, sectors and river names define where a prohibition applies.
const placeLimit = /\d+(?:[.,]\d+)?\s*(?:km|kilometer|meter|m)\b|\bradius\b|\b(?:sungai|kali|besuk|lembah|sektor)\b/i;
const publicInstruction = /\b(masyarakat|warga|pengunjung|pendaki|wisatawan|dilarang|diimbau)\b|^(tidak|jangan|mewaspadai|menjauhi|menghindari|mengantisipasi)\b/i;

export function safetyIndices(items) {
  return items.flatMap((item, index) => placeLimit.test(item) || publicInstruction.test(item) ? [index] : []);
}

export function validSelection(indices, length) {
  return Array.isArray(indices) && indices.length > 0 && indices.length <= 3 &&
    indices.every(i => Number.isInteger(i) && i >= 0 && i < length) &&
    new Set(indices).size === indices.length;
}

export function sourceHighlights(items) {
  if (items.length <= 3) return items;
  // Never drop an item that limits where or how people may be active; drop only background notes.
  const indices = safetyIndices(items);
  // If there is no clear public instruction, keep the complete source in view.
  return indices.length ? indices.map(i => items[i]) : items;
}

// An AI selection may add context but must not hide a safety item.
export function withSafetyItems(indices, items) {
  return [...new Set([...indices, ...safetyIndices(items)])].sort((a, b) => a - b);
}

export function everydayWording(text) {
  return text.replace(/^Masyarakat agar\b/i, "Warga diminta untuk")
    .replace(/\bmasyarakat diimbau\b/gi, "Warga diimbau")
    .replace(/\bkegiatan apapun\b/gi, "kegiatan apa pun")
    .replace(/\bmelakukan (?:kegiatan|aktivitas) apa pun\b/gi, "berkegiatan")
    .replace(/\bdaerah potensi bahaya\b/gi, "wilayah yang berpotensi terkena bahaya")
    .replace(/\bawanpanas\b/gi, "awan panas")
    .replace(/\bsejauh maksimal\b/gi, "hingga")
    .replace(/\bdiimbau untuk senantiasa\b/gi, "diimbau untuk selalu");
}
