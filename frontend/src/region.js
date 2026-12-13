// MAGMA earthquake reports often name the province by a short form, e.g. "TOMOHON-SULUT" or "GUNUNGKIDUL-DIY".
const shortNames = {
  "aceh": ["nad"],
  "sumatera utara": ["sumut"],
  "sumatera barat": ["sumbar"],
  "sumatera selatan": ["sumsel"],
  "kepulauan riau": ["kepri"],
  "kepulauan bangka belitung": ["babel"],
  "dki jakarta": ["jakarta"],
  "jawa barat": ["jabar"],
  "jawa tengah": ["jateng"],
  "daerah istimewa yogyakarta": ["diy", "yogyakarta"],
  "di yogyakarta": ["diy", "yogyakarta"],
  "jawa timur": ["jatim"],
  "nusa tenggara barat": ["ntb"],
  "nusa tenggara timur": ["ntt"],
  "kalimantan barat": ["kalbar"],
  "kalimantan tengah": ["kalteng"],
  "kalimantan selatan": ["kalsel"],
  "kalimantan timur": ["kaltim"],
  "kalimantan utara": ["kaltara"],
  "sulawesi utara": ["sulut"],
  "sulawesi tengah": ["sulteng"],
  "sulawesi selatan": ["sulsel"],
  "sulawesi tenggara": ["sultra"],
  "sulawesi barat": ["sulbar"],
  "maluku utara": ["malut"],
  "papua barat": ["papuabrt", "pabar"]
};

export function regionMatches(text, region) {
  const name = region.trim().toLocaleLowerCase("id").replace(/^provinsi\s+/, "");
  if (!name) return true;
  const info = text.toLocaleLowerCase("id");
  if (info.includes(name)) return true;
  const words = new Set(info.split(/[^a-z]+/));
  return (shortNames[name] ?? []).some(short => words.has(short));
}
