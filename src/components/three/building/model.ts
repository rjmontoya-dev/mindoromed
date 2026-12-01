// A stylised, low-poly model of Mindoro Medical Center-Calapan, drawn from the hospital's own
// drone footage:
// - the SHORT end faces the highway: a slightly convex white front with four cobalt ribbon windows
//   and "MINDORO MEDICAL CENTER" on the band above them, the entrance level below;
// - a slimmer, taller glass tower at the front-left corner: cobalt glass with a lighter cross
//   pattern, the MMCC emblem on its white top and "EMERGENCY" in red at its base;
// - a LONG body running back from the road: white facades on a concrete grid, a gap between the
//   two upper volumes midway, water-tank rooms and AC units on the flat roof;
// - two ramps with gold railings up to the entrance deck and a white arch over the drop-off court.
// Proportions are approximate. Floor plans are illustrative and follow the sample data.
//
// World units are metres. y is up, +z faces the highway, the long axis runs along -z, and +x is the
// right-hand side seen from the road (service road and parking).

import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export const PODIUM = 2.8; // entrance deck above the street
export const GF_H = 4.4;
export const FLOOR_H = 3.6;
export const LEVELS = 5; // ground + 4 upper floors
export const ROOF_Y = PODIUM + GF_H + FLOOR_H * (LEVELS - 1); // 21.6
export const PARAPET_H = 1.3;
const SIGN_H = 2.7; // white band above the top ribbon, carrying the name

// Main body
const BX0 = -11;
const BX1 = 11;
const BZ0 = -70; // rear
const BZ1 = 2; // where the curved front block starts
const GAP: [number, number] = [-38, -30]; // between the two upper volumes
const GAP_FROM = 3; // first floor index with the gap (4F)
const BAY = 6; // concrete grid spacing
// Curved front block
const FX0 = -4.5;
const FX1 = 11;
const FZ = 6;
const BULGE = 1.6;
// Glass tower
const TX0 = -11;
const TX1 = -4.7;
const TZ0 = -5;
const TZ1 = 4.4;
const TOWER_TOP = ROOF_Y + 5.2;
// Ramps, deck and drop-off court
const DECK_Z = 12;
const RAMP_L = 20;
const RAMP_W = 5;
const COURT_X = 6;
const ROAD_Z = 44;

/** z of the convex front face at a given x. */
export function arcZ(x: number) {
  const u = Math.max(-1, Math.min(1, (x - (FX0 + FX1) / 2) / ((FX1 - FX0) / 2)));
  return FZ + BULGE * (1 - u * u);
}

export type Zone = { name: string; detail: string; x: [number, number]; z: [number, number]; color: string; beds?: number };

export type FloorInfo = { key: string; label: string; short: string; zones: Zone[] };

/** Illustrative floor plans (sample data). Zones reaching z ≥ 6 follow the curved front. */
export const FLOORS: FloorInfo[] = [
  {
    key: "gf",
    label: "Ground floor",
    short: "GF",
    zones: [
      { name: "Emergency Room", detail: "Open 24 hours · triage, resuscitation bay, ambulance entrance", x: [-11, -1], z: [-16, 2], color: "#F48C93" },
      { name: "Main lobby", detail: "Reception, waiting lounge and information", x: [-1, 11], z: [-8, 8], color: "#BFD0EA" },
      { name: "Admitting · HMO · Cashier", detail: "Registration, HMO desk and the 24-hour cashier", x: [-1, 11], z: [-28, -8], color: "#8DB5FF" },
      { name: "Pharmacy", detail: "Open 24 hours", x: [-11, -1], z: [-28, -16], color: "#6FD8B8" },
      { name: "Pediatric clinics", detail: "Well-baby visits and vaccination", x: [-11, 11], z: [-46, -28], color: "#FFC861" },
      { name: "Laboratory and Imaging", detail: "Rear wing · X-ray, ultrasound, CT scan, laboratory", x: [-11, 11], z: [-70, -46], color: "#A99BFF" },
    ],
  },
  {
    key: "f2",
    label: "2nd floor",
    short: "2F",
    zones: [
      { name: "ICU and NICU", detail: "Intensive care for adults and newborns", x: [-11, -1], z: [-18, 2], color: "#F48C93", beds: 7 },
      { name: "Operating and delivery suite", detail: "Operating rooms, delivery room, recovery", x: [-1, 11], z: [-18, 8], color: "#78C3EA" },
      { name: "Maternity wing", detail: "Semi-private rooms for mothers", x: [-11, 11], z: [-44, -18], color: "#FF9EC0", beds: 8 },
      { name: "Specialist clinics", detail: "Internal medicine, cardiology, Ob-Gyne, surgery", x: [-11, 11], z: [-70, -44], color: "#8DB5FF" },
    ],
  },
  {
    key: "f3",
    label: "3rd floor",
    short: "3F",
    zones: [
      { name: "Medical-surgical ward", detail: "Ward beds", x: [-11, 11], z: [-28, 8], color: "#8FD19A", beds: 8 },
      { name: "Medical-surgical wing", detail: "Semi-private rooms", x: [-11, 11], z: [-50, -28], color: "#8DB5FF", beds: 8 },
      { name: "Pediatric wing", detail: "Private rooms for children", x: [-11, 11], z: [-70, -50], color: "#FFC861", beds: 3 },
    ],
  },
  {
    key: "f4",
    label: "4th floor",
    short: "4F",
    zones: [
      { name: "Private wing", detail: "Private rooms with their own bathroom", x: [-11, 11], z: [-70, -38], color: "#7FB2FF", beds: 10 },
      { name: "Executive suites", detail: "Suites with a lounge for family", x: [-11, 11], z: [-30, 8], color: "#C3A6F5", beds: 3 },
    ],
  },
  {
    key: "f5",
    label: "5th floor",
    short: "5F",
    zones: [
      { name: "Administration", detail: "Offices (illustrative)", x: [-11, 11], z: [-30, 8], color: "#C3CCDA" },
      { name: "Training and conference", detail: "Staff training and events (illustrative)", x: [-11, 11], z: [-70, -38], color: "#9CC3FF" },
    ],
  },
];

export const ANCHORS = {
  center: new THREE.Vector3(0, 10, -22),
  emergency: new THREE.Vector3((TX0 + TX1) / 2, PODIUM + 2.6, TZ1 + 1.6),
  entrance: new THREE.Vector3(4, PODIUM + 2.4, 9.4),
  tower: new THREE.Vector3((TX0 + TX1) / 2, TOWER_TOP + 1.2, TZ1),
  highway: new THREE.Vector3(30, 0.4, ROAD_Z),
  parking: new THREE.Vector3(16, 0.4, -20),
};

export const floorBaseY = (i: number) => PODIUM + (i === 0 ? 0 : GF_H + FLOOR_H * (i - 1));

