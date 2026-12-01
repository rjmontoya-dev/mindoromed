// Flat drawing of the MMCC building, shown while the 3D model loads and on devices without 3D:
// the curved white front with four cobalt ribbons and the name band, the glass tower with its
// cross pattern, emblem and EMERGENCY sign, the long gridded wing running back, the ramps with gold
// railings and the white arch over the drop-off court. Colours follow the site's light/dark theme.

const CSS = `
.bi{--bi-wall:#f6f8fb;--bi-wall2:#e1e6ed;--bi-frame:#cbd3de;--bi-win:#2b4778;--bi-gfwin:#2a4066;--bi-glass:#2253c0;--bi-glass-hi:#5b8ae0;--bi-mull:#c9d6ee;--bi-tglass:#1a43aa;--bi-tcross:#4a83ec;--bi-tline:#6d9af0;--bi-store:#2a4066;--bi-navy:#1c2f8c;--bi-er:#c42b34;--bi-gold:#e0ab32;--bi-ramp:#c6ccd4;--bi-rline:#a9b1bb;--bi-court:#99a2ad;--bi-arch:#fafbfd;--bi-road:#59616c;--bi-field:#a3c97b;--bi-field2:#93bc6c;--bi-rows:#86ae5e;--bi-hill:#b9d4c6;--bi-tree:#5a9e58;--bi-tree2:#4a8b4c;--bi-trunk:#7a5b3e;--bi-teal:#1fb5c3;--bi-teal2:#48cad5;--bi-pipe:#2a63d6;--bi-door:#22344f;--bi-tank:#c9d2dc}
html[data-site-theme="dark"] .bi{--bi-wall:#d6dee9;--bi-wall2:#b6c1d0;--bi-frame:#97a4b6;--bi-win:#f0c77e;--bi-gfwin:#e8bd72;--bi-glass:#1d3f94;--bi-glass-hi:#35589f;--bi-mull:#8ea3c8;--bi-tglass:#173a96;--bi-tcross:#3d72d8;--bi-tline:#5a85dc;--bi-store:#f0c98a;--bi-gold:#c99a2e;--bi-ramp:#8792a2;--bi-rline:#6f7a8a;--bi-court:#485262;--bi-arch:#d3dbe6;--bi-road:#222a36;--bi-field:#2f4b35;--bi-field2:#29432f;--bi-rows:#3a5a40;--bi-hill:#22375c;--bi-tree:#2f5c3c;--bi-tree2:#284f34;--bi-trunk:#4b3a2a;--bi-pipe:#4f86ee;--bi-door:#f0c98a;--bi-tank:#9aa6b6}
@media (prefers-color-scheme: dark){html:not([data-site-theme="light"]) .bi{--bi-wall:#d6dee9;--bi-wall2:#b6c1d0;--bi-frame:#97a4b6;--bi-win:#f0c77e;--bi-gfwin:#e8bd72;--bi-glass:#1d3f94;--bi-glass-hi:#35589f;--bi-mull:#8ea3c8;--bi-tglass:#173a96;--bi-tcross:#3d72d8;--bi-tline:#5a85dc;--bi-store:#f0c98a;--bi-gold:#c99a2e;--bi-ramp:#8792a2;--bi-rline:#6f7a8a;--bi-court:#485262;--bi-arch:#d3dbe6;--bi-road:#222a36;--bi-field:#2f4b35;--bi-field2:#29432f;--bi-rows:#3a5a40;--bi-hill:#22375c;--bi-tree:#2f5c3c;--bi-tree2:#284f34;--bi-trunk:#4b3a2a;--bi-pipe:#4f86ee;--bi-door:#f0c98a;--bi-tank:#9aa6b6}}
`;

const f = (v: string) => ({ fill: `var(--bi-${v})` });
const s = (v: string, w: number) => ({ stroke: `var(--bi-${v})`, strokeWidth: w, fill: "none" });

// Long wing, drawn in simple perspective running back to the right.
const WING_X = [560, 600, 636, 668, 696, 720, 742, 761, 778, 792];
const yTop = (x: number) => 112 + (x - 560) * 0.15;
const yBot = (x: number) => 372 - (x - 560) * 0.08;
const wy = (x: number, fr: number) => yBot(x) + (yTop(x) - yBot(x)) * fr;
const LEVEL_FR = [0, 0.19, 0.4, 0.6, 0.8, 1];
const GAP_BAY = 4; // the gap between the two upper volumes
const GAP_FROM_FR = 0.6;

