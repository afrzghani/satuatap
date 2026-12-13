// MAGMA sends the activity level as 1-4, "1"-"4", or a Roman numeral ("III", "Level III").
const levels = [
  null,
  { roman: "I", name: "Normal" },
  { roman: "II", name: "Waspada" },
  { roman: "III", name: "Siaga" },
  { roman: "IV", name: "Awas" }
];
const romans = { I: 1, II: 2, III: 3, IV: 4 };

export function levelNumber(status) {
  if (typeof status === "number") return Number.isInteger(status) && status >= 1 && status <= 4 ? status : null;
  if (typeof status !== "string") return null;
  const text = status.trim().replace(/^level\s+/i, "").replace(/\s*\(.*\)$/, "").toUpperCase();
  if (/^[1-4]$/.test(text)) return Number(text);
  return romans[text] ?? null;
}

export function levelLabel(status) {
  const level = levels[levelNumber(status)];
  return level ? "Level " + level.roman + " (" + level.name + ")" : null;
}