/** Label position for a zone (centre of the part inside the building). */
export function zoneCenter(z: Zone) {
  return new THREE.Vector3((z.x[0] + z.x[1]) / 2, 1.6, (z.z[0] + Math.min(z.z[1], FZ)) / 2);
}

/* ---------------- Plan outlines (points in x, z) ---------------- */

type Pt = [number, number];

function rectPoly(x0: number, x1: number, z0: number, z1: number, d = 0): Pt[] {
  return [
    [x0 + d, z0 + d],
    [x1 - d, z0 + d],
    [x1 - d, z1 - d],
    [x0 + d, z1 - d],
  ];
}

/** The curved front block (sits in front of the main body's front at z = BZ1). */
function frontPoly(d: number): Pt[] {
  const pts: Pt[] = [
    [FX0 + d, BZ1 - 1],
    [FX1 - d, BZ1 - 1],
  ];
  const seg = 16;
  for (let k = 0; k <= seg; k++) {
    const x = FX1 - d - ((FX1 - FX0 - 2 * d) * k) / seg;
    pts.push([x, arcZ(x) - d]);
  }
  return pts;
}

/** A zone footprint, inset by d. Zones that reach into the front block follow the curve. */
function zonePoly(z: { x: [number, number]; z: [number, number] }, d = 0.35): Pt[] {
  const [x0, x1] = [z.x[0] + d, z.x[1] - d];
  const zb = z.z[0] + d;
  if (z.z[1] <= BZ1) return rectPoly(z.x[0], z.x[1], z.z[0], z.z[1], d);
  const front = (x: number) => (x >= FX0 ? Math.min(z.z[1], arcZ(x)) : Math.min(z.z[1], BZ1)) - d;
  const pts: Pt[] = [
    [x0, zb],
    [x1, zb],
  ];
  const ax = Math.max(x0, FX0 + d);
  const seg = 14;
  for (let k = 0; k <= seg; k++) {
    const x = x1 - ((x1 - ax) * k) / seg;
    pts.push([x, front(x)]);
  }
  if (x0 < FX0) {
    pts.push([FX0 + d, BZ1 - d]);
    pts.push([x0, BZ1 - d]);
  }
  return pts;
}

/** z-ranges of the main body on a level (the gap splits the upper floors). */
function mainVols(i: number): [number, number][] {
  return i >= GAP_FROM ? [[GAP[1], BZ1], [BZ0, GAP[0]]] : [[BZ0, BZ1]];
}

/** Floor-plan outlines of a level, front block included. */
function levelPolys(i: number, d: number): Pt[][] {
  return mainVols(i).map(([z0, z1]) => zonePoly({ x: [BX0, BX1], z: [z0, z1 === BZ1 ? 8 : z1] }, d));
}

function shapeFrom(pts: Pt[], holes: Pt[][] = []) {
  // Shape space (sx, sy) = (x, -z); after rotating -90° about X the extrusion points up.
  const s = new THREE.Shape();
  s.moveTo(pts[0][0], -pts[0][1]);
  for (const [x, z] of pts.slice(1)) s.lineTo(x, -z);
  s.closePath();
  for (const h of holes) {
    const p = new THREE.Path();
    p.moveTo(h[0][0], -h[0][1]);
    for (const [x, z] of h.slice(1)) p.lineTo(x, -z);
    p.closePath();
    s.holes.push(p);
  }
  return s;
}

/* ---------------- Textures (small canvases only) ---------------- */

function canvasTexture(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, repeat = false) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** One 12 m stretch of the long side facade (two concrete bays), floor at the bottom of the canvas. */
function facadeTexture(kind: "upper" | "ground", lit: boolean) {
  const W = 512;
  const s = W / 12; // px per metre
  const levelH = kind === "upper" ? FLOOR_H : GF_H;
  const H = Math.round(levelH * s);
  const y = (m: number) => H - m * s;
  return canvasTexture(
    W,
    H,
    (g) => {
      g.fillStyle = lit ? "#000000" : "#f2f4f7";
      g.fillRect(0, 0, W, H);
      if (!lit) {
        const sh = g.createLinearGradient(0, 0, 0, H * 0.3);
        sh.addColorStop(0, "rgba(30,45,70,0.12)");
        sh.addColorStop(1, "rgba(30,45,70,0)");
        g.fillStyle = sh;
        g.fillRect(0, 0, W, H * 0.3);
      }
      if (kind === "upper") {
        // Window units with mullions, AC boxes under some of them.
        const wins: [number, number][] = [
          [0.7, 2.5],
          [3.4, 5.3],
          [6.7, 8.5],
          [9.4, 11.3],
        ];
        const litMask = [1, 0, 1, 1];
        wins.forEach(([a, b], k) => {
          const x0 = a * s;
          const w = (b - a) * s;
          const top = y(2.4);
          const hh = (2.4 - 1.05) * s;
          if (lit) {
            if (litMask[k]) {
              g.fillStyle = k % 2 ? "#ffd49a" : "#ffe3b8";
              g.fillRect(x0 + 3, top + 3, w - 6, hh - 6);
            }
            return;
          }
          g.fillStyle = k === 1 ? "#2d5aa8" : "#2b4570";
          g.fillRect(x0, top, w, hh);
          g.fillStyle = "rgba(255,255,255,0.14)";
          g.fillRect(x0, top, w, hh * 0.32);
          g.strokeStyle = "#f7f9fc";
          g.lineWidth = 3;
          g.strokeRect(x0, top, w, hh);
          g.fillStyle = "#f7f9fc";
          for (let m = 1; m < 3; m++) g.fillRect(x0 + (w * m) / 3 - 1, top, 2, hh);
          if (k % 2 === 0) {
            g.fillStyle = "#cfd6df";
            g.fillRect(x0 + w * 0.12, y(0.98), 0.8 * s, 0.5 * s);
            g.fillStyle = "#b4bdc9";
            g.fillRect(x0 + w * 0.12 + 4, y(0.98) + 4, 0.8 * s - 8, 0.5 * s - 8);
          }
        });
      } else {
        // Ground floor: tall glazing with transoms.
        for (const [a, b] of [
          [0.5, 5.5],
          [6.5, 11.5],
        ] as Pt[]) {
          const x0 = a * s;
          const w = (b - a) * s;
          const top = y(3.5);
          const hh = (3.5 - 0.5) * s;
          if (lit) {
            g.fillStyle = "#ffdcaa";
            g.fillRect(x0, top, w, hh);
            continue;
          }
          const gr = g.createLinearGradient(0, top, 0, top + hh);
          gr.addColorStop(0, "#3a5584");
          gr.addColorStop(1, "#23385e");
          g.fillStyle = gr;
          g.fillRect(x0, top, w, hh);
          g.fillStyle = "#eef2f7";
          for (let m = 0; m <= 4; m++) g.fillRect(x0 + (w * m) / 4 - 2, top, 4, hh);
          g.fillRect(x0, y(2.6), w, 3);
        }
      }
    },
    true,
  );
}

