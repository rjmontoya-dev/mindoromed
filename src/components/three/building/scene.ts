// Renders the hospital model in two modes:
// - "hero": a still three-quarter view for the home banner that eases a little with the pointer
//   (no controls, no motion of its own). It draws only on demand: pointer parallax, resize, theme.
//   With prefers-reduced-motion there is no parallax, so it is one still frame.
// - "tour": drag/zoom controls, guided camera stops, floors that lift away to show each level's plan,
//   and HTML labels anchored in 3D.
// Both follow the public site's light/dark theme: a bright day sky, or a dusk sky with lit windows.

import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { CSS2DObject, CSS2DRenderer } from "three/examples/jsm/renderers/CSS2DRenderer.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { ANCHORS, FLOORS, buildHospital, floorBaseY, skyTexture, zoneCenter, type HospitalModel } from "./model";

type Vec3 = [number, number, number];

/**
 * A camera stop. `position` sets the view direction from `target`; `portrait` is the direction for
 * tall, narrow screens. The distance is fitted so `fit` (or the revealed floor's plan) stays clear
 * of the tour's panels.
 */
export type CameraStop = { position: Vec3; target: Vec3; portrait?: Vec3; fit?: Vec3[]; reveal: number | null; hotspots?: boolean };

/** Canvas area (px, from its top-left) not covered by the tour's own panels. */
export type SafeArea = { left: number; top: number; right: number; bottom: number };

// Outline of a floor plan (x, z): the long body plus the curved front.
const PLAN_CORNERS: [number, number][] = [
  [-11, -70],
  [11, -70],
  [-11, 2],
  [11, 6],
  [3.25, 7.6],
];

export type BuildingScene = {
  goTo: (stop: CameraStop, seconds?: number) => void;
  reveal: (floor: number | null) => void;
  setAutoRotate: (on: boolean) => void;
  setActive: (on: boolean) => void;
  resize: () => void;
  dispose: () => void;
};

export type HotspotDef = { key: keyof typeof ANCHORS; label: string; onClick?: () => void };

type Options = {
  mode: "hero" | "tour";
  canvas: HTMLCanvasElement;
  labelLayer?: HTMLElement; // tour only
  hotspots?: HotspotDef[];
  onUserInteract?: () => void;
  /** Tour: the free part of the canvas, measured when a stop is framed. */
  safeArea?: () => SafeArea | null;
  /** Called if the browser drops the WebGL context (show the flat drawing instead). */
  onContextLost?: () => void;
  /** Hero: share of the width the text column covers (the building is framed in the rest). */
  textShare?: number;
  /**
   * Hero: the text panel's right edge as a fraction of the canvas width, measured on resize, or
   * null when the panel does not sit over the canvas. Wins over textShare when given.
   */
  textEdge?: () => number | null;
};

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function canRunBuilding3D() {
  if (typeof window === "undefined") return false;
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  if (nav.connection?.saveData) return false;
  if (nav.deviceMemory !== undefined && nav.deviceMemory <= 2) return false;
  try {
    const c = document.createElement("canvas");
    const gl = c.getContext("webgl2") || c.getContext("webgl");
    // Release the probe's context at once (browsers cap live WebGL contexts at about 16).
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return !!gl;
  } catch {
    return false;
  }
}

