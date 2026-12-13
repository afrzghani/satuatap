// Keep qualifications and geographic limits in the same item as the original instruction.
export function adviceItems(advice) {
  return advice.trim().split(/\r?\n(?=[ \t]*\d{1,2}[.)][ \t]+)/)
    .map(part => part.trim().replace(/^\d{1,2}[.)][ \t]+/, "")).filter(Boolean);
}

export function validSelection(indices, length) {
  return Array.isArray(indices) && indices.length > 0 && indices.length <= 3 &&
    indices.every(i => Number.isInteger(i) && i >= 0 && i < length) &&
    new Set(indices).size === indices.length;
}

export function sourceHighlights(items) {
  if (items.length <= 3) return items;
  const indices = new Set([0]);
  for (const [index, item] of items.entries()) {
    if (/\b(masyarakat|warga|pengunjung|pendaki|wisatawan|dilarang|diimbau)\b/i.test(item)) indices.add(index);
    if (indices.size === 3) break;
  }
  // If there is no clear public instruction, keep the complete source in view.
  return indices.size > 1 ? [...indices].map(i => items[i]) : items;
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
