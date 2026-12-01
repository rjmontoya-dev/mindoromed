// The MMCC logo rebuilt in Three.js: eight glass-blue petals, a navy and gold cross
// with faceted arms, a white octagon, and the staff and snake in the centre.
// One scene powers both the opening loader (with the assembly animation) and the hero.

import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

export type LogoSceneOptions = {
  /** Start disassembled and wait for playIntro(). */
  intro?: boolean;
  /** Follow the pointer with a gentle tilt. */
  interactive?: boolean;
  /** Extra zoom-out so the logo has air around it (1 = fits tightly). */
  padding?: number;
};

export type LogoScene = {
  playIntro: () => Promise<void>;
  setPointer: (x: number, y: number) => void;
  setActive: (active: boolean) => void;
  resize: () => void;
  dispose: () => void;
};

const NAVY = 0x1b2a6b;
const GOLD = 0xf2cf1d;
export const INTRO_SECONDS = 2.15;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const span = (t: number, start: number, end: number) => clamp01((t - start) / (end - start));
const easeOutCubic = (p: number) => 1 - Math.pow(1 - p, 3);
const easeOutBack = (p: number) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2);
};

/** Rounded "pill" outline pointing up from the origin. */
function stadium(width: number, length: number, grow = 0) {
  const r = width / 2 + grow;
  const capY = length - width / 2;
  const s = new THREE.Shape();
  s.moveTo(-r, 0);
  s.lineTo(-r, capY);
  s.absarc(0, capY, r, Math.PI, 0, true);
  s.lineTo(r, 0);
  s.closePath();
  return s;
}

/** Outline of a plus sign: arms `a` wide (half) and `b` long (half). */
function plusPoints(a: number, b: number): [number, number][] {
  return [[-a, b], [a, b], [a, a], [b, a], [b, -a], [a, -a], [a, -b], [-a, -b], [-a, -a], [-b, -a], [-b, a], [-a, a]];
}

function plusShape(a: number, b: number) {
  const pts = plusPoints(a, b);
  const s = new THREE.Shape();
  s.moveTo(pts[0][0], pts[0][1]);
  for (const [x, y] of pts.slice(1)) s.lineTo(x, y);
  s.closePath();
  return s;
}

/** Four-sided low pyramid, used for the faceted "gem" arms of the cross. */
function pyramid(w: number, h: number, height: number) {
  const x = w / 2;
  const y = h / 2;
  const v = [
    [-x, -y, 0], [x, -y, 0], [0, 0, height],
    [x, -y, 0], [x, y, 0], [0, 0, height],
    [x, y, 0], [-x, y, 0], [0, 0, height],
    [-x, y, 0], [-x, -y, 0], [0, 0, height],
  ].flat();
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
  g.computeVertexNormals();
  return g;
}