/** The public site's theme: the header toggle wins, otherwise the system setting. */
export function isDarkSiteTheme() {
  const t = document.documentElement.getAttribute("data-site-theme");
  if (t === "dark") return true;
  if (t === "light") return false;
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

// Hero framing: the camera looks at this point; the distance is fitted so these points (building,
// tower, ramps) stay inside the free part of the banner across the whole parallax range.
const HERO_TARGET = new THREE.Vector3(0, 9, -20);
const HERO_A = 0.62; // azimuth: front-right three-quarter view
const HERO_PARALLAX = 0.05; // most the pointer turns the view (radians)
const HERO_E = 0.27; // elevation
const HERO_FIT = [-11, 11].flatMap((x) =>
  [
    [0, -70],
    [27.5, -70],
    [27.5, 8],
    [0, 33],
  ].map(([y, z]) => new THREE.Vector3(x, y, z)),
);

export function createBuildingScene(opts: Options): BuildingScene {
  const { canvas, mode } = opts;
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const lowPower = coarse || (navigator.hardwareConcurrency ?? 8) <= 4;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: lowPower ? "default" : "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lowPower ? 1.5 : 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  // Hero: the lights and the model never move, so the shadow pass is redrawn only after a theme
  // change or resize. The tour keeps it live (lifting floors changes what casts shadows).
  renderer.shadowMap.autoUpdate = mode !== "hero";

  const scene = new THREE.Scene();
  const skyDay = skyTexture("#5aa3e6", "#a9d0f3", "#e8f3fc");
  const skyDusk = skyTexture("#081633", "#18305f", "#3d5487");
  // Haze starts well behind the building in both modes (the tour can pull back further).
  const fog = mode === "hero" ? new THREE.Fog("#dcebf8", 320, 1150) : new THREE.Fog("#dcebf8", 480, 1500);
  scene.fog = fog;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const env = pmrem.fromScene(room, 0.04);
  room.dispose();
  scene.environment = env.texture;

  // Soft studio-like light: sky/ground fill, a warm key with soft, light shadows, a cool rim.
  const hemi = new THREE.HemisphereLight("#dcecff", "#a8b896", 0.8);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight("#fff1dc", 2.3);
  sun.position.set(62, 92, 30);
  sun.target.position.set(0, 0, -20);
  sun.castShadow = true;
  sun.shadow.mapSize.set(lowPower ? 1024 : 2048, lowPower ? 1024 : 2048);
  const sc = sun.shadow.camera;
  sc.left = -80;
  sc.right = 80;
  sc.top = 80;
  sc.bottom = -80;
  sc.near = 10;
  sc.far = 320;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.05;
  sun.shadow.radius = 4;
  scene.add(sun, sun.target);
  const fill = new THREE.DirectionalLight("#cfe4ff", 0.5);
  fill.position.set(-80, 40, -60);
  scene.add(fill);

  const model: HospitalModel = buildHospital({
    detail: lowPower ? "low" : "high",
    emblemUrl: "/brand/mmcc-logo.webp",
    onTextureLoad: () => requestRender(),
  });
  scene.add(model.root);

  const camera = new THREE.PerspectiveCamera(mode === "hero" ? 28 : 38, 1, mode === "hero" ? 2 : 0.5, 2200);
  const target = new THREE.Vector3().copy(mode === "hero" ? HERO_TARGET : ANCHORS.center);

  /* ---------------- Theme ---------------- */
  function applyTheme() {
    const dark = isDarkSiteTheme();
    scene.background = dark ? skyDusk : skyDay;
    fog.color.set(dark ? "#33497a" : "#dcebf8");
    hemi.color.set(dark ? "#5d79b6" : "#dcecff");
    hemi.groundColor.set(dark ? "#1c2721" : "#a8b896");
    hemi.intensity = dark ? 0.6 : 0.8;
    sun.color.set(dark ? "#aebfff" : "#fff1dc");
    sun.intensity = dark ? 0.6 : 2.3;
    sun.shadow.intensity = dark ? 0.45 : 0.7;
    fill.color.set(dark ? "#ffb27a" : "#cfe4ff");
    fill.intensity = dark ? 0.35 : 0.5;
    scene.environmentIntensity = dark ? 0.14 : 0.35;
    renderer.toneMappingExposure = dark ? 1.05 : 0.95;
    model.setNight(dark);
    renderer.shadowMap.needsUpdate = true;
    requestRender();
  }
  const darkQuery = window.matchMedia("(prefers-color-scheme: dark)");
  darkQuery.addEventListener("change", applyTheme);
  window.addEventListener("mmcc:theme", applyTheme);

  /* ---------------- Tour extras: controls, labels, floor reveal ---------------- */
  let controls: OrbitControls | null = null;
  let labels: CSS2DRenderer | null = null;
  const zoneLabels: CSS2DObject[][] = [];
  const hotspotObjs: CSS2DObject[] = [];

  if (mode === "tour") {
    controls = new OrbitControls(camera, canvas);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 16;
    controls.maxDistance = 450;
    controls.maxPolarAngle = Math.PI * 0.47;
    controls.target.copy(target);
    controls.autoRotateSpeed = 0.5;
    controls.addEventListener("start", () => {
      cancelFlight();
      opts.onUserInteract?.();
    });
    // The tour draws on demand: dragging, zooming and damping ask for frames through "change".
    controls.addEventListener("change", () => requestRender());

    if (opts.labelLayer) {
      labels = new CSS2DRenderer({ element: opts.labelLayer });
      FLOORS.forEach((f, i) => {
        const list: CSS2DObject[] = [];
        for (const z of f.zones) {
          const el = document.createElement("div");
          el.className = "tour-zone";
          const name = document.createElement("strong");
          name.textContent = z.name;
          const detail = document.createElement("span");
          detail.textContent = z.detail;
          el.append(name, detail);
          const obj = new CSS2DObject(el);
          obj.position.copy(zoneCenter(z));
          obj.visible = false;
          model.floors[i].group.add(obj);
          list.push(obj);
        }
        zoneLabels.push(list);
      });
      for (const h of opts.hotspots ?? []) {
        // Only hotspots that do something are buttons; the rest are plain labels.
        const el = document.createElement(h.onClick ? "button" : "div");
        el.className = h.onClick ? "tour-hotspot" : "tour-hotspot tour-hotspot--label";
        if (el instanceof HTMLButtonElement) el.type = "button";
        const dot = document.createElement("i");
        dot.setAttribute("aria-hidden", "true");
        const text = document.createElement("span");
        text.textContent = h.label;
        el.append(dot, text);
        if (h.onClick) el.addEventListener("click", h.onClick);
        const obj = new CSS2DObject(el);
        obj.position.copy(ANCHORS[h.key]);
        scene.add(obj);
        hotspotObjs.push(obj);
      }
    }
  }

  // Floor reveal state, animated every frame.
  let revealed: number | null = null;
  const lift = model.floors.map(() => 0);
  const fade = model.floors.map(() => 1);
  let roofLift = 0;
  let roofFade = 1;
  let towerFade = 1;

  const setOpacity = (mats: THREE.Material[], o: number) => {
    for (const m of mats) {
      m.opacity = o;
      m.depthWrite = o > 0.98;
      m.visible = o > 0.02;
    }
  };

  /** Steps the floor reveal; true while anything is still moving. */
  function animateReveal(dt: number) {
    const k = reduced ? 1 : Math.min(1, dt * 4);
    let moving = false;
    const step = (v: number, want: number, eps: number) => {
      const next = v + (want - v) * k;
      if (Math.abs(want - next) > eps) {
        moving = true;
        return next;
      }
      return want;
    };
    model.floors.forEach((f, i) => {
      const above = revealed !== null && i > revealed;
      const self = revealed === i;
      const wantLift = above ? 24 + (i - revealed!) * 3 : 0;
      const wantFade = self ? 0.05 : above ? 0.1 : 1;
      lift[i] = step(lift[i], wantLift, 0.01);
      fade[i] = step(fade[i], wantFade, 0.002);
      f.group.position.y = f.baseY + lift[i];
      setOpacity(f.mats, fade[i]);
      f.plan.visible = self;
      for (const l of zoneLabels[i] ?? []) l.visible = self && fade[i] < 0.3;
    });
    const wantRoof = revealed !== null ? 24 + (model.floors.length - revealed) * 3 : 0;
    roofLift = step(roofLift, wantRoof, 0.01);
    roofFade = step(roofFade, revealed !== null ? 0.1 : 1, 0.002);
    model.roof.position.y = floorBaseY(model.floors.length) + roofLift;
    setOpacity(model.roofMats, roofFade);
    towerFade = step(towerFade, revealed !== null ? 0.15 : 1, 0.002);
    setOpacity(model.towerMats, towerFade);
    for (const h of hotspotObjs) h.visible = revealed === null && hotspotsOn;
    return moving;
  }

  /* ---------------- Camera flights ---------------- */
  let flight: { from: THREE.Vector3; to: THREE.Vector3; tFrom: THREE.Vector3; tTo: THREE.Vector3; t: number; dur: number } | null = null;
  let hotspotsOn = true;
  function cancelFlight() {
    flight = null;
  }

  /** Points a stop must show: its own list, or the revealed floor's plan. */
  function fitPoints(stop: CameraStop): THREE.Vector3[] | null {
    if (stop.fit?.length) return stop.fit.map((p) => new THREE.Vector3(...p));
    if (stop.reveal === null) return null;
    const y = floorBaseY(stop.reveal) + 0.7;
    return PLAN_CORNERS.map(([x, z]) => new THREE.Vector3(x, y, z));
  }

  /** The part of the canvas not covered by the tour's panels, in NDC (falls back to the whole view). */
  function safeBox() {
    const w = canvas.clientWidth || 1;
    const h = canvas.clientHeight || 1;
    const a = opts.safeArea?.();
    const m = 0.05;
    if (a && a.right - a.left > w * 0.25 && a.bottom - a.top > h * 0.12) {
      return { x0: (a.left / w) * 2 - 1 + m, x1: (a.right / w) * 2 - 1 - m, y0: 1 - (a.bottom / h) * 2 + m, y1: 1 - (a.top / h) * 2 - m };
    }
    return { x0: -0.85, x1: 0.85, y0: -0.8, y1: 0.8 };
  }

  /**
   * Where the camera goes for a stop: along the stop's view direction (its portrait one on tall
   * screens), at the distance that fits the stop's points into the free part of the screen, and
   * slid sideways so they sit in the middle of it.
   */
  function frameStop(stop: CameraStop) {
    const portrait = camera.aspect < 0.9;
    const base = new THREE.Vector3(...(portrait && stop.portrait ? stop.portrait : stop.position));
    const tgt = new THREE.Vector3(...stop.target);
    const pts = fitPoints(stop);
    if (!pts) return { pos: base, tgt };
    const dir = base.clone().sub(tgt).normalize();
    const box = safeBox();
    const savedPos = camera.position.clone();
    const savedQuat = camera.quaternion.clone();
    const p = new THREE.Vector3();
    const measure = (d: number) => {
      camera.position.copy(tgt).addScaledVector(dir, d);
      camera.lookAt(tgt);
      camera.updateMatrixWorld();
      const b = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity };
      for (const q of pts) {
        p.copy(q).project(camera);
        b.x0 = Math.min(b.x0, p.x);
        b.x1 = Math.max(b.x1, p.x);
        b.y0 = Math.min(b.y0, p.y);
        b.y1 = Math.max(b.y1, p.y);
      }
      return b;
    };
    const fits = (d: number) => {
      const b = measure(d);
      return b.x1 - b.x0 <= box.x1 - box.x0 && b.y1 - b.y0 <= box.y1 - box.y0;
    };
    let lo = controls?.minDistance ?? 10;
    let hi = controls?.maxDistance ?? 400;
    if (fits(lo)) hi = lo;
    for (let it = 0; it < 20 && hi - lo > 0.2; it++) {
      const mid = (lo + hi) / 2;
      if (fits(mid)) hi = mid;
      else lo = mid;
    }
    const d = hi;
    const right = new THREE.Vector3();
    const upV = new THREE.Vector3();
    const halfH = d * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
    for (let it = 0; it < 3; it++) {
      const b = measure(d);
      const dx = (box.x0 + box.x1) / 2 - (b.x0 + b.x1) / 2;
      const dy = (box.y0 + box.y1) / 2 - (b.y0 + b.y1) / 2;
      right.setFromMatrixColumn(camera.matrixWorld, 0);
      upV.setFromMatrixColumn(camera.matrixWorld, 1);
      tgt.addScaledVector(right, -dx * halfH * camera.aspect).addScaledVector(upV, -dy * halfH);
    }
    camera.position.copy(savedPos);
    camera.quaternion.copy(savedQuat);
    camera.updateMatrixWorld();
    return { pos: tgt.clone().addScaledVector(dir, d), tgt };
  }

  function goTo(stop: CameraStop, seconds = 1.6) {
    revealed = stop.reveal;
    hotspotsOn = stop.hotspots ?? true;
    const framed = frameStop(stop);
    const to = framed.pos;
    const tTo = framed.tgt;
    if (reduced || seconds <= 0) {
      camera.position.copy(to);
      target.copy(tTo);
      controls?.target.copy(tTo);
      flight = null;
    } else {
      flight = { from: camera.position.clone(), to, tFrom: (controls?.target ?? target).clone(), tTo, t: 0, dur: seconds };
    }
    requestRender();
  }

  /* ---------------- Hero parallax (moves only in response to the pointer) ---------------- */
  let heroDist = 200;
  const pointer = new THREE.Vector2();
  const eased = new THREE.Vector2();
  const clamp1 = (v: number) => Math.max(-1, Math.min(1, v));
  const onPointer = (e: PointerEvent) => {
    pointer.set(clamp1((e.clientX / window.innerWidth) * 2 - 1), clamp1((e.clientY / window.innerHeight) * 2 - 1));
    requestRender();
  };
  const parallax = mode === "hero" && !reduced;
  if (parallax) window.addEventListener("pointermove", onPointer, { passive: true });

  function placeHero(a: number, e: number, dist: number) {
    camera.position.set(HERO_TARGET.x + Math.sin(a) * Math.cos(e) * dist, HERO_TARGET.y + Math.sin(e) * dist, HERO_TARGET.z + Math.cos(a) * Math.cos(e) * dist);
    camera.lookAt(HERO_TARGET);
  }

  /** Eases toward the pointer; true while the view is still settling. */
  function heroCamera() {
    eased.lerp(pointer, 0.08);
    const settling = eased.distanceToSquared(pointer) > 1e-6;
    if (!settling) eased.copy(pointer);
    // Front-right three-quarter view: the curved front, the tower and the long side with parking.
    placeHero(HERO_A + eased.x * HERO_PARALLAX, HERO_E - eased.y * 0.025, heroDist);
    return settling;
  }

  /** Fit the orbit distance to a box (fractions of the width/height) and centre the building in it. */
  function fitHero(w: number, h: number, fillW: number, fillH: number, cx: number, cy: number) {
    camera.clearViewOffset();
    camera.updateProjectionMatrix();
    const p = new THREE.Vector3();
    const bounds = (dist: number) => {
      const b = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity };
      for (const a of [HERO_A - HERO_PARALLAX, HERO_A, HERO_A + HERO_PARALLAX]) {
        placeHero(a, HERO_E, dist);
        camera.updateMatrixWorld();
        for (const q of HERO_FIT) {
          p.copy(q).project(camera);
          b.x0 = Math.min(b.x0, p.x);
          b.x1 = Math.max(b.x1, p.x);
          b.y0 = Math.min(b.y0, p.y);
          b.y1 = Math.max(b.y1, p.y);
        }
      }
      return b;
    };
    let lo = 30;
    let hi = 900;
    for (let it = 0; it < 22; it++) {
      const mid = (lo + hi) / 2;
      const b = bounds(mid);
      if (b.x1 - b.x0 <= 2 * fillW && b.y1 - b.y0 <= 2 * fillH) hi = mid;
      else lo = mid;
    }
    heroDist = hi;
    // Centre at the base angle; the parallax moves evenly around it (the fit keeps a margin for it).
    placeHero(HERO_A, HERO_E, heroDist);
    camera.updateMatrixWorld();
    const b = bounds(heroDist);
    const mx = (b.x0 + b.x1) / 2;
    const my = (b.y0 + b.y1) / 2;
    camera.setViewOffset(w, h, ((mx + 1) / 2 - cx) * w, ((1 - my) / 2 - cy) * h, w, h);
  }

  /* ---------------- Size ---------------- */
  function resize() {
    const w = canvas.clientWidth || 1;
    const h = canvas.clientHeight || 1;
    renderer.setSize(w, h, false);
    labels?.setSize(w, h);
    camera.aspect = w / h;
    if (mode === "hero") {
      const narrow = w < 700;
      camera.fov = narrow ? 40 : 28;
      // On large screens the text panel covers the left part: frame the building in the space it
      // actually leaves (measured), or by the textShare estimate when it can't be measured.
      const wide = w >= 1024;
      const share = opts.textShare ?? 0;
      const edge = wide ? (opts.textEdge?.() ?? null) : null;
      let split = false;
      let avail = 1;
      let cx = 0.5;
      if (edge !== null && edge > 0.2 && edge < 0.8) {
        const margin = 0.02;
        split = true;
        avail = Math.max(0.26, 1 - edge - margin * 2);
        cx = Math.min(1 - avail / 2, edge + margin + avail / 2);
      } else if (wide && share > 0) {
        split = true;
        avail = Math.min(1, Math.max(0.36, 1 - share * 0.72));
        cx = 1 - avail / 2;
      }
      camera.updateProjectionMatrix();
      // Banner on phones/tablets: the text card overlaps the bottom edge, so sit a little higher.
      if (split) fitHero(w, h, avail * 0.92, 0.72, cx, 0.48);
      else fitHero(w, h, 0.9, 0.74, 0.5, 0.45);
      renderer.shadowMap.needsUpdate = true;
    }
    // (Tour: each stop is framed into the free area by frameStop.)
    camera.updateProjectionMatrix();
    requestRender();
  }

  /* ---------------- Loop ---------------- */
  // Both modes draw on demand: a frame is asked for by pointer parallax, controls, a camera flight,
  // a floor reveal, resize, theme or texture load, and the loop stops once the view has settled.
  let active = true;
  let raf = 0;
  let last = performance.now();
  const canRun = () => active && !document.hidden;

  function frame(now: number) {
    raf = 0;
    if (!canRun()) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    let more = false;

    if (mode === "hero") {
      more = heroCamera();
    } else {
      if (flight) {
        flight.t = Math.min(1, flight.t + dt / flight.dur);
        const p = ease(flight.t);
        camera.position.lerpVectors(flight.from, flight.to, p);
        controls!.target.lerpVectors(flight.tFrom, flight.tTo, p);
        if (flight.t >= 1) flight = null;
      }
      const moved = controls!.update(dt);
      const revealing = animateReveal(dt);
      more = !!flight || moved || revealing || controls!.autoRotate;
    }
    renderer.render(scene, camera);
    labels?.render(scene, camera);
    if (more && !raf) raf = requestAnimationFrame(frame);
  }

  function requestRender() {
    if (raf || !canRun()) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }
  function stop() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  }

  const onVisibility = () => (document.hidden ? stop() : requestRender());
  document.addEventListener("visibilitychange", onVisibility);
  const onLost = (e: Event) => {
    e.preventDefault();
    stop();
    active = false;
    opts.onContextLost?.();
  };
  canvas.addEventListener("webglcontextlost", onLost);

  if (mode === "tour") {
    camera.position.set(-40, 26, 74);
    controls!.target.copy(target);
  }
  resize();
  if (mode === "hero") heroCamera();
  applyTheme();

  return {
    goTo,
    reveal(floor) {
      revealed = floor;
      requestRender();
    },
    setAutoRotate(on) {
      if (controls) controls.autoRotate = on && !reduced;
      requestRender();
    },
    setActive(on) {
      active = on;
      if (on) requestRender();
      else stop();
    },
    resize,
    dispose() {
      stop();
      active = false;
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("mmcc:theme", applyTheme);
      darkQuery.removeEventListener("change", applyTheme);
      document.removeEventListener("visibilitychange", onVisibility);
      canvas.removeEventListener("webglcontextlost", onLost);
      controls?.dispose();
      for (const h of hotspotObjs) h.element.remove();
      for (const list of zoneLabels) for (const l of list) l.element.remove();
      model.dispose();
      skyDay.dispose();
      skyDusk.dispose();
      env.dispose();
      pmrem.dispose();
      renderer.dispose();
      sun.dispose(); // frees the shadow map's render target
      // Hand the WebGL context back now rather than at GC (each tour open makes a new one).
      renderer.forceContextLoss();
    },
  };
}
