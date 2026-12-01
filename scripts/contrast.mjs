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
  page: "#F6F8FC", surface: "#FFFFFF", surface2: "#EEF4FF",
  ink: "#0A1428", muted: "#3F4B63", subtle: "#5A6680",
  blue: "#1D4FC4", ring: "#1D4FC4", blueText: "#1D4FC4", field: "#7A869E", line: "#DCE3EE",
  er: "#C42B34", erText: "#B0242D", okText: "#0A6B52", mint: "#19C39C",
  erSoft: "#FDECEE", mintSoft: "#E2F8F1",
  onPrimary: "#FFFFFF", amberText: "#8A5300",
};
export const DARK = {
  page: "#0B1220", surface: "#121B2D", surface2: "#18243B",
  ink: "#EEF2F9", muted: "#C3CCDC", subtle: "#A3AFC4",
  blue: "#2F5FD0", ring: "#7DA6FF", blueText: "#9BBCFF", field: "#6E7D98", line: "#27344D",
  er: "#C42B34", erText: "#FF8A8F", okText: "#5FE0BD", mint: "#19C39C",
  erSoft: "#3A1418", mintSoft: "#10352C",
  onPrimary: "#FFFFFF", amberText: "#F6C46A",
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
  ["#FFFFFF", "#0E2350", 7, "White text on deep navy (hero band, footer)"],
  ["#C9D6EE", "#0E2350", 7, "Soft text on deep navy (footer)"],
  ["#FFFFFF", "#173F9E", 7, "White on cobalt-deep"],
  ["#FFFFFF", "#245FB6", 4.5, "White on hero-bg worst case (radial over gradient end)"],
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