/** Ribbon glass panel: 1.6 m wide, one ribbon tall, mullion on the left, transom in the middle. */
function ribbonTexture() {
  return canvasTexture(
    128,
    192,
    (g) => {
      const grad = g.createLinearGradient(0, 0, 0, 192);
      grad.addColorStop(0, "#2a5bc8");
      grad.addColorStop(1, "#143a96");
      g.fillStyle = grad;
      g.fillRect(0, 0, 128, 192);
      g.fillStyle = "rgba(255,255,255,0.09)";
      g.beginPath();
      g.moveTo(0, 40);
      g.lineTo(128, 0);
      g.lineTo(128, 50);
      g.lineTo(0, 100);
      g.fill();
      g.fillStyle = "#c9d6ee";
      g.fillRect(0, 0, 4, 192);
      g.fillRect(0, 92, 128, 3);
    },
    true,
  );
}

/** Tower curtain wall: dark cobalt grid with a lighter-blue cross (one module per floor). */
function towerGlassTexture() {
  return canvasTexture(
    320,
    256,
    (g) => {
      const cols = 5;
      const rows = 4;
      const cw = 320 / cols;
      const rh = 256 / rows;
      for (let c = 0; c < cols; c++) {
        for (let r = 0; r < rows; r++) {
          const cross = c === 2 || r === 1;
          const grad = g.createLinearGradient(0, r * rh, 0, (r + 1) * rh);
          grad.addColorStop(0, cross ? "#3d7ae8" : "#1c45b0");
          grad.addColorStop(1, cross ? "#2f68d6" : "#123391");
          g.fillStyle = grad;
          g.fillRect(c * cw, r * rh, cw, rh);
        }
      }
      g.strokeStyle = "#5d8ff0";
      g.lineWidth = 3;
      for (let c = 0; c <= cols; c++) {
        g.beginPath();
        g.moveTo(c * cw, 0);
        g.lineTo(c * cw, 256);
        g.stroke();
      }
      for (let r = 0; r <= rows; r++) {
        g.beginPath();
        g.moveTo(0, r * rh);
        g.lineTo(320, r * rh);
        g.stroke();
      }
    },
    true,
  );
}

/** Storefront glass for the entrance level: 2 m panels, transom at 2.4 m. */
function storefrontTexture() {
  return canvasTexture(
    128,
    212,
    (g) => {
      const grad = g.createLinearGradient(0, 0, 0, 212);
      grad.addColorStop(0, "#36507c");
      grad.addColorStop(1, "#1f3254");
      g.fillStyle = grad;
      g.fillRect(0, 0, 128, 212);
      g.fillStyle = "#e9eef5";
      g.fillRect(0, 0, 4, 212);
      g.fillRect(0, 56, 128, 3);
    },
    true,
  );
}

/** Ramp surface with the cross grooves seen in the footage. */
function rampTexture() {
  return canvasTexture(
    32,
    8,
    (g) => {
      g.fillStyle = "#c3c9d0";
      g.fillRect(0, 0, 32, 8);
      g.fillStyle = "#a9b1ba";
      g.fillRect(0, 0, 3, 8);
    },
    true,
  );
}

/** Rice paddies: blocks of green with faint planting rows and earth dikes. */
function paddyTexture() {
  return canvasTexture(
    256,
    256,
    (g) => {
      const greens = ["#8fbe62", "#9dc86d", "#86b65b", "#a6cd74"];
      for (let i = 0; i < 4; i++) {
        const x = (i % 2) * 128;
        const yy = Math.floor(i / 2) * 128;
        g.fillStyle = greens[i];
        g.fillRect(x, yy, 128, 128);
        g.strokeStyle = "rgba(48,86,36,0.16)";
        g.lineWidth = 1.5;
        for (let k = 4; k < 128; k += 7) {
          g.beginPath();
          if (i % 3 === 0) {
            g.moveTo(x + k, yy);
            g.lineTo(x + k, yy + 128);
          } else {
            g.moveTo(x, yy + k);
            g.lineTo(x + 128, yy + k);
          }
          g.stroke();
        }
      }
      g.fillStyle = "#c9b98c";
      g.fillRect(0, 0, 256, 3);
      g.fillRect(0, 127, 256, 3);
      g.fillRect(0, 0, 3, 256);
      g.fillRect(127, 0, 3, 256);
    },
    true,
  );
}

function signTexture(text: string, color: string, w = 2048, h = 200, weight = 900) {
  return canvasTexture(w, h, (g) => {
    g.fillStyle = color;
    g.textBaseline = "middle";
    // Spread the letters a little, like the building's signage, and shrink to fit the width.
    const letters = text.split("");
    let size = Math.round(h * 0.66);
    let spacing = 0;
    let widths: number[] = [];
    let total = Infinity;
    while (total > w * 0.97 && size > 10) {
      g.font = `${weight} ${size}px "Arial Black", "Helvetica Neue", Arial, sans-serif`;
      spacing = size * 0.07;
      widths = letters.map((l) => g.measureText(l).width);
      total = widths.reduce((a, b) => a + b, 0) + spacing * (letters.length - 1);
      if (total > w * 0.97) size -= 4;
    }
    let x = (w - total) / 2;
    g.textAlign = "left";
    letters.forEach((l, i) => {
      g.fillText(l, x, h / 2 + h * 0.03);
      x += widths[i] + spacing;
    });
  });
}

/* ---------------- Model ---------------- */

export type FloorParts = {
  info: FloorInfo;
  group: THREE.Group; // shell of this level (moves when the tour lifts floors)
  mats: THREE.Material[]; // fade these to see inside
  plan: THREE.Group; // illustrative floor plan, hidden until revealed
  baseY: number;
};

export type HospitalModel = {
  root: THREE.Group;
  floors: FloorParts[];
  roof: THREE.Group;
  roofMats: THREE.Material[];
  tower: THREE.Group;
  towerMats: THREE.Material[];
  site: THREE.Group;
  /** Dusk look: windows softly lit. */
  setNight: (on: boolean) => void;
  dispose: () => void;
};

