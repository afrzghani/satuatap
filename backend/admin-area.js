import { readFile } from "node:fs/promises";
import { gunzipSync } from "node:zlib";

const rows = JSON.parse(gunzipSync(await readFile(new URL("./data/idn-adm2.json.gz", import.meta.url))));
const polygons = rows.flatMap(([name, parts]) => parts.map(rings => {
  let west = Infinity, south = Infinity, east = -Infinity, north = -Infinity;
  for (const [x, y] of rings[0]) {
    west = Math.min(west, x); east = Math.max(east, x);
    south = Math.min(south, y); north = Math.max(north, y);
  }
  return { name, rings, west, south, east, north };
}));

function contains(ring, x, y) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = ring[i], [c, d] = ring[j];
    if ((b > y) !== (d > y) && x < (c - a) * (y - b) / (d - b) + a) inside = !inside;
  }
  return inside;
}

export function districtAt(lat, lon) {
  for (const p of polygons) {
    if (lon < p.west || lon > p.east || lat < p.south || lat > p.north) continue;
    if (contains(p.rings[0], lon, lat) && !p.rings.slice(1).some(r => contains(r, lon, lat))) return p.name;
  }
  return "";
}

export function districtMatches(a, b) {
  const normalize = name => name.toLowerCase().replace(/^(kabupaten|kab\.?|kota)\s+/, "").trim();
  return normalize(a) === normalize(b);
}