export function createLogoScene(canvas: HTMLCanvasElement, options: LogoSceneOptions = {}): LogoScene {
  const { intro = false, interactive = true, padding = 1.12 } = options;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  const coarse = typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, coarse ? 1.5 : 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.92;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envTarget.texture;
  scene.environmentIntensity = 0.5;

  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 50);

  scene.add(new THREE.AmbientLight(0xcfe6ff, 0.22));
  const key = new THREE.DirectionalLight(0xffffff, 1.25);
  key.position.set(-2.5, 3.5, 5);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x8fd0ff, 0.8);
  rim.position.set(3, -2, 2.5);
  scene.add(rim);
  const sweep = new THREE.PointLight(0xffffff, 12, 9, 2);
  scene.add(sweep);

  const disposables: { dispose: () => void }[] = [envTarget, pmrem];
  const track = <T extends { dispose: () => void }>(x: T) => {
    disposables.push(x);
    return x;
  };

  /* ---------- Materials ---------- */
  const glass = track(new THREE.MeshPhysicalMaterial({
    vertexColors: true, roughness: 0.28, metalness: 0.0, clearcoat: 0.7, clearcoatRoughness: 0.12, envMapIntensity: 0.6,
  }));
  const navy = track(new THREE.MeshStandardMaterial({ color: NAVY, roughness: 0.45, metalness: 0.2 }));
  const gold = track(new THREE.MeshPhysicalMaterial({ color: GOLD, roughness: 0.22, metalness: 0.85, clearcoat: 0.6, emissive: 0x5a4300, emissiveIntensity: 0.35 }));
  const gem = track(new THREE.MeshPhysicalMaterial({ color: 0x2c88c9, roughness: 0.3, metalness: 0.05, clearcoat: 0.6, clearcoatRoughness: 0.1, flatShading: true }));
  const gemBase = track(new THREE.MeshStandardMaterial({ color: 0x135a9e, roughness: 0.4 }));
  const white = track(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35, emissive: 0xffffff, emissiveIntensity: 0.45 }));
  const ink = track(new THREE.MeshStandardMaterial({ color: NAVY, roughness: 0.4, metalness: 0.15 }));

  /* ---------- Petals ---------- */
  const root = new THREE.Group();
  scene.add(root);
  const flower = new THREE.Group();
  root.add(flower);

  const W = 0.54;
  const LEN = 1.0;
  const glassGeo = track(new THREE.ExtrudeGeometry(stadium(W, LEN), {
    depth: 0.07, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.035, bevelSegments: 5, curveSegments: 28,
  }));
  // Blue gradient: deeper near the centre, lighter and slightly aqua toward the tip, with a soft diagonal sheen.
  {
    const pos = glassGeo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const deep = new THREE.Color(0x0a4386);
    const light = new THREE.Color(0x2a86c8);
    const c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i) / LEN;
      const x = pos.getX(i) / W;
      const k = clamp01(0.15 + y * 0.75 + x * 0.35);
      c.copy(deep).lerp(light, k * k * (3 - 2 * k));
      colors.set([c.r, c.g, c.b], i * 3);
    }
    glassGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  }
  const rimGeo = track(new THREE.ExtrudeGeometry(stadium(W, LEN, 0.08), { depth: 0.05, bevelEnabled: false, curveSegments: 28 }));

  const petals: THREE.Group[] = [];
  for (let i = 0; i < 8; i++) {
    const g = new THREE.Group();
    const cardinal = i % 2 === 0;
    g.rotation.z = -i * (Math.PI / 4);
    g.position.z = cardinal ? 0.13 : 0;
    const rimMesh = new THREE.Mesh(rimGeo, navy);
    const glassMesh = new THREE.Mesh(glassGeo, glass);
    glassMesh.position.z = 0.05;
    g.add(rimMesh, glassMesh);
    flower.add(g);
    petals.push(g);
  }
  // Cardinal petals bloom first, then the diagonals fill in.
  const petalOrder = [0, 2, 4, 6, 1, 3, 5, 7];

  /* ---------- Cross ---------- */
  const A = 0.29;
  const B = 0.61;
  const cross = new THREE.Group();
  cross.position.z = 0.3;
  root.add(cross);

  const plateGeo = track(new THREE.ExtrudeGeometry(plusShape(A + 0.045, B + 0.055), { depth: 0.05, bevelEnabled: false }));
  cross.add(new THREE.Mesh(plateGeo, navy));
  const baseGeo = track(new THREE.ExtrudeGeometry(plusShape(A, B), { depth: 0.03, bevelEnabled: false }));
  const base = new THREE.Mesh(baseGeo, gemBase);
  base.position.z = 0.05;
  cross.add(base);

  const armLen = B - A;
  const pyrGeo = track(pyramid(A * 2 - 0.06, armLen - 0.03, 0.1));
  for (let i = 0; i < 4; i++) {
    const m = new THREE.Mesh(pyrGeo, gem);
    const holder = new THREE.Group();
    holder.rotation.z = -i * (Math.PI / 2);
    m.position.set(0, A + armLen / 2, 0.08);
    holder.add(m);
    cross.add(holder);
  }

  // Gold outline, built as twelve bars so it can "draw itself" one side at a time.
  const frame = new THREE.Group();
  frame.position.z = 0.08;
  cross.add(frame);
  const T = 0.045;
  const bars: { mesh: THREE.Mesh; length: number }[] = [];
  const outline = plusPoints(A, B);
  let frameLength = 0;
  for (let i = 0; i < outline.length; i++) {
    const [x1, y1] = outline[i];
    const [x2, y2] = outline[(i + 1) % outline.length];
    const length = Math.hypot(x2 - x1, y2 - y1) + T;
    const geo = track(new THREE.BoxGeometry(length, T, 0.07));
    geo.translate(length / 2 - T / 2, 0, 0.035);
    const mesh = new THREE.Mesh(geo, gold);
    mesh.position.set(x1, y1, 0);
    mesh.rotation.z = Math.atan2(y2 - y1, x2 - x1);
    frame.add(mesh);
    bars.push({ mesh, length });
    frameLength += length;
  }

  /* ---------- Octagon and Rod of Asclepius ---------- */
  const centre = new THREE.Group();
  centre.position.z = 0.42;
  root.add(centre);

  const octGeo = track(new THREE.CylinderGeometry(0.3, 0.3, 0.06, 8));
  const octagon = new THREE.Mesh(octGeo, white);
  octagon.rotation.x = Math.PI / 2;
  octagon.rotation.y = Math.PI / 8;
  centre.add(octagon);

  const staffShape = new THREE.Shape();
  staffShape.moveTo(-0.018, 0.25);
  staffShape.lineTo(0.02, 0.215);
  staffShape.lineTo(0.012, -0.2);
  staffShape.lineTo(0.002, -0.262);
  staffShape.lineTo(-0.012, -0.2);
  staffShape.closePath();
  const staffGeo = track(new THREE.ExtrudeGeometry(staffShape, { depth: 0.02, bevelEnabled: false }));
  const staff = new THREE.Mesh(staffGeo, ink);
  staff.position.z = 0.035;
  centre.add(staff);

  const snakePath = new THREE.CatmullRomCurve3(
    [
      [0.128, 0.128], [0.1, 0.162], [0.03, 0.165], [-0.06, 0.13], [-0.088, 0.08], [-0.02, 0.035],
      [0.07, 0.0], [0.07, -0.05], [0.0, -0.08], [-0.06, -0.11], [-0.045, -0.15], [0.0, -0.172], [0.04, -0.195], [0.015, -0.222],
    ].map(([x, y], i) => new THREE.Vector3(x, y, 0.045 + Math.sin(i * 1.4) * 0.012)),
  );
  const snakeGeo = track(new THREE.TubeGeometry(snakePath, 120, 0.0165, 10, false));
  const snake = new THREE.Mesh(snakeGeo, ink);
  centre.add(snake);
  const snakeCount = snakeGeo.index ? snakeGeo.index.count : snakeGeo.attributes.position.count;
  const headGeo = track(new THREE.SphereGeometry(0.026, 16, 12));
  const head = new THREE.Mesh(headGeo, ink);
  head.scale.set(1.5, 0.95, 0.9);
  head.position.set(0.128, 0.13, 0.05);
  head.rotation.z = -0.5;
  centre.add(head);

  /* ---------- Assembly timeline ---------- */
  function pose(t: number) {
    // Petals
    petalOrder.forEach((index, n) => {
      const p = span(t, 0.05 + n * 0.075, 0.6 + n * 0.075);
      const s = p <= 0 ? 0.0001 : easeOutBack(p);
      petals[index].scale.set(Math.max(0.0001, s * (0.6 + 0.4 * p)), Math.max(0.0001, s), Math.max(0.0001, p));
    });
    flower.rotation.z = (1 - easeOutCubic(span(t, 0, 1.15))) * -1.6;

    // Cross plate and facets
    const cp = span(t, 0.8, 1.3);
    const cs = cp <= 0 ? 0.0001 : easeOutBack(cp);
    cross.scale.set(cs, cs, Math.max(0.0001, cp));
    cross.rotation.z = (1 - easeOutCubic(cp)) * 0.8;

    // Gold outline draws itself
    let drawn = easeOutCubic(span(t, 1.0, 1.6)) * frameLength;
    for (const bar of bars) {
      const k = clamp01(drawn / bar.length);
      bar.mesh.visible = k > 0.001;
      bar.mesh.scale.x = Math.max(0.0001, k);
      drawn -= bar.length;
    }

    // Octagon lights up
    const op = span(t, 1.35, 1.75);
    const os = op <= 0 ? 0.0001 : easeOutBack(op);
    octagon.scale.set(os, 1, os);
    white.emissiveIntensity = 0.45 + Math.sin(clamp01(op) * Math.PI) * 1.3;

    // Staff grows, snake draws in, head appears last
    const sp = easeOutCubic(span(t, 1.55, 1.85));
    staff.visible = sp > 0.001;
    staff.scale.set(1, Math.max(0.0001, sp), 1);
    staff.position.y = (1 - sp) * 0.25;
    const sn = span(t, 1.65, 2.1);
    const visibleCount = Math.floor((1 - easeOutCubic(sn)) * snakeCount);
    snake.visible = sn > 0;
    // The path starts at the head; reveal from tail to head.
    snakeGeo.setDrawRange(visibleCount - (visibleCount % 3), snakeCount);
    const hp = span(t, 2.0, INTRO_SECONDS);
    head.visible = hp > 0;
    head.scale.set(1.5 * hp, 0.95 * hp, 0.9 * hp);
  }

  /* ---------- Render loop ---------- */
  let introTime = intro ? 0 : INTRO_SECONDS;
  let playing = false;
  let resolveIntro: (() => void) | null = null;
  let active = true;
  let frameId = 0;
  let last = performance.now();
  let clock = 0;
  const pointer = new THREE.Vector2();
  const eased = new THREE.Vector2();

  pose(introTime);

  function resize() {
    const w = canvas.clientWidth || 1;
    const h = canvas.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const fit = (1.1 * padding) / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    camera.position.set(0, 0, camera.aspect < 1 ? fit / camera.aspect : fit);
    camera.updateProjectionMatrix();
  }

  function tick(now: number) {
    frameId = requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!active) return;
    clock += dt;

    if (playing) {
      introTime = Math.min(INTRO_SECONDS, introTime + dt);
      pose(introTime);
      if (introTime >= INTRO_SECONDS) {
        playing = false;
        resolveIntro?.();
        resolveIntro = null;
      }
    }

    const settle = easeOutCubic(span(introTime, 0, INTRO_SECONDS));
    eased.lerp(pointer, 0.06);
    root.rotation.y = Math.sin(clock * 0.55) * 0.2 * settle + eased.x * 0.38 + (1 - settle) * 0.5;
    root.rotation.x = Math.sin(clock * 0.4) * 0.07 * settle - eased.y * 0.26 - (1 - settle) * 0.25;
    root.position.y = Math.sin(clock * 0.9) * 0.025 * settle;
    if (!playing && introTime >= INTRO_SECONDS) {
      for (let i = 0; i < petals.length; i++) {
        const b = 1 + Math.sin(clock * 1.2 + i * 0.8) * 0.012;
        petals[i].scale.set(b, b, 1);
      }
    }
    sweep.position.set(Math.cos(clock * 0.7) * 2.4, Math.sin(clock * 0.7) * 1.8, 2.3);

    renderer.render(scene, camera);
  }

  resize();
  frameId = requestAnimationFrame(tick);

  return {
    playIntro() {
      if (introTime >= INTRO_SECONDS) return Promise.resolve();
      playing = true;
      return new Promise<void>((resolve) => {
        resolveIntro = resolve;
      });
    },
    setPointer(x, y) {
      if (interactive) pointer.set(x, y);
    },
    setActive(value) {
      active = value;
      last = performance.now();
    },
    resize,
    dispose() {
      cancelAnimationFrame(frameId);
      resolveIntro?.();
      for (const d of disposables) d.dispose();
      renderer.dispose();
    },
  };
}

/** True when the device can comfortably run the 3D logo. */
export function canRun3D() {
  if (typeof window === "undefined") return false;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  if (nav.connection?.saveData) return false;
  if (nav.deviceMemory !== undefined && nav.deviceMemory <= 2) return false;
  if (navigator.hardwareConcurrency !== undefined && navigator.hardwareConcurrency <= 2) return false;
  try {
    const test = document.createElement("canvas");
    return !!(test.getContext("webgl2") || test.getContext("webgl"));
  } catch {
    return false;
  }
}