function Wing() {
  const [x0, xg0, xg1, x1] = [WING_X[0], WING_X[GAP_BAY], WING_X[GAP_BAY + 1], WING_X[WING_X.length - 1]];
  const outline = [
    [x0, wy(x0, 0)],
    [x1, wy(x1, 0)],
    [x1, wy(x1, 1)],
    [xg1, wy(xg1, 1)],
    [xg1, wy(xg1, GAP_FROM_FR)],
    [xg0, wy(xg0, GAP_FROM_FR)],
    [xg0, wy(xg0, 1)],
    [x0, wy(x0, 1)],
  ]
    .map((p) => p.map((n) => n.toFixed(1)).join(","))
    .join(" ");
  const windows: { x: number; y: number; w: number; h: number; gf: boolean }[] = [];
  for (let j = 0; j < WING_X.length - 1; j++) {
    const a = WING_X[j];
    const b = WING_X[j + 1];
    const bw = b - a;
    const xc = (a + b) / 2;
    for (let l = 0; l < LEVEL_FR.length - 1; l++) {
      const [f0, f1] = [LEVEL_FR[l], LEVEL_FR[l + 1]];
      if (j === GAP_BAY && f0 >= GAP_FROM_FR - 0.001) continue;
      const top = wy(xc, f0 + (f1 - f0) * 0.78);
      const bot = wy(xc, f0 + (f1 - f0) * (l === 0 ? 0.2 : 0.32));
      windows.push({ x: a + bw * 0.16, y: top, w: bw * 0.68, h: bot - top, gf: l === 0 });
    }
  }
  return (
    <g>
      <polygon points={outline} style={f("wall2")} />
      {windows.map((w, k) => (
        <rect key={k} x={w.x} y={w.y} width={w.w} height={w.h} rx="1.5" style={f(w.gf ? "gfwin" : "win")} />
      ))}
      {LEVEL_FR.map((fr) => {
        const upper = fr > GAP_FROM_FR + 0.001;
        const segs: [number, number][] = upper ? [[x0, xg0], [xg1, x1]] : [[x0, x1]];
        return segs.map(([a, b]) => <line key={`${fr}-${a}`} x1={a} y1={wy(a, fr)} x2={b} y2={wy(b, fr)} style={s("frame", 3)} />);
      })}
      {WING_X.map((x, j) => (
        <line key={x} x1={x} y1={wy(x, 0)} x2={x} y2={wy(x, 1)} style={s("frame", j === 0 ? 4 : 3)} />
      ))}
      {/* Pipes on the terrace in the gap */}
      <line x1={xg0} y1={wy(xg0, GAP_FROM_FR) - 3} x2={xg1} y2={wy(xg1, GAP_FROM_FR) - 3} style={s("pipe", 2.5)} />
      {/* Water-tank rooms on the roof, either side of the gap */}
      {[xg0 - 22, xg1 + 4].map((x) => (
        <g key={x}>
          <rect x={x} y={wy(x + 9, 1) - 16} width="18" height="16" style={f("wall")} />
          <circle cx={x + 5} cy={wy(x + 9, 1) - 19} r="4" style={f("tank")} />
          <circle cx={x + 13} cy={wy(x + 9, 1) - 19} r="4" style={f("tank")} />
        </g>
      ))}
    </g>
  );
}

function Tower() {
  const gx = 160;
  const gy = 128;
  const cols = 5;
  const rows = 16;
  const cw = 68 / cols;
  const rh = 194 / rows;
  return (
    <g>
      <rect x="150" y="56" width="88" height="316" style={f("wall")} />
      <rect x="150" y="56" width="6" height="316" style={f("wall2")} />
      <rect x={gx} y={gy} width="68" height="194" style={f("tglass")} />
      {/* Lighter-blue cross in the mullions */}
      <rect x={gx + cw * 2} y={gy} width={cw} height="194" style={f("tcross")} />
      {Array.from({ length: rows / 4 }, (_, k) => (
        <rect key={k} x={gx} y={gy + rh * (k * 4 + 1)} width="68" height={rh} style={f("tcross")} />
      ))}
      {Array.from({ length: cols + 1 }, (_, k) => (
        <line key={`c${k}`} x1={gx + k * cw} y1={gy} x2={gx + k * cw} y2={gy + 194} style={s("tline", 1.2)} />
      ))}
      {Array.from({ length: rows + 1 }, (_, k) => (
        <line key={`r${k}`} x1={gx} y1={gy + k * rh} x2={gx + 68} y2={gy + k * rh} style={s("tline", 1.2)} />
      ))}
      {/* Emblem (simplified) */}
      <g transform="translate(194 92)">
        {Array.from({ length: 8 }, (_, i) => (
          <ellipse key={i} cx="0" cy="-12.5" rx="7.5" ry="12" style={f(i % 2 ? "teal2" : "teal")} transform={`rotate(${i * 45})`} />
        ))}
        <rect x="-9" y="-9" width="18" height="18" style={{ fill: "var(--bi-wall)", stroke: "var(--bi-gold)", strokeWidth: 2 }} />
        <path d="M0 -6V6M-3 -3h6" style={s("navy", 1.6)} />
      </g>
      <text x="194" y="347" textAnchor="middle" fontFamily='"Arial Black", Arial, sans-serif' fontSize="13.5" fontWeight="900" textLength="74" lengthAdjust="spacingAndGlyphs" style={f("er")}>
        EMERGENCY
      </text>
      <rect x="178" y="354" width="32" height="18" style={f("door")} />
    </g>
  );
}

