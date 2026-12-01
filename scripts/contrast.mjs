// WCAG 2.2 contrast check for the site's colour pairs, in light and dark mode.
// Run: node scripts/contrast.mjs   (exits 1 if any pair is below its minimum)
// The token values here must match the :root and dark blocks in src/app/globals.css.

const hex = (h) => {
  const v = h.replace("#", "");
  return [0, 2, 4].map((i) => parseInt(v.slice(i, i + 2), 16) / 255);
};
const lin = (c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const lum = (h) => {
  const [r, g, b] = hex(h).map(lin);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const ratio = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};

export const LIGHT = {
  page: "#F4FAFC", surface: "#FFFFFF", surface2: "#E6F6FA",
  ink: "#082F45", muted: "#35566A", subtle: "#52707F",
  blue: "#176685", ring: "#176685", blueText: "#176685", field: "#6A8896", line: "#D3E7EE",
  er: "#C42B34", erText: "#B0242D", okText: "#0A6B52", mint: "#19C39C",
  erSoft: "#FDECEE", mintSoft: "#E2F8F1",
  onPrimary: "#FFFFFF", amberText: "#8A5300",
};
export const DARK = {
  page: "#061A26", surface: "#0B2534", surface2: "#0F2F42",
  ink: "#EAF6FA", muted: "#BCD3DD", subtle: "#98B4C1",
  blue: "#1F7799", ring: "#7FD3EA", blueText: "#7FD3EA", field: "#6A90A2", line: "#1E4357",
  er: "#C42B34", erText: "#FF8A8F", okText: "#5FE0BD", mint: "#19C39C",
  erSoft: "#3A1418", mintSoft: "#0F3A33",
  onPrimary: "#FFFFFF", amberText: "#F7C25A",
};

// [foreground, background, minimum, what]
const PAIRS = [
  ["ink", "page", 7, "Body text on page"],
  ["ink", "surface", 7, "Body text on cards"],
  ["ink", "surface2", 7, "Body text on tinted panels"],
  ["muted", "page", 7, "Secondary text (paragraphs) on page"],
  ["muted", "surface", 7, "Secondary text on cards"],
  ["muted", "surface2", 4.5, "Secondary text on tinted panels"],
  ["subtle", "surface", 4.5, "Captions and meta on cards"],
  ["subtle", "page", 4.5, "Captions and meta on page"],
  ["blueText", "surface", 4.5, "Links and eyebrows on cards"],
  ["blueText", "page", 4.5, "Links on page"],
  ["blueText", "surface2", 4.5, "Links on tinted panels"],
  ["onPrimary", "blue", 4.5, "Primary button label"],
  ["onPrimary", "er", 4.5, "ER button label"],
  ["erText", "surface", 4.5, "Emergency text on cards"],
  ["erText", "erSoft", 4.5, "Emergency text on er-soft panels"],
  ["okText", "surface", 4.5, "Open-now / success text"],
  ["okText", "mintSoft", 4.5, "Success text on mint-soft panels"],
  ["amberText", "surface", 4.5, "Amber accent text"],
  ["field", "surface", 3, "Form field border (UI component)"],
  ["field", "page", 3, "Form field border on page"],
  ["field", "surface2", 3, "Chip / field border on tinted panels (mist)"],
  ["line", "surface", 1, "Card border (decorative only, never a UI edge)"],
  ["line", "surface2", 1, "Divider on tinted panels (decorative only)"],
  ["ring", "surface", 3, "Focus ring / selected outline"],
  ["ring", "page", 3, "Focus ring on page"],
  ["blue", "surface", 3, "Primary button edge against card"],
  ["mint", "surface", 1, "Open dot (decorative, paired with text)"],
];

const fixed = [
  ["#FFFFFF", "#053F5C", 7, "White text on deep navy (footer, bands)"],
  ["#BFE3EE", "#053F5C", 7, "Soft text on deep navy (footer)"],
  ["#FFFFFF", "#04324A", 7, "White on navy gradient start"],
  ["#FFFFFF", "#0A5577", 4.5, "White on navy gradient end"],
  ["#FFFFFF", "#1F7799", 4.5, "White on hero-bg worst case (teal radial over gradient end)"],
  ["#FFFFFF", "#176685", 4.5, "White on teal band end"],
  ["#082F45", "#F7AD19", 4.5, "Navy label on amber button"],
  ["#082F45", "#9FE7F5", 7, "Navy text on palette aqua"],
  ["#053F5C", "#FFFFFF", 7, "Deep navy headings on white"],
];

let failed = 0;
const row = (mode, what, fg, bg, r, min) => {
  const ok = r >= min;
  if (!ok) failed++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${mode.padEnd(5)} ${r.toFixed(2).padStart(5)}:1  (min ${min})  ${what}  ${fg} on ${bg}`);
};
for (const [mode, t] of [["light", LIGHT], ["dark", DARK]]) {
  for (const [f, b, min, what] of PAIRS) row(mode, what, t[f], t[b], ratio(t[f], t[b]), min);
}
for (const [f, b, min, what] of fixed) row("both", what, f, b, ratio(f, b), min);
console.log(failed ? `\n${failed} pair(s) below minimum` : "\nAll pairs meet their minimum");
process.exitCode = failed ? 1 : 0;
