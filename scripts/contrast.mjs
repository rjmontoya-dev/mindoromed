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
  onPrimary: "#FFFFFF", amberText: "#F6AD18",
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
  ["#082F45", "#F6AD18", 4.5, "Navy label on amber button"],
  ["#082F45", "#9FE7F5", 7, "Navy text on palette aqua"],
  ["#053F5C", "#FFFFFF", 7, "Deep navy headings on white"],
  // Home redesign (motion kit and sections)
  ["#F6AD18", "#053F5C", 4.5, "Amber eyebrow numbers on navy"],
  ["#082F45", "#F6AD18", 3, "Ticker focus ring on amber"],
  ["#9FE7F5", "#053F5C", 4.5, "Aqua text on navy"],
  ["#9FE7F5", "#0A5577", 4.5, "Aqua text on navy-soft"],
  ["#FFFFFF", "#C42B34", 4.5, "White on ER button in navy bands"],
  ["#FFFFFF", "#C42B34", 3, "White ring around ER button (edge vs red)"],
  ["#FFFFFF", "#053F5C", 3, "White ring around ER button (edge vs navy)"],
  ["#7FD3EA", "#0B2534", 4.5, "Dark mode: aqua/blue text on surface (also in DARK blueText vs surface)"],
  // Gradient accent words (.accent-grad / .accent-grad-words, --ag-a -> --ag-b): the logo yellow.
  // Headings only (smallest is 20px extrabold; >= 18.66px bold = large text, AA 3:1). On light
  // backgrounds the yellow is deepened to gold so every stop clears 3:1; on navy and dark mode it
  // is the bright logo yellow. Every stop on every background.
  ["#F6AD18", "#FFFFFF", 3, "Light accent yellow start on cards (large text)"],
  ["#F6AD18", "#F4FAFC", 3, "Light accent yellow start on page (large text)"],
  ["#F6AD18", "#E6F6FA", 3, "Light accent yellow start on mist (large text)"],
  ["#F6AD18", "#FFFFFF", 3, "Light accent yellow end on cards (large text)"],
  ["#F6AD18", "#F4FAFC", 3, "Light accent yellow end on page (large text)"],
  ["#F6AD18", "#E6F6FA", 3, "Light accent yellow end on mist (large text)"],
  ["#F6AD18", "#C9F0F8", 3, "Light accent yellow end over hero glass circle (large text)"],
  ["#F6AD18", "#061A26", 4.5, "Dark accent yellow start on page"],
  ["#F6AD18", "#0F2F42", 4.5, "Dark accent yellow start on mist"],
  ["#F6AD18", "#154058", 3, "Dark accent yellow start over hero glass circle (large text)"],
  ["#F6AD18", "#061A26", 4.5, "Dark accent yellow end on page"],
  ["#F6AD18", "#0B2534", 4.5, "Dark accent yellow end on surface"],
  ["#F6AD18", "#154058", 4.5, "Dark accent yellow end over hero glass circle"],
  ["#F6AD18", "#04324A", 4.5, "Navy-band accent yellow start on surface-deep end"],
  ["#F6AD18", "#053F5C", 4.5, "Navy-band accent yellow start on navy"],
  ["#F6AD18", "#0A5577", 3, "Navy-band accent yellow start on navy-soft (large text)"],
  ["#F6AD18", "#053F5C", 4.5, "Navy-band accent yellow end on navy"],
  ["#F6AD18", "#04324A", 4.5, "Navy-band accent yellow end on surface-deep end"],
  ["#F6AD18", "#0A5577", 3, "Navy-band accent yellow end on navy-soft (large text)"],
  // Story chapter dock: current chapter = navy on an aqua pill.
  ["#053F5C", "#9FE7F5", 7, "Current chapter (dock) navy text on aqua pill"],
  // Header ER pill (from 1280px): "ER 24/7" in 12px extrabold above the number, white on ER red.
  ["#FFFFFF", "#C42B34", 4.5, "Header ER pill two-line label"],

  // ---- Site design system v2 (globals.css "Site design system v2" block) ----
  // bg-mesh worst case: light = mist + 38% aqua (#CBF0F8); dark = dark mist + 9% aqua (#1C4052).
  ["#082F45", "#CBF0F8", 7, "Mesh: ink on light worst case"],
  ["#35566A", "#CBF0F8", 4.5, "Mesh: muted (lead, sample note) on light worst case"],
  ["#176685", "#CBF0F8", 4.5, "Mesh: blue eyebrow/links on light worst case"],
  ["#F6AD18", "#CBF0F8", 3, "Mesh: accent yellow on light worst case (large text)"],
  ["#EAF6FA", "#1C4052", 7, "Mesh: dark ink on dark worst case"],
  ["#BCD3DD", "#1C4052", 4.5, "Mesh: dark muted on dark worst case"],
  ["#7FD3EA", "#1C4052", 4.5, "Mesh: dark blue / accent start on dark worst case"],
  ["#B6EEF9", "#1C4052", 4.5, "Mesh: dark accent gradient end on dark worst case"],
  // glass = surface 80% over the mesh worst case: light #F5FCFE, dark #0E2A3A.
  ["#082F45", "#F5FCFE", 7, "Glass: ink (facts, breadcrumb, panels)"],
  ["#35566A", "#F5FCFE", 4.5, "Glass: muted labels"],
  ["#176685", "#F5FCFE", 4.5, "Glass: blue links"],
  ["#B0242D", "#F5FCFE", 4.5, "Glass: ER text"],
  ["#EAF6FA", "#0E2A3A", 7, "Glass (dark): ink"],
  ["#BCD3DD", "#0E2A3A", 4.5, "Glass (dark): muted labels"],
  ["#7FD3EA", "#0E2A3A", 4.5, "Glass (dark): blue links"],
  ["#FF8A8F", "#0E2A3A", 4.5, "Glass (dark): ER text"],
  // navy-band: #053F5C -> #04324A plus a 14% aqua glow top-right (#1B5771 worst case).
  ["#FFFFFF", "#1B5771", 4.5, "Navy band: white on the aqua glow"],
  ["#BFE3EE", "#1B5771", 4.5, "Navy band: soft text (#BFE3EE) on the glow"],
  ["#BFE3EE", "#04324A", 7, "Navy band: soft text on gradient end"],
  ["#D9E2E7", "#053F5C", 7, "Navy band: white/85 (composite) body on navy"],
  ["#D9E2E7", "#1B5771", 4.5, "Navy band: white/85 (composite) body on the glow"],
  ["#9FE7F5", "#1B5771", 4.5, "Navy band: aqua eyebrow/links on the glow"],
  ["#F6AD18", "#1B5771", 3, "Navy band: amber eyebrow numbers / step numbers on the glow (bold, large or non-text)"],
  ["#F6AD18", "#04324A", 4.5, "Navy band: amber numbers on gradient end"],
  ["#D6F6FC", "#1B5771", 4.5, "Navy band: accent gradient end on the glow"],
  // glass-dark rows (white 8% over navy = #194E69; over the glow #2D647C; hover white 15% = #2A5C74).
  ["#FFFFFF", "#194E69", 7, "Glass-dark: white on navy"],
  ["#BFE3EE", "#194E69", 4.5, "Glass-dark: soft label on navy"],
  ["#D9E2E7", "#194E69", 4.5, "Glass-dark: white/85 on navy"],
  ["#FFFFFF", "#2D647C", 4.5, "Glass-dark: white over the glow"],
  ["#BFE3EE", "#2D647C", 4.5, "Glass-dark: soft label over the glow"],
  ["#FFFFFF", "#2A5C74", 4.5, "Glass-dark: white on hover"],
  ["#9FE7F5", "#194E69", 3, "Glass-dark: aqua icons (non-text)"],
  ["#FFFFFF", "#1E526C", 4.5, "Badge dark: white on white/10 over navy"],
  // surface-teal end (#176685): white text; aqua text is checked too (FeatureCard teal eyebrow).
  ["#FFFFFF", "#176685", 4.5, "Teal band end: white"],
  ["#9FE7F5", "#176685", 4.5, "Teal band end: aqua eyebrow / CTA text"],
  // amber-soft tiles: light #FFF6E4, dark #3A2A0C.
  ["#082F45", "#FFF6E4", 7, "Amber-soft: ink"],
  ["#35566A", "#FFF6E4", 4.5, "Amber-soft: muted body"],
  ["#176685", "#FFF6E4", 4.5, "Amber-soft: blue eyebrow / CTA"],
  ["#F6AD18", "#FFF6E4", 4.5, "Amber-soft: gold-deep icon and badge text"],
  ["#EAF6FA", "#3A2A0C", 7, "Amber-soft (dark): ink"],
  ["#BCD3DD", "#3A2A0C", 4.5, "Amber-soft (dark): muted"],
  ["#7FD3EA", "#3A2A0C", 4.5, "Amber-soft (dark): blue"],
  ["#F7C25A", "#3A2A0C", 4.5, "Amber-soft (dark): gold-deep icon and badge text"],
  // Callouts.
  ["#082F45", "#FDECEE", 7, "Callout er: ink body on er-soft"],
  ["#EAF6FA", "#3A1418", 7, "Callout er (dark): ink body on er-soft"],
  ["#B0242D", "#FDECEE", 3, "Callout er: er-text border (non-text)"],
  ["#FF8A8F", "#3A1418", 3, "Callout er (dark): border (non-text)"],
  ["#082F45", "#E2F8F1", 7, "Callout ok: ink body on mint-soft"],
  ["#EAF6FA", "#0F3A33", 7, "Callout ok (dark): ink body"],
  // Search highlight (.search-mark): ink on the glass token.
  ["#082F45", "#C9F0F8", 7, "Search mark: ink on glass"],
  ["#EAF6FA", "#154058", 7, "Search mark (dark): ink on glass"],
  // Floated label (blue, 13px bold) and valid-field border/icon.
  ["#176685", "#FFFFFF", 4.5, "Float label on field"],
  ["#7FD3EA", "#0B2534", 4.5, "Float label on field (dark)"],
  ["#0A6B52", "#FFFFFF", 3, "Valid field border + check (non-text)"],
  ["#5FE0BD", "#0B2534", 3, "Valid field border + check (dark, non-text)"],
  // Selected chip count pill: blue on white inside the filled chip.
  ["#176685", "#FFFFFF", 4.5, "Selected chip count"],
  // Translucent header (surface 80%) and phone bar (surface 88%) over the darkest/brightest content.
  ["#082F45", "#D9E2E7", 7, "Header glass (surface 85%) over a navy band: ink"],
  ["#176685", "#D9E2E7", 4.5, "Header glass (surface 85%) over a navy band: blue (Calapan label)"],
  ["#EAF6FA", "#2E3930", 7, "Header glass (dark, 85%) over the amber ticker: ink"],
  ["#7FD3EA", "#2E3930", 4.5, "Header glass (dark, 85%) over the amber ticker: blue"],
  ["#176685", "#E1E8EB", 4.5, "Phone bar glass over navy: blue icons/labels"],
  ["#082F45", "#E1E8EB", 7, "Phone bar glass over navy: ink"],
  ["#7FD3EA", "#283F4C", 4.5, "Phone bar glass (dark) over white: blue"],
  ["#EAF6FA", "#283F4C", 7, "Phone bar glass (dark) over white: ink"],
  // Location card (MapCard): caption on the solid navy scrim, white pin chip on the photo.
  ["#FFFFFF", "#053F5C", 7, "Location card: address on navy scrim"],
  ["#BFE3EE", "#053F5C", 7, "Location card: 'Where we are' label on navy scrim"],
  ["#053F5C", "#FFFFFF", 7, "Location card: navy pin chip text on white"],
  // Condition-guide cover: caption pill = white/10 over navy (#1E526C).
  ["#FFFFFF", "#1E526C", 4.5, "Guide cover: category name on white/10 pill over navy"],
  ["#BFE3EE", "#1E526C", 4.5, "Guide cover: 'Plain-language guide' on white/10 pill over navy"],
  ["#9FE7F5", "#2A5F78", 3, "Guide cover: aqua body-system icon on white/10 over the navy glow (non-text)"],
  // Department mosaic tiles (hero): amber tile label, glass tile label.
  ["#082F45", "#F6AD18", 4.5, "Department mosaic: navy label on amber tile"],
  ["#FFFFFF", "#C42B34", 4.5, "Department mosaic: white label on ER tile"],
  // Conditions A–Z letter tiles: count (muted) on mist; letter = accent gradient (large) on mist.
  ["#35566A", "#E6F6FA", 4.5, "Letter tile: count on mist"],
  ["#BCD3DD", "#0F2F42", 4.5, "Letter tile (dark): count on mist"],
  // Doctor profile closing tile + careers ER tile: aqua link text on navy band.
  ["#9FE7F5", "#053F5C", 4.5, "Closing 'see all doctors' tile: aqua link on navy"],
  // Decorative only (no requirement): header/article progress bars, dot-grid, outline-word
  // watermarks, grain, ring-grad hairlines, aqua rings, amber dots.
];

// Pairs that FAIL by design and are therefore banned in the DS (printed for reference, not counted).
const banned = [
  ["#52707F", "#CBF0F8", 4.5, "text-subtle on bg-mesh (use text-muted there)"],
];
// "Navy ticker text on amber" (#082F45 on #F6AD18, min 4.5) is the amber button pair above.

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
console.log("\nBanned pairs (fail by design; never used):");
for (const [f, b, min, what] of banned) console.log(`INFO  ${ratio(f, b).toFixed(2).padStart(5)}:1  (min ${min})  ${what}  ${f} on ${b}`);
console.log(failed ? `\n${failed} pair(s) below minimum` : "\nAll pairs meet their minimum");
process.exitCode = failed ? 1 : 0;