function Front() {
  const ribbons = [0, 1, 2, 3].map((k) => 146 + k * 46);
  const rh = 28;
  const mullions = Array.from({ length: 11 }, (_, k) => 274 + k * 26);
  const dy = (x: number) => 3.5 * (1 - ((x - 401) / 153) ** 2);
  return (
    <g>
      <path d="M240 100 Q400 94 560 100 V372 Q400 378 240 372 Z" style={f("wall")} />
      <path d="M548 100.4 Q554 100.2 560 100 V372 Q554 372.2 548 372.4 Z" style={f("wall2")} />
      <text x="400" y="131" textAnchor="middle" fontFamily='"Arial Black", Arial, sans-serif' fontSize="20" fontWeight="900" textLength="286" lengthAdjust="spacingAndGlyphs" style={f("navy")}>
        MINDORO MEDICAL CENTER
      </text>
      {ribbons.map((y0) => (
        <g key={y0}>
          <path d={`M248 ${y0} Q400 ${y0 + 7} 554 ${y0} V${y0 + rh} Q400 ${y0 + rh + 7} 248 ${y0 + rh} Z`} style={f("glass")} />
          <path d={`M248 ${y0} Q400 ${y0 + 7} 554 ${y0} V${y0 + 8} Q400 ${y0 + 15} 248 ${y0 + 8} Z`} style={{ ...f("glass-hi"), opacity: 0.55 }} />
          {mullions.map((x) => (
            <line key={x} x1={x} y1={y0 + dy(x)} x2={x} y2={y0 + rh + dy(x)} style={s("mull", 1.4)} />
          ))}
        </g>
      ))}
      {/* Entrance level */}
      <rect x="262" y="336" width="278" height="36" style={f("store")} />
      {[300, 360, 420, 480].map((x) => (
        <rect key={x} x={x} y="336" width="6" height="36" style={f("wall")} />
      ))}
    </g>
  );
}

function Approach() {
  const stripes = [1, 2, 3, 4, 5].map((k) => 381 + k * 14);
  return (
    <g>
      <rect x="138" y="372" width="434" height="9" style={f("ramp")} />
      {/* Drop-off court between the ramps */}
      <polygon points="236,381 474,381 496,462 214,462" style={f("court")} />
      <rect x="300" y="426" width="34" height="16" rx="5" style={f("arch")} />
      <rect x="372" y="436" width="34" height="16" rx="5" style={f("pipe")} />
      {/* Ramps with gold railings outside */}
      <polygon points="138,381 236,381 214,462 66,462" style={f("ramp")} />
      <polygon points="474,381 572,381 646,462 496,462" style={f("ramp")} />
      {stripes.map((y) => {
        const t = (y - 381) / 81;
        return (
          <g key={y}>
            <line x1={138 - 72 * t} y1={y} x2={236 - 22 * t} y2={y} style={s("rline", 1.5)} />
            <line x1={474 + 22 * t} y1={y} x2={572 + 74 * t} y2={y} style={s("rline", 1.5)} />
          </g>
        );
      })}
      <path d="M138 370 L66 452" style={s("gold", 5)} />
      <path d="M572 370 L646 452" style={s("gold", 5)} />
      {/* White arch canopy */}
      <path d="M244 462 V408 Q244 386 266 386 H444 Q466 386 466 408 V462 H454 V410 Q454 398 442 398 H268 Q256 398 256 410 V462 Z" style={f("arch")} />
      <rect x="0" y="462" width="800" height="8" style={f("road")} />
    </g>
  );
}

export function BuildingIllustration({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 800 470" className={`bi ${className ?? ""}`} role="img" aria-label="Drawing of the Mindoro Medical Center-Calapan building">
      <style>{CSS}</style>
      <path d="M0 318 C90 286 170 300 250 292 C340 282 420 262 520 276 C600 286 700 270 800 284 V350 H0 Z" style={f("hill")} />
      <rect x="0" y="336" width="800" height="134" style={f("field")} />
      <rect x="0" y="336" width="250" height="134" style={f("field2")} />
      {[0, 1, 2, 3, 4, 5, 6, 7].map((k) => (
        <line key={k} x1="0" y1={346 + k * 15} x2="800" y2={342 + k * 15} style={s("rows", 1)} />
      ))}
      <Wing />
      <Tower />
      <Front />
      <Approach />
      {[
        [40, 356, 24],
        [96, 366, 18],
        [716, 380, 20],
        [770, 372, 24],
      ].map(([x, y, r], i) => (
        <g key={x}>
          <rect x={x - 3} y={y + r * 0.4} width="6" height={r * 1.1} style={f("trunk")} />
          <circle cx={x} cy={y} r={r} style={f(i % 2 ? "tree" : "tree2")} />
        </g>
      ))}
    </svg>
  );
}