/** Small deterministic random generator, so the scenery is the same on every visit. */
function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function buildHospital(opts: { detail?: "high" | "low"; emblemUrl?: string; onTextureLoad?: () => void } = {}): HospitalModel {
  const detail = opts.detail ?? "high";
  const disposables: { dispose: () => void }[] = [];
  const keep = <T extends { dispose: () => void }>(x: T) => {
    disposables.push(x);
    return x;
  };
  let disposed = false;
  const nightMats: { m: THREE.MeshStandardMaterial; k: number }[] = [];
  const night = <T extends THREE.MeshStandardMaterial>(m: T, k: number) => {
    nightMats.push({ m, k });
    return m;
  };

  const root = new THREE.Group();

  /* ----- Helpers ----- */
  function band(pts: Pt[], height: number, mat: THREE.Material | THREE.Material[], y: number, holes: Pt[][] = []) {
    const geo = keep(new THREE.ExtrudeGeometry(shapeFrom(pts, holes), { depth: height, bevelEnabled: false, curveSegments: 1 }));
    geo.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.y = y;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  /** A strip that follows the curved front, from x0 to x1, at `inset` behind the face. */
  function arcStrip(x0: number, x1: number, y0: number, y1: number, inset: number, segs = 18) {
    const g = keep(new THREE.PlaneGeometry(1, 1, segs, 1));
    const p = g.attributes.position;
    for (let k = 0; k < p.count; k++) {
      const u = p.getX(k) + 0.5;
      const v = p.getY(k) + 0.5;
      const x = x0 + (x1 - x0) * u;
      p.setXYZ(k, x, y0 + (y1 - y0) * v, arcZ(x) - inset);
    }
    g.computeVertexNormals();
    return g;
  }

  const box = (w: number, h: number, d: number) => keep(new THREE.BoxGeometry(w, h, d));
  const std = (color: string, extra: THREE.MeshStandardMaterialParameters = {}) => keep(new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0, ...extra }));

  /* ----- Shared textures ----- */
  const upperTex = keep(facadeTexture("upper", false));
  const upperLit = keep(facadeTexture("upper", true));
  const groundTex = keep(facadeTexture("ground", false));
  const groundLit = keep(facadeTexture("ground", true));
  const ribbonTex = keep(ribbonTexture());
  let arcLen = 0;
  for (let k = 0; k < 40; k++) {
    const xa = FX0 + ((FX1 - FX0) * k) / 40;
    const xb = FX0 + ((FX1 - FX0) * (k + 1)) / 40;
    arcLen += Math.hypot(xb - xa, arcZ(xb) - arcZ(xa));
  }
  ribbonTex.repeat.set(arcLen / 1.6, 1);
  const storeTex = keep(storefrontTexture());
  storeTex.repeat.set(1 / 2, -1 / 3.3);
  storeTex.offset.set(0, 1 / 3.3);

  /** Facade texture for one level: world-metre UVs from the extrusion, one level tall. */
  const facadeFor = (base: THREE.Texture, h: number, shift: number) => {
    const t = keep(base.clone());
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    // u = -z (or x) in metres, v = 1 - height: flip so the canvas bottom sits on the floor.
    t.repeat.set(1 / 12, -1 / h);
    // Pilasters stand at z = BZ0 + 6k, i.e. u ≡ 4 (mod 6): align the bays to them.
    t.offset.set(-4 / 12 + shift, 1 / h);
    t.needsUpdate = true;
    return t;
  };

  /* ----- Materials ----- */
  const white = () => std("#f3f5f8", { roughness: 0.8, transparent: true });
  const frame = () => std("#d8dde5", { transparent: true });
  const ribbon = () =>
    night(
      keep(
        new THREE.MeshPhysicalMaterial({
          map: ribbonTex,
          roughness: 0.14,
          metalness: 0.2,
          clearcoat: 0.7,
          clearcoatRoughness: 0.08,
          envMapIntensity: 0.85,
          emissive: "#ffd39b",
          emissiveIntensity: 0,
          transparent: true,
        }),
      ),
      0.28,
    );

  /* ----- Levels ----- */
  const floors: FloorParts[] = [];
  const pilasterGeoUpper = box(0.55, FLOOR_H, 0.55);
  const pilasterGeoGround = box(0.55, GF_H, 0.55);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const v3 = new THREE.Vector3();
  const one = new THREE.Vector3(1, 1, 1);
  const up = new THREE.Vector3(0, 1, 0);

  for (let i = 0; i < LEVELS; i++) {
    const info = FLOORS[i];
    const group = new THREE.Group();
    group.name = info.key;
    const baseY = floorBaseY(i);
    group.position.y = baseY;
    const h = i === 0 ? GF_H : FLOOR_H;

    const mW = white();
    const mF = frame();
    const mS = night(
      std("#ffffff", {
        map: facadeFor(i === 0 ? groundTex : upperTex, h, (i % 2) * 0.5),
        emissiveMap: facadeFor(i === 0 ? groundLit : upperLit, h, (i % 2) * 0.5),
        emissive: "#ffcf8f",
        emissiveIntensity: 0,
        roughness: 0.82,
        transparent: true,
      }),
      i === 0 ? 0.55 : 0.85,
    );
    const mats: THREE.Material[] = [mW, mF, mS];

    // Long body: facade sides, floor beam and concrete pilasters.
    for (const [z0, z1] of mainVols(i)) {
      group.add(band(rectPoly(BX0, BX1, z0, z1), h, [mW, mS], 0));
      const beam = band(rectPoly(BX0, BX1, z0, z1, -0.22), 0.42, mF, 0);
      beam.castShadow = false;
      group.add(beam);
      const spots: Pt[] = [];
      const zs = new Set<number>([z0, z1]);
      for (let zz = BZ0; zz <= z1 + 0.01; zz += BAY) if (zz >= z0 - 0.01) zs.add(zz);
      for (const zz of zs) {
        if (zz > TZ0 - 0.3) spots.push([BX1 + 0.14, zz]);
        else spots.push([BX0 - 0.14, zz], [BX1 + 0.14, zz]);
      }
      const pil = new THREE.InstancedMesh(i === 0 ? pilasterGeoGround : pilasterGeoUpper, mF, spots.length);
      spots.forEach(([x, zz], k) => {
        m4.makeTranslation(x, h / 2, Math.max(BZ0 + 0.14, Math.min(zz, BZ1)));
        pil.setMatrixAt(k, m4);
      });
      pil.castShadow = true;
      pil.receiveShadow = true;
      keep(pil);
      group.add(pil);
    }

    // Curved front block.
    if (i === 0) {
      const mG = night(std("#ffffff", { map: storeTex, roughness: 0.2, metalness: 0.2, emissive: "#ffdcab", emissiveIntensity: 0, transparent: true }), 0.5);
      mats.push(mG);
      group.add(band(frontPoly(1.1), 3.3, mG, 0));
      group.add(band(frontPoly(0), h - 3.3, mW, 3.3));
      const colGeo = keep(new THREE.CylinderGeometry(0.26, 0.26, 3.3, 12));
      for (const x of [-2.8, 1.2, 5.2, 9.2]) {
        const col = new THREE.Mesh(colGeo, mW);
        col.position.set(x, 1.65, arcZ(x) - 0.45);
        col.castShadow = true;
        group.add(col);
      }
    } else {
      const mR = ribbon();
      mats.push(mR);
      group.add(band(frontPoly(0), 1.2, mW, 0)); // white spandrel
      group.add(band(frontPoly(0.35), h - 1.2, mW, 1.2)); // recessed core behind the glass
      const glass = new THREE.Mesh(arcStrip(FX0 + 0.55, FX1 - 0.33, 1.28, h - 0.06, 0.33), mR);
      group.add(glass);
      // The ribbon wraps the right-hand corner.
      const wrapLen = arcZ(FX1) - 0.35 - BZ1;
      const wrapGeo = keep(new THREE.PlaneGeometry(wrapLen, h - 1.34));
      const uv = wrapGeo.attributes.uv;
      for (let k = 0; k < uv.count; k++) uv.setX(k, (uv.getX(k) * wrapLen) / arcLen);
      const wrap = new THREE.Mesh(wrapGeo, mR);
      wrap.rotation.y = Math.PI / 2;
      wrap.position.set(FX1 - 0.32, 1.28 + (h - 1.34) / 2, BZ1 + wrapLen / 2);
      group.add(wrap);
    }

    // Terrace in the gap between the upper volumes (roof of the floor below the gap).
    if (i === GAP_FROM - 1) {
      const rail = band(rectPoly(BX0, BX1, GAP[0], GAP[1]), 0.9, mW, h, [rectPoly(BX0, BX1, GAP[0], GAP[1], 0.3)]);
      group.add(rail);
      const pipeMat = std("#2a63d6", { roughness: 0.45, metalness: 0.3, transparent: true });
      mats.push(pipeMat);
      const pipeGeo = keep(new THREE.CylinderGeometry(0.18, 0.18, 19, 10));
      for (const zz of [-33.2, -34.4]) {
        const pipe = new THREE.Mesh(pipeGeo, pipeMat);
        pipe.rotation.z = Math.PI / 2;
        pipe.position.set(0, h + 0.55, zz);
        group.add(pipe);
      }
      const riserGeo = keep(new THREE.CylinderGeometry(0.16, 0.16, FLOOR_H * 2, 8));
      for (const x of [-7, 6]) {
        const riser = new THREE.Mesh(riserGeo, pipeMat);
        riser.position.set(x, h + FLOOR_H, GAP[1] - 0.25);
        group.add(riser);
      }
    }

    // Illustrative floor plan (shown in the tour)
    const plan = new THREE.Group();
    plan.visible = false;
    const slabMat = std("#f4f6fa", { roughness: 0.9 });
    for (const poly of levelPolys(i, 0.45)) {
      const slab = band(poly, 0.12, slabMat, 0.02);
      slab.castShadow = false;
      plan.add(slab);
    }
    const bedGeo = keep(new RoundedBoxGeometry(1.1, 0.5, 2.1, 2, 0.15));
    const pillowGeo = box(0.9, 0.18, 0.45);
    const bedMat = std("#ffffff", { roughness: 0.6 });
    const pillowMat = std("#1F5BD8", { roughness: 0.6 });
    for (const z of info.zones) {
      const zone = band(zonePoly(z), 0.5, std(z.color, { roughness: 0.7 }), 0.14);
      zone.castShadow = false;
      plan.add(zone);
      if (!z.beds) continue;
      // Beds in one or two rows along the zone's long side, heads to the outer walls.
      const lenX = z.x[1] - z.x[0];
      const lenZ = Math.min(z.z[1], FZ) - z.z[0];
      const alongZ = lenZ >= lenX;
      const across = alongZ ? lenX : lenZ;
      const along = alongZ ? lenZ : lenX;
      const rows = across >= 7 && z.beds > 1 ? 2 : 1;
      const perRow = Math.ceil(z.beds / rows);
      const cAcross = alongZ ? (z.x[0] + z.x[1]) / 2 : z.z[0] + lenZ / 2;
      const start = alongZ ? z.z[0] : z.x[0];
      const beds = new THREE.InstancedMesh(bedGeo, bedMat, z.beds);
      const pillows = new THREE.InstancedMesh(pillowGeo, pillowMat, z.beds);
      for (let b = 0; b < z.beds; b++) {
        const row = Math.floor(b / perRow);
        const k = b % perRow;
        const side = rows === 2 ? (row === 0 ? 1 : -1) : 1;
        const off = rows === 2 ? side * (across / 2 - 1.8) : 0;
        const a = start + 1.2 + ((k + 0.5) * (along - 2.4)) / perRow;
        const [x, zz] = alongZ ? [cAcross + off, a] : [a, cAcross + off];
        q.setFromAxisAngle(up, alongZ ? Math.PI / 2 : 0);
        m4.compose(v3.set(x, 0.9, zz), q, one);
        beds.setMatrixAt(b, m4);
        const px = alongZ ? x + side * 0.75 : x;
        const pz = alongZ ? zz : zz + side * 0.75;
        m4.compose(v3.set(px, 1.2, pz), q, one);
        pillows.setMatrixAt(b, m4);
      }
      keep(beds);
      keep(pillows);
      plan.add(beds, pillows);
    }
    if (i > 0) {
      const corridorMat = std("#dfe5ee");
      for (const [z0, z1] of mainVols(i)) {
        const len = (z1 === BZ1 ? FZ : z1) - z0 - 2;
        const corridor = new THREE.Mesh(box(2.2, 0.06, len), corridorMat);
        corridor.position.set(0, 0.68, z0 + 1 + len / 2);
        plan.add(corridor);
      }
    }
    group.add(plan);

    root.add(group);
    floors.push({ info, group, mats, plan, baseY });
  }

  /* ----- Roof: parapets, the name band, plant rooms, tanks and AC units ----- */
  const roof = new THREE.Group();
  roof.position.y = ROOF_Y;
  const roofWhite = white();
  const roofFrame = frame();
  const roofDeck = std("#dfe4ea", { roughness: 0.95, transparent: true });
  const tankMat = std("#c9d3de", { roughness: 0.45, metalness: 0.35, transparent: true });
  const roofMats: THREE.Material[] = [roofWhite, roofFrame, roofDeck, tankMat];
  for (const [z0, z1] of mainVols(LEVELS - 1)) {
    roof.add(band(rectPoly(BX0, BX1, z0, z1), PARAPET_H, roofWhite, 0, [rectPoly(BX0, BX1, z0, z1, 0.35)]));
    const deck = band(rectPoly(BX0, BX1, z0, z1, 0.3), 0.08, roofDeck, 0);
    deck.castShadow = false;
    roof.add(deck);
    const beam = band(rectPoly(BX0, BX1, z0, z1, -0.22), 0.42, roofFrame, 0);
    beam.castShadow = false;
    roof.add(beam);
  }
  // White band above the top ribbon, with the name.
  roof.add(band(frontPoly(0), SIGN_H, roofWhite, 0));
  const signMat = keep(new THREE.MeshBasicMaterial({ map: keep(signTexture("MINDORO MEDICAL CENTER", "#1c2f8c")), transparent: true }));
  roofMats.push(signMat);
  const sign = new THREE.Mesh(arcStrip(FX0 + 0.7, FX1 - 0.5, 0.45, SIGN_H - 0.35, -0.04), signMat);
  roof.add(sign);
  // Water-tank rooms beside the gap and at the rear, with tanks on top.
  const plantGeo = keep(new RoundedBoxGeometry(7, 3.6, 6, 2, 0.2));
  const tankGeo = keep(new THREE.CylinderGeometry(1.15, 1.15, 2, 16));
  for (const [x, zz] of [
    [-3, -26.5],
    [-3, -41.5],
    [3, -64],
  ] as Pt[]) {
    const plant = new THREE.Mesh(plantGeo, roofWhite);
    plant.position.set(x, 1.8, zz);
    plant.castShadow = true;
    roof.add(plant);
    for (const dx of [-1.5, 1.5]) {
      const tank = new THREE.Mesh(tankGeo, tankMat);
      tank.position.set(x + dx, 4.6, zz);
      tank.castShadow = true;
      roof.add(tank);
    }
  }
  // AC units behind the front block.
  const acGeo = keep(new RoundedBoxGeometry(1.4, 1, 1.1, 1, 0.1));
  const acs = new THREE.InstancedMesh(acGeo, tankMat, 6);
  [
    [1, -4],
    [3, -4],
    [5, -4],
    [-7, -12],
    [-7, -14.5],
    [6, -50],
  ].forEach(([x, zz], k) => {
    m4.makeTranslation(x, 0.55, zz);
    acs.setMatrixAt(k, m4);
  });
  acs.castShadow = true;
  keep(acs);
  roof.add(acs);
  root.add(roof);

  /* ----- Glass tower at the front-left corner ----- */
  const tower = new THREE.Group();
  const towerWhite = white();
  const towerTex = keep(towerGlassTexture());
  const glassH = ROOF_Y + 0.4 - (PODIUM + GF_H + 0.5);
  towerTex.repeat.set(1, glassH / FLOOR_H);
  const towerGlass = night(
    keep(
      new THREE.MeshPhysicalMaterial({
        map: towerTex,
        roughness: 0.14,
        metalness: 0.2,
        clearcoat: 0.7,
        clearcoatRoughness: 0.06,
        envMapIntensity: 0.85,
        emissive: "#8fb4ff",
        emissiveIntensity: 0,
        transparent: true,
      }),
    ),
    0.3,
  );
  const tw = TX1 - TX0;
  const td = TZ1 - TZ0;
  const tcx = (TX0 + TX1) / 2;
  const tcz = (TZ0 + TZ1) / 2;
  const body = new THREE.Mesh(keep(new RoundedBoxGeometry(tw, TOWER_TOP - PODIUM, td, 2, 0.12)), towerWhite);
  body.position.set(tcx, PODIUM + (TOWER_TOP - PODIUM) / 2, tcz);
  body.castShadow = body.receiveShadow = true;
  tower.add(body);
  const lip = new THREE.Mesh(box(tw + 0.3, 0.35, td + 0.3), towerWhite);
  lip.position.set(tcx, TOWER_TOP + 0.1, tcz);
  tower.add(lip);
  const curtain = new THREE.Mesh(box(tw - 1.3, glassH, 0.32), towerGlass);
  curtain.position.set(tcx, PODIUM + GF_H + 0.5 + glassH / 2, TZ1 + 0.1);
  curtain.castShadow = true;
  tower.add(curtain);
  // Emblem on the white top, facing the road and the left side.
  const emblemMat = keep(new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true }));
  const emblemGeo = keep(new THREE.PlaneGeometry(3.9, 3.9));
  const e1 = new THREE.Mesh(emblemGeo, emblemMat);
  e1.position.set(tcx, TOWER_TOP - 2.5, TZ1 + 0.03);
  const e2 = new THREE.Mesh(emblemGeo, emblemMat);
  e2.rotation.y = -Math.PI / 2;
  e2.position.set(TX0 - 0.03, TOWER_TOP - 2.5, tcz + 1.5);
  e1.visible = e2.visible = false; // shown once the emblem image has loaded
  tower.add(e1, e2);
  if (opts.emblemUrl) {
    new THREE.TextureLoader().load(opts.emblemUrl, (tex) => {
      if (disposed) {
        tex.dispose();
        return;
      }
      tex.colorSpace = THREE.SRGBColorSpace;
      keep(tex);
      emblemMat.map = tex;
      emblemMat.needsUpdate = true;
      e1.visible = e2.visible = true;
      opts.onTextureLoad?.();
    });
  }
  // EMERGENCY in red at the base, and the ER doors.
  const erMat = keep(new THREE.MeshBasicMaterial({ map: keep(signTexture("EMERGENCY", "#c8202b", 1024, 120)), transparent: true }));
  const erSign = new THREE.Mesh(keep(new THREE.PlaneGeometry(tw - 0.6, (tw - 0.6) * (120 / 1024) * 1.15)), erMat);
  erSign.position.set(tcx, PODIUM + 3.45, TZ1 + 0.03);
  tower.add(erSign);
  const doorMat = night(std("#22344f", { roughness: 0.25, metalness: 0.3, emissive: "#ffe0b5", emissiveIntensity: 0, transparent: true }), 0.6);
  const door = new THREE.Mesh(keep(new THREE.PlaneGeometry(3.4, 2.5)), doorMat);
  door.position.set(tcx, PODIUM + 1.25, TZ1 + 0.02);
  tower.add(door);
  const towerMats: THREE.Material[] = [towerWhite, towerGlass, emblemMat, erMat, doorMat];
  root.add(tower);

  /* ----- Site: podium, deck, ramps, arch, roads, parking, fields ----- */
  const site = new THREE.Group();
  const flat = (w: number, d: number, color: string | THREE.Material, x: number, y: number, z: number) => {
    const mesh = new THREE.Mesh(keep(new THREE.PlaneGeometry(w, d)), typeof color === "string" ? std(color, { roughness: 0.95 }) : color);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, y, z);
    mesh.receiveShadow = true;
    return mesh;
  };

  const paddy = keep(paddyTexture());
  paddy.repeat.set(2400 / 64, 2400 / 64);
  const ground = new THREE.Mesh(keep(new THREE.CircleGeometry(1200, 48)), std("#ffffff", { map: paddy, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  site.add(ground);
  site.add(flat(40, 106, "#d8d4c7", 4, 0.04, -21)); // site pad
  site.add(flat(6, 160, "#bda783", 27, 0.07, -42)); // service road along the right side
  site.add(flat(130, 6, "#d3d7dc", 0, 0.07, 35)); // sidewalk
  const road = flat(900, 12, "#3d434c", 0, 0.1, ROAD_Z);
  site.add(road);
  const dashGeo = keep(new THREE.PlaneGeometry(4, 0.25));
  const dashes = new THREE.InstancedMesh(dashGeo, keep(new THREE.MeshBasicMaterial({ color: "#eef0f3" })), 90);
  const rot = new THREE.Matrix4().makeRotationX(-Math.PI / 2);
  for (let k = 0; k < 90; k++) {
    m4.makeTranslation(-450 + k * 10, 0.13, ROAD_Z).multiply(rot);
    dashes.setMatrixAt(k, m4);
  }
  keep(dashes);
  site.add(dashes);

  // Podium: the street-level storey under the deck and the building.
  const podiumWall = std("#e7ebf0");
  const deckTop = std("#cfd5dc", { roughness: 0.95 });
  site.add(band(rectPoly(BX0, BX1, BZ0, DECK_Z), PODIUM, [deckTop, podiumWall], 0));
  const opening = new THREE.Mesh(keep(new THREE.PlaneGeometry(COURT_X * 2 - 0.4, PODIUM - 0.6)), std("#29313c", { roughness: 1 }));
  opening.position.set(0, (PODIUM - 0.6) / 2 + 0.1, DECK_Z + 0.02);
  site.add(opening);
  const parapet = new THREE.Mesh(box(COURT_X * 2, 1, 0.25), podiumWall);
  parapet.position.set(0, PODIUM + 0.5, DECK_Z - 0.12);
  parapet.castShadow = true;
  site.add(parapet);

  // Ramps from the street up to the deck, gold railings outside, white walls inside.
  const rampShape = new THREE.Shape();
  rampShape.moveTo(0, 0);
  rampShape.lineTo(0, PODIUM);
  rampShape.lineTo(RAMP_L, 0);
  rampShape.closePath();
  const rampGeo = keep(new THREE.ExtrudeGeometry(rampShape, { depth: RAMP_W, bevelEnabled: false }));
  rampGeo.rotateY(-Math.PI / 2); // length → +z, width → -x
  const rampTex = keep(rampTexture());
  rampTex.repeat.set(1 / 0.7, 1);
  const rampTop = std("#ffffff", { map: rampTex, roughness: 0.95 });
  const gold = std("#e2ad35", { roughness: 0.5, metalness: 0.25 });
  const slope = Math.atan2(PODIUM, RAMP_L);
  const hyp = Math.hypot(PODIUM, RAMP_L);
  const railGeo = box(0.14, 1, hyp);
  for (const [xRight, outerX, innerX] of [
    [-COURT_X, BX0 + 0.07, -COURT_X - 0.07],
    [BX1, BX1 - 0.07, COURT_X + 0.07],
  ] as [number, number, number][]) {
    const ramp = new THREE.Mesh(rampGeo, [podiumWall, rampTop]);
    ramp.position.set(xRight, 0, DECK_Z);
    ramp.castShadow = ramp.receiveShadow = true;
    site.add(ramp);
    for (const [x, mat] of [
      [outerX, gold],
      [innerX, podiumWall],
    ] as [number, THREE.Material][]) {
      const rail = new THREE.Mesh(railGeo, mat);
      rail.rotation.x = slope;
      rail.position.set(x, PODIUM / 2 + 0.5, DECK_Z + RAMP_L / 2);
      rail.castShadow = true;
      site.add(rail);
    }
  }
  // Drop-off court and the white arch over it.
  site.add(flat(COURT_X * 2, RAMP_L, "#c8cdd3", 0, 0.08, DECK_Z + RAMP_L / 2));
  const AH = PODIUM + 1.8;
  const AW = COURT_X;
  const t = 0.6;
  const r = 2.2;
  const arch = new THREE.Shape();
  arch.moveTo(-AW, 0);
  arch.lineTo(-AW, AH - r);
  arch.quadraticCurveTo(-AW, AH, -AW + r, AH);
  arch.lineTo(AW - r, AH);
  arch.quadraticCurveTo(AW, AH, AW, AH - r);
  arch.lineTo(AW, 0);
  arch.lineTo(AW - t, 0);
  arch.lineTo(AW - t, AH - t - (r - t));
  arch.quadraticCurveTo(AW - t, AH - t, AW - r, AH - t);
  arch.lineTo(-AW + r, AH - t);
  arch.quadraticCurveTo(-AW + t, AH - t, -AW + t, AH - t - (r - t));
  arch.lineTo(-AW + t, 0);
  arch.closePath();
  const archMesh = new THREE.Mesh(keep(new THREE.ExtrudeGeometry(arch, { depth: 3.6, bevelEnabled: false, curveSegments: 8 })), std("#f6f8fb", { roughness: 0.7 }));
  archMesh.position.set(0, 0, DECK_Z + 0.2);
  archMesh.castShadow = archMesh.receiveShadow = true;
  site.add(archMesh);

  // Cars (instanced): along the right side, in the court and on the highway.
  const rnd = seeded(7);
  const cars: { x: number; z: number; r: number }[] = [];
  for (let zz = -64; zz <= 28; zz += 3) if (rnd() < (detail === "high" ? 0.62 : 0.4)) cars.push({ x: 15.2, z: zz, r: Math.PI / 2 });
  cars.push({ x: -2.6, z: DECK_Z + 8, r: 0 }, { x: 2.6, z: DECK_Z + 12, r: 0 }, { x: -30, z: ROAD_Z - 3, r: Math.PI / 2 }, { x: 34, z: ROAD_Z + 3, r: -Math.PI / 2 });
  const carColors = ["#f2f3f5", "#c9ced6", "#2b2f36", "#1F5BD8", "#b9262f", "#e8e9eb", "#7b8794"];
  const bodyGeo = keep(new RoundedBoxGeometry(1.9, 1.0, 4.3, 2, 0.35));
  const cabinGeo = keep(new RoundedBoxGeometry(1.7, 0.75, 2.3, 2, 0.3));
  const bodies = new THREE.InstancedMesh(bodyGeo, std("#ffffff", { roughness: 0.35, metalness: 0.4 }), cars.length);
  const cabins = new THREE.InstancedMesh(cabinGeo, std("#1b2230", { roughness: 0.2, metalness: 0.5 }), cars.length);
  const col = new THREE.Color();
  cars.forEach((c, k) => {
    q.setFromAxisAngle(up, c.r);
    m4.compose(v3.set(c.x, 0.75, c.z), q, one);
    bodies.setMatrixAt(k, m4);
    bodies.setColorAt(k, col.set(carColors[k % carColors.length]));
    const off = new THREE.Vector3(0, 0.8, -0.2).applyQuaternion(q);
    m4.compose(v3.set(c.x + off.x, 0.75 + off.y, c.z + off.z), q, one);
    cabins.setMatrixAt(k, m4);
  });
  bodies.castShadow = cabins.castShadow = true;
  keep(bodies);
  keep(cabins);
  site.add(bodies, cabins);

  // Ambulance on the deck by the ER doors.
  const amb = new THREE.Group();
  const ambBody = new THREE.Mesh(keep(new RoundedBoxGeometry(2.1, 2.2, 5.2, 2, 0.3)), std("#f7f8fa", { roughness: 0.4, metalness: 0.2 }));
  ambBody.position.y = 1.35;
  const stripe = new THREE.Mesh(box(2.16, 0.32, 4.9), std("#c8202b", { roughness: 0.5 }));
  stripe.position.y = 1.25;
  const shield = new THREE.Mesh(box(1.9, 0.8, 0.1), std("#1b2230", { roughness: 0.2, metalness: 0.5 }));
  shield.position.set(0, 1.85, 2.58);
  const lights = new THREE.Mesh(box(1.2, 0.18, 0.35), std("#d62b34", { emissive: "#ff3b3b", emissiveIntensity: 0.4 }));
  lights.position.set(0, 2.52, 1.9);
  ambBody.castShadow = true;
  amb.add(ambBody, stripe, shield, lights);
  amb.position.set(tcx + 1.2, PODIUM, TZ1 + 4.2);
  amb.rotation.y = 0.15;
  site.add(amb);

  // Trees (instanced): banana and mango clumps beside the site, tree lines between the paddies.
  const treeSpots: { x: number; z: number; s: number }[] = [];
  const add = (x: number, z: number, s: number) => {
    if (x > -17 && x < 33 && z > -80 && z < 52) return; // keep the site clear
    if (z > ROAD_Z - 8 && z < ROAD_Z + 8) return; // and the highway
    treeSpots.push({ x, z, s });
  };
  for (let zz = -74; zz <= 34; zz += 5) add(-19 - rnd() * 6, zz + rnd() * 3, 0.7 + rnd() * 0.4);
  for (let k = 0; k < (detail === "high" ? 70 : 34); k++) {
    const a = rnd() * Math.PI * 2;
    const d = 70 + rnd() * 220;
    add(Math.cos(a) * d, Math.sin(a) * d - 20, 0.8 + rnd() * 0.6);
  }
  for (let x = -120; x <= 120; x += 12) add(x + rnd() * 4, ROAD_Z + 14 + rnd() * 4, 0.8 + rnd() * 0.3);
  const trunkGeo = keep(new THREE.CylinderGeometry(0.22, 0.3, 2.4, 6));
  const leafGeo = keep(new THREE.IcosahedronGeometry(2.3, 0));
  const trunks = new THREE.InstancedMesh(trunkGeo, std("#7a5b3e", { roughness: 1 }), treeSpots.length);
  const leaves = new THREE.InstancedMesh(leafGeo, std("#ffffff", { roughness: 0.9, flatShading: true }), treeSpots.length);
  const leafColors = ["#4f9a52", "#5fae5c", "#3f8a4a", "#6cb865"];
  treeSpots.forEach((p, k) => {
    m4.compose(v3.set(p.x, 1.2 * p.s, p.z), q.identity(), new THREE.Vector3(p.s, p.s, p.s));
    trunks.setMatrixAt(k, m4);
    q.setFromAxisAngle(up, k);
    m4.compose(v3.set(p.x, 3.6 * p.s, p.z), q, new THREE.Vector3(p.s, p.s * 1.1, p.s));
    leaves.setMatrixAt(k, m4);
    leaves.setColorAt(k, col.set(leafColors[k % leafColors.length]));
  });
  trunks.castShadow = leaves.castShadow = true;
  keep(trunks);
  keep(leaves);
  site.add(trunks, leaves);

  // Neighbouring low roofs and a distant blue-roofed hall (scenery only).
  if (detail === "high") {
    const shedWall = std("#e9e6df");
    const prism = keep(new THREE.CylinderGeometry(1, 1, 1, 3));
    for (const [x, zz, w, d, color] of [
      [-34, 22, 14, 9, "#a8553f"],
      [-38, 4, 10, 12, "#9aa3ad"],
      [-30, -14, 12, 8, "#5f8f8a"],
      [44, 18, 12, 9, "#9aa3ad"],
    ] as [number, number, number, number, string][]) {
      const walls = new THREE.Mesh(box(w, 3, d), shedWall);
      walls.position.set(x, 1.5, zz);
      const roofMesh = new THREE.Mesh(prism, std(color, { roughness: 0.8 }));
      roofMesh.rotation.z = Math.PI / 2;
      roofMesh.rotation.y = Math.PI / 2;
      roofMesh.scale.set(d * 0.62, w + 0.6, 1.6);
      roofMesh.position.set(x, 3.6, zz);
      walls.castShadow = roofMesh.castShadow = true;
      site.add(walls, roofMesh);
    }
    const hall = new THREE.Mesh(box(30, 5, 22), shedWall);
    hall.position.set(80, 2.5, -110);
    const vault = new THREE.Mesh(keep(new THREE.CylinderGeometry(11, 11, 30, 20, 1, false, 0, Math.PI)), std("#2f6fd6", { roughness: 0.5 }));
    vault.rotation.z = Math.PI / 2;
    vault.rotation.y = Math.PI / 2;
    vault.position.set(80, 5, -110);
    vault.scale.set(1, 1, 0.55);
    site.add(hall, vault);
  }

  // Distant hills
  const hillMat = std("#6f9a86", { roughness: 1, flatShading: true });
  const hillGeo = keep(new THREE.ConeGeometry(1, 1, 7));
  for (let k = 0; k < 16; k++) {
    const a = -Math.PI * 0.98 + (k / 15) * Math.PI * 0.96;
    const rr = 560 + ((k * 53) % 140);
    const hill = new THREE.Mesh(hillGeo, hillMat);
    hill.scale.set(90 + ((k * 31) % 70), 24 + ((k * 17) % 32), 70);
    hill.position.set(Math.cos(a) * rr, hill.scale.y / 2 - 2, Math.sin(a) * rr - 40);
    site.add(hill);
  }
  root.add(site);

  return {
    root,
    floors,
    roof,
    roofMats,
    tower,
    towerMats,
    site,
    setNight(on) {
      for (const { m, k } of nightMats) m.emissiveIntensity = on ? k : 0;
    },
    dispose() {
      disposed = true;
      for (const d of disposables) d.dispose();
    },
  };
}

/** Sky gradient used as the scene background. */
export function skyTexture(top: string, mid: string, horizon: string) {
  const c = document.createElement("canvas");
  c.width = 4;
  c.height = 256;
  const g = c.getContext("2d")!;
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, top);
  grad.addColorStop(0.55, mid);
  grad.addColorStop(0.8, horizon);
  grad.addColorStop(1, horizon);
  g.fillStyle = grad;
  g.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
