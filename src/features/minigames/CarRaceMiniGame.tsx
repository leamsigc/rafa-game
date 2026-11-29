import React, { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import {
  X,
  Flag,
  Trophy,
  Timer,
  Gauge,
  Zap,
  Sparkles,
  Play,
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import confetti from "canvas-confetti";
import { sound } from "../../utils/audio";
import { RacingLogo } from "../airport/RacingLogo";
import { useT } from "../i18n/I18nContext";

export interface RaceTrackTheme {
  id: string;
  name: string;
  hex: string;
  color: number;
  laps: number;
  voidColor?: number;
  theme?: "tropical" | "futuristic" | "city" | "neon";
}

type TrackTheme = NonNullable<RaceTrackTheme["theme"]>;

/**
 * Everything that makes a track look like itself — sky, ground, lighting,
 * road surface, edge paint, barrier style and arch style. Neon is the ONLY
 * theme with emissive borders; the other circuits use real-world materials
 * (painted white lines, kerbs, concrete and brushed metal).
 */
interface ThemeLook {
  sky: [string, string, string];
  glow: string[];
  floor: [string, string, string];
  hemiSky: number;
  hemiGround: number;
  hemiPower: number;
  sun: number;
  sunPower: number;
  road: number;
  roadRough: number;
  roadMetal: number;
  edge: number;
  center: number;
  wall: "neon" | "curb" | "concrete" | "metal";
  wallA: number;
  wallB: number;
  arch: "neon" | "wood" | "glass" | "metal";
  stars: boolean;
  clouds: boolean;
}

const THEME_LOOK: Record<TrackTheme, ThemeLook> = {
  tropical: {
    sky: ["#2f8fe6", "#6fbdf7", "#cbeaff"],
    glow: ["rgba(255,255,255,0.55)", "rgba(255,236,180,0.35)", "rgba(125,211,252,0.3)"],
    floor: ["#f0dfae", "#d9c384", "#6fc2cf"],
    hemiSky: 0xbfe9ff,
    hemiGround: 0xd9b978,
    hemiPower: 0.9,
    sun: 0xfff3cf,
    sunPower: 1.5,
    road: 0x4b4f54,
    roadRough: 0.95,
    roadMetal: 0.03,
    edge: 0xf8fafc,
    center: 0xfacc15,
    wall: "curb",
    wallA: 0xffffff,
    wallB: 0xe11d48,
    arch: "wood",
    stars: false,
    clouds: true,
  },
  futuristic: {
    sky: ["#2e8ce2", "#74bff5", "#cfeaff"],
    glow: ["rgba(255,255,255,0.5)", "rgba(191,219,254,0.3)", "rgba(125,211,252,0.3)"],
    floor: ["#274551", "#152c37", "#081820"],
    hemiSky: 0xa5f3fc,
    hemiGround: 0x12333d,
    hemiPower: 0.8,
    sun: 0xd8fbff,
    sunPower: 1.25,
    road: 0x272e38,
    roadRough: 0.62,
    roadMetal: 0.38,
    edge: 0xe2e8f0,
    center: 0x67e8f9,
    wall: "metal",
    wallA: 0x64748b,
    wallB: 0xcbd5e1,
    arch: "glass",
    stars: false,
    clouds: true,
  },
  city: {
    sky: ["#3a90dd", "#86c6f2", "#d8edff"],
    glow: ["rgba(255,255,255,0.5)", "rgba(191,219,254,0.3)", "rgba(254,240,138,0.25)"],
    floor: ["#9aa3ad", "#7c8794", "#525d6b"],
    hemiSky: 0xdbeafe,
    hemiGround: 0x8895a3,
    hemiPower: 0.85,
    sun: 0xfff7e6,
    sunPower: 1.4,
    road: 0x41464d,
    roadRough: 0.92,
    roadMetal: 0.05,
    edge: 0xf8fafc,
    center: 0xfde047,
    wall: "concrete",
    wallA: 0xb8c2cf,
    wallB: 0x94a3b8,
    arch: "metal",
    stars: false,
    clouds: true,
  },
  neon: {
    sky: ["#2e86e0", "#74bff5", "#cfeaff"],
    glow: ["rgba(255,255,255,0.5)", "rgba(191,219,254,0.3)", "rgba(244,114,182,0.25)"],
    floor: ["#140a2a", "#0a0518", "#030109"],
    hemiSky: 0x6d7cff,
    hemiGround: 0x0a0418,
    hemiPower: 0.7,
    sun: 0xfff0d0,
    sunPower: 1.2,
    road: 0x0b0b16,
    roadRough: 0.92,
    roadMetal: 0.2,
    edge: 0x22d3ee,
    center: 0xf472b6,
    wall: "neon",
    wallA: 0x0e2436,
    wallB: 0xf472b6,
    arch: "neon",
    stars: false,
    clouds: true,
  },
};

/** Alternating painted bands used for proper racing kerbs. */
function kerbTexture(a: string, b: string): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 32;
  c.height = 16;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = a;
  ctx.fillRect(0, 0, 16, 16);
  ctx.fillStyle = b;
  ctx.fillRect(16, 0, 16, 16);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(70, 1);
  return tex;
}

/** Repeating window grid for the downtown buildings. */
function windowTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#3d4856";
  ctx.fillRect(0, 0, 128, 256);
  for (let y = 10; y < 250; y += 22) {
    for (let x = 8; x < 124; x += 18) {
      const lit = Math.random() > 0.55;
      ctx.fillStyle = lit ? (Math.random() > 0.4 ? "#ffe9a8" : "#cfe8ff") : "#1d2733";
      ctx.fillRect(x, y, 10, 13);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/** Side-view racer used on the intro card next to the circuit map. */
const CarPreview: React.FC<{ color: string }> = ({ color }) => (
  <svg viewBox="0 0 160 70" className="w-36 h-16 drop-shadow-[0_6px_10px_rgba(0,0,0,0.5)]">
    <path d="M18 44 L30 30 L62 26 L82 12 L116 14 L136 30 L148 34 L148 48 L18 48 Z" fill={color} stroke="#0b1220" strokeWidth="3" />
    <path d="M70 27 L86 16 L112 18 L124 29 Z" fill="#bae6fd" stroke="#0b1220" strokeWidth="2.5" />
    <rect x="16" y="40" width="134" height="7" rx="3" fill="#0b1220" />
    <circle cx="46" cy="49" r="12" fill="#111827" stroke="#374151" strokeWidth="3" />
    <circle cx="120" cy="49" r="12" fill="#111827" stroke="#374151" strokeWidth="3" />
    <circle cx="46" cy="49" r="4" fill="#e5e7eb" />
    <circle cx="120" cy="49" r="4" fill="#e5e7eb" />
    <path d="M134 30 L148 33 L148 39 L134 37 Z" fill="#fde047" />
  </svg>
);

interface CarRaceMiniGameProps {
  dogName: string;
  dogEnergy: number;
  onClose: () => void;
  /** score, coinsEarned, energyUsed */
  onGameComplete: (score: number, coinsEarned: number, energyUsed: number) => void;
  /** Optional island track — changes the title, length and neon palette. */
  track?: RaceTrackTheme;
}

type Phase = "ready" | "loading" | "preview" | "countdown" | "racing" | "finished";
type PowerUp = "boost" | "shield";

interface RaceResult {
  place: 1 | 2;
  time: number;
  score: number;
  coins: number;
}

/** A panning "flyover" of a small piece of the track, Mario-Kart style. */
const TrackPreview: React.FC<{ points: [number, number][]; color: string }> = ({ points, color }) => {
  const [i, setI] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setI((v) => v + 1), 70);
    return () => window.clearInterval(id);
  }, []);
  const path = useMemo(
    () => `${points.map((p, k) => `${k === 0 ? "M" : "L"} ${p[0]} ${p[1]}`).join(" ")} Z`,
    [points]
  );
  const p = points[i % points.length];
  return (
    <svg viewBox={`${p[0] - 38} ${p[1] - 38} 76 76`} className="w-full h-full">
      <g>
        <path d={path} fill="none" stroke="#0b1220" strokeWidth={13} strokeLinejoin="round" />
        <path d={path} fill="none" stroke={color} strokeWidth={7} strokeLinejoin="round" />
        <path d={path} fill="none" stroke="#ffffff" strokeWidth={1.4} strokeDasharray="3 6" opacity={0.8} />
        <circle cx={p[0]} cy={p[1]} r={3.4} fill="#ffffff" />
        <circle cx={p[0]} cy={p[1]} r={7} fill="none" stroke="#ffffff" strokeWidth={1} opacity={0.6} />
      </g>
    </svg>
  );
};

/**
 * Every island track is generated from a smooth radial function so it is a
 * simple (non-self-intersecting) closed loop — single-valued in angle, so the
 * road ribbons can never fold over themselves. Each track has its own curve
 * recipe, giving genuinely different corners.
 */
const TRACK_SHAPES: Record<string, { r: number; wobble: (th: number) => number; sx: number; sz: number }> = {
  tropical: {
    // Long, sweeping coastal bends.
    r: 58,
    wobble: (th) => 1 + 0.09 * Math.sin(2 * th + 0.7) + 0.045 * Math.sin(3 * th + 1.9),
    sx: 1.03,
    sz: 1.14,
  },
  futuristic: {
    // Fast straights joined by tight technical chicanes.
    r: 54,
    wobble: (th) => 1 + 0.07 * Math.sin(6 * th + 0.35) + 0.035 * Math.cos(3 * th),
    sx: 1.22,
    sz: 0.96,
  },
  city: {
    // Squared-off downtown block corners.
    r: 56,
    wobble: (th) => 1 + 0.09 * Math.sin(4 * th + Math.PI / 4),
    sx: 1.18,
    sz: 0.98,
  },
  neon: {
    r: 52,
    wobble: (th) => 1 + 0.07 * Math.sin(6 * th + 0.5) + 0.05 * Math.cos(3 * th),
    sx: 1.1,
    sz: 1.1,
  },
};

function makeLoopPoints(id?: string): [number, number][] {
  const shape = TRACK_SHAPES[id ?? "neon"] ?? TRACK_SHAPES.neon;
  const N = 20;
  const out: [number, number][] = [];
  for (let k = 0; k < N; k++) {
    const th = (k / N) * Math.PI * 2;
    const r = shape.r * shape.wobble(th);
    out.push([Math.cos(th) * r * shape.sx, Math.sin(th) * r * shape.sz]);
  }
  return out;
}

const DEFAULT_LAPS = 3;
const SAMPLES = 460;
const HALF_ROAD = 7.0;
const CAR_HALF = 1.05;
const PLAYER_MAX = 44; // units / second
const AI_BASE = 36.5;
/** Sample-index ranges where a glowing boost pad launches the car. */
const BOOST_RANGES: [number, number][] = [
  [Math.round(SAMPLES * 0.13), Math.round(SAMPLES * 0.17)],
  [Math.round(SAMPLES * 0.62), Math.round(SAMPLES * 0.66)],
];
/** Rock tunnels — the Mario-Kart style cave sections. */
const CAVE_RANGES: [number, number][] = [
  [Math.round(SAMPLES * 0.33), Math.round(SAMPLES * 0.41)],
  [Math.round(SAMPLES * 0.76), Math.round(SAMPLES * 0.83)],
];
/** Question-box sample positions. */
const ITEM_SAMPLES = [
  Math.round(SAMPLES * 0.24),
  Math.round(SAMPLES * 0.51),
  Math.round(SAMPLES * 0.7),
  Math.round(SAMPLES * 0.91),
];
/** Smooth, periodic hills so the circuit climbs and dives like a kart track. */
/**
 * Logical hitbox for a cave section. Padded on both ends and across the road
 * so the camera drops the instant the car touches any part of the tunnel.
 */
function inTunnelHitbox(idx: number, lateral: number): boolean {
  return CAVE_RANGES.some(([a, b]) => idx >= a - 3 && idx <= b + 3 && Math.abs(lateral) < HALF_ROAD + 4);
}

function elevationAt(i: number): number {
  const u = i / SAMPLES;
  // Kept strictly above the ground plane — a dip must never sink the road
  // into the floor (that was the "road disappears into the grass" bug).
  return 6.0 + Math.sin(u * Math.PI * 4) * 3.1 + Math.sin(u * Math.PI * 2 + 0.7) * 2.3;
}

export const CarRaceMiniGame: React.FC<CarRaceMiniGameProps> = ({
  dogName,
  dogEnergy,
  onClose,
  onGameComplete,
  track,
}) => {
  const t = useT();
  const totalLaps = track?.laps ?? DEFAULT_LAPS;
  const neon = track?.color ?? 0x22d3ee;
  const trackTheme: TrackTheme = track?.theme ?? "neon";
  const look = THEME_LOOK[trackTheme] ?? THEME_LOOK.neon;
  const isNeon = trackTheme === "neon";
  const loopPoints = makeLoopPoints(track?.id ?? trackTheme);
  const rootRef = useRef<HTMLDivElement>(null);
  const mountRef = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<Phase>("ready");
  const [power, setPower] = useState<PowerUp | null>(null);
  const [countdown, setCountdown] = useState(3);
  const [lap, setLap] = useState(1);
  const [place, setPlace] = useState<1 | 2>(1);
  const [speedKmh, setSpeedKmh] = useState(0);
  const [raceTime, setRaceTime] = useState(0);
  const [boosting, setBoosting] = useState(false);
  const [result, setResult] = useState<RaceResult | null>(null);

  // Live input flags (keyboard + on-screen touch pad)
  const keysRef = useRef({ w: false, a: false, s: false, d: false });
  const phaseRef = useRef<Phase>("ready");
  const finishedRef = useRef(false);
  const powerRef = useRef<PowerUp | null>(null);
  const usePowerRef = useRef<() => void>(() => {});
  const completeRef = useRef(onGameComplete);
  completeRef.current = onGameComplete;
  phaseRef.current = phase;

  /** "Ta-da", then go full screen and roll the intro sequence. */
  const startRace = () => {
    sound.playRewardFanfare();
    try {
      if (rootRef.current && !document.fullscreenElement) void rootRef.current.requestFullscreen?.();
    } catch {
      /* fullscreen can be blocked in an iframe — the UI still fills the viewport */
    }
    setPhase("loading");
  };

  const closeRace = () => {
    try {
      if (document.fullscreenElement) void document.exitFullscreen?.();
    } catch {
      /* ignore */
    }
    onClose();
  };

  // Intro beats: loading bar → map/car preview → starting grid countdown.
  useEffect(() => {
    if (phase === "loading") {
      const id = window.setTimeout(() => setPhase("preview"), 2400);
      return () => window.clearTimeout(id);
    }
    if (phase === "preview") {
      const id = window.setTimeout(() => setPhase("countdown"), 4200);
      return () => window.clearTimeout(id);
    }
  }, [phase]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    // ---------------- Scene setup ----------------
    const scene = new THREE.Scene();
    // Every circuit races under a clear blue sky — no night skies.
    const VOID = 0xbfe3ff;
    scene.background = new THREE.Color(VOID);
    scene.fog = new THREE.Fog(VOID, 120, 300);

    const camera = new THREE.PerspectiveCamera(62, mount.clientWidth / mount.clientHeight, 0.1, 700);
    camera.position.set(0, 10, -70);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    renderer.shadowMap.enabled = true;
    mount.appendChild(renderer.domElement);

    // Theme lighting: daylight bounce for the real-world circuits,
    // cool nebula glow for the neon one.
    scene.add(new THREE.HemisphereLight(look.hemiSky, look.hemiGround, look.hemiPower));
    const sun = new THREE.DirectionalLight(look.sun, look.sunPower);
    sun.position.set(60, 90, 30);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -100;
    sun.shadow.camera.right = 100;
    sun.shadow.camera.top = 100;
    sun.shadow.camera.bottom = -100;
    scene.add(sun);

    // ---- Star dome (canvas sky with nebula clouds) ----
    const domeCanvas = document.createElement("canvas");
    domeCanvas.width = 1024;
    domeCanvas.height = 512;
    const dc = domeCanvas.getContext("2d")!;
    const bg = dc.createLinearGradient(0, 0, 0, 512);
    bg.addColorStop(0, look.sky[0]);
    bg.addColorStop(0.55, look.sky[1]);
    bg.addColorStop(1, look.sky[2]);
    dc.fillStyle = bg;
    dc.fillRect(0, 0, 1024, 512);
    for (let n = 0; n < 9; n++) {
      const nx = Math.random() * 1024;
      const ny = Math.random() * 512;
      const r = 70 + Math.random() * 160;
      const ng = dc.createRadialGradient(nx, ny, 0, nx, ny, r);
      ng.addColorStop(
        0,
        look.glow[n % look.glow.length]
      );
      ng.addColorStop(1, "rgba(0,0,0,0)");
      dc.fillStyle = ng;
      dc.fillRect(nx - r, ny - r, r * 2, r * 2);
    }
    if (isNeon) {
      for (let i = 0; i < 520; i++) {
        dc.fillStyle = Math.random() > 0.2 ? "rgba(255,255,255,0.92)" : "#a5f3fc";
        const size = Math.random() > 0.88 ? 3 : 1.5;
        dc.fillRect(Math.random() * 1024, Math.random() * 512, size, size);
      }
    } else if (look.clouds) {
      // Soft daytime clouds, drawn low on the sky dome.
      for (let i = 0; i < 26; i++) {
        const cx = Math.random() * 1024;
        const cy = 40 + Math.random() * 230;
        const cw = 50 + Math.random() * 110;
        const ch = 12 + Math.random() * 22;
        const cg = dc.createRadialGradient(cx, cy, 0, cx, cy, cw);
        cg.addColorStop(0, "rgba(255,255,255,0.85)");
        cg.addColorStop(1, "rgba(255,255,255,0)");
        dc.save();
        dc.translate(cx, cy);
        dc.scale(1, ch / cw);
        dc.translate(-cx, -cy);
        dc.fillStyle = cg;
        dc.fillRect(cx - cw, cy - cw, cw * 2, cw * 2);
        dc.restore();
      }
    }
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(340, 40, 28),
      new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(domeCanvas), side: THREE.BackSide, fog: false })
    );
    scene.add(dome);

    // ---- A bright sun in every sky ----
    const sunDisc = new THREE.Mesh(
      new THREE.SphereGeometry(14, 24, 20),
      new THREE.MeshBasicMaterial({ color: 0xfff6cf, fog: false })
    );
    sunDisc.position.set(-120, 105, -205);
    scene.add(sunDisc);

    // ---- Nebula floor under the floating track ----
    const floorCanvas = document.createElement("canvas");
    floorCanvas.width = 512;
    floorCanvas.height = 512;
    const fc = floorCanvas.getContext("2d")!;
    const fg = fc.createRadialGradient(256, 256, 20, 256, 256, 256);
    fg.addColorStop(0, look.floor[0]);
    fg.addColorStop(0.6, look.floor[1]);
    fg.addColorStop(1, look.floor[2]);
    fc.fillStyle = fg;
    fc.fillRect(0, 0, 512, 512);
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(220, 64),
      new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(floorCanvas), roughness: 1 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -3.0;
    scene.add(floor);

    // ---- Theme scenery around the circuit ----
    const scenery = new THREE.Group();
    scene.add(scenery);

    /** A proper palm: leaning trunk, fanned fronds and a couple of coconuts. */
    const makePalm = (x: number, z: number, scale = 1) => {
      const g = new THREE.Group();
      const h = 10 * scale;
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32 * scale, 0.6 * scale, h, 8),
        new THREE.MeshStandardMaterial({ color: 0x9a6b3f, roughness: 1 })
      );
      trunk.position.y = h / 2;
      trunk.rotation.z = 0.1;
      trunk.castShadow = true;
      g.add(trunk);
      const frondMat = new THREE.MeshStandardMaterial({ color: 0x2f9e44, roughness: 0.9, side: THREE.DoubleSide });
      for (let k = 0; k < 7; k++) {
        const ang = (k / 7) * Math.PI * 2;
        const frond = new THREE.Mesh(new THREE.ConeGeometry(0.85 * scale, 6.4 * scale, 4), frondMat);
        frond.position.set(Math.cos(ang) * 2.5 * scale, h - 0.2, Math.sin(ang) * 2.5 * scale);
        frond.rotation.z = Math.cos(ang) * 1.35;
        frond.rotation.x = -Math.sin(ang) * 1.35;
        g.add(frond);
      }
      for (let k = 0; k < 3; k++) {
        const nut = new THREE.Mesh(
          new THREE.SphereGeometry(0.36 * scale, 8, 8),
          new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 1 })
        );
        nut.position.set(Math.cos(k * 2.1) * 0.5 * scale, h - 0.8, Math.sin(k * 2.1) * 0.5 * scale);
        g.add(nut);
      }
      g.position.set(x, -1.3, z);
      return g;
    };

    /** Striped beach parasol for the tropical shoreline. */
    const makeUmbrella = (x: number, z: number, color: number) => {
      const g = new THREE.Group();
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.12, 6, 8),
        new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.8 })
      );
      pole.position.y = 3;
      g.add(pole);
      const canopy = new THREE.Mesh(
        new THREE.ConeGeometry(3.2, 1.8, 8),
        new THREE.MeshStandardMaterial({ color, roughness: 0.85, side: THREE.DoubleSide })
      );
      canopy.position.y = 6.2;
      g.add(canopy);
      g.position.set(x, -1.3, z);
      return g;
    };

    const windows = isNeon ? null : windowTexture();

    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2;
      const r = 105 + (i % 3) * 14;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;

      if (trackTheme === "tropical") {
        scenery.add(makePalm(x, z, 0.9 + (i % 4) * 0.16));
        if (i % 3 === 0) {
          scenery.add(makeUmbrella(x + 7, z + 4, [0xef4444, 0xfacc15, 0x38bdf8][i % 3]));
        }
      } else if (trackTheme === "city" && windows) {
        const w = 12 + (i % 4) * 3;
        const d = 12 + ((i + 1) % 4) * 3;
        const h = 26 + ((i * 7) % 9) * 6;
        const tex = windows.clone();
        tex.needsUpdate = true;
        tex.repeat.set(w / 5, h / 5);
        const building = new THREE.Mesh(
          new THREE.BoxGeometry(w, h, d),
          new THREE.MeshStandardMaterial({ map: tex, color: 0xffffff, roughness: 0.85, metalness: 0.1 })
        );
        building.position.set(x, h / 2 - 1.4, z);
        building.castShadow = true;
        scenery.add(building);
        const roof = new THREE.Mesh(
          new THREE.BoxGeometry(w + 0.6, 0.6, d + 0.6),
          new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.9 })
        );
        roof.position.set(x, h - 1.1, z);
        scenery.add(roof);
      } else if (trackTheme === "futuristic") {
        const h = 30 + (i % 6) * 12;
        const tower = new THREE.Mesh(
          new THREE.CylinderGeometry(3.5, 6.5, h, 6),
          new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.7 })
        );
        tower.position.set(x, h / 2 - 1.4, z);
        tower.castShadow = true;
        scenery.add(tower);
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(5, 0.4, 8, 24),
          new THREE.MeshStandardMaterial({ color: 0x67e8f9, emissive: 0x0e7490, emissiveIntensity: 0.3, metalness: 0.6 })
        );
        ring.rotation.x = Math.PI / 2;
        ring.position.set(x, h - 4, z);
        scenery.add(ring);
        // A small hovering drone above every other tower.
        if (i % 2 === 0) {
          const drone = new THREE.Mesh(
            new THREE.OctahedronGeometry(1.6, 0),
            new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8, roughness: 0.3 })
          );
          drone.position.set(x, h + 8, z);
          scenery.add(drone);
        }
      } else if (isNeon) {
        const h = 26 + (i % 5) * 14;
        const tower = new THREE.Mesh(
          new THREE.BoxGeometry(8, h, 8),
          new THREE.MeshStandardMaterial({ color: 0x120a26, emissive: 0x3b0764, emissiveIntensity: 0.5 })
        );
        tower.position.set(x, h / 2 - 2, z);
        scenery.add(tower);
        const cap = new THREE.Mesh(
          new THREE.SphereGeometry(1, 10, 10),
          new THREE.MeshBasicMaterial({ color: [neon, 0xf472b6, 0xa78bfa, 0xfde047][i % 4] })
        );
        cap.position.set(x, h + 0.5, z);
        scenery.add(cap);
      }
    }

    // Ocean swell rings around the tropical island.
    if (trackTheme === "tropical") {
      for (let k = 0; k < 3; k++) {
        const wave = new THREE.Mesh(
          new THREE.TorusGeometry(170 + k * 16, 1.1, 6, 80),
          new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.28 - k * 0.06 })
        );
        wave.rotation.x = Math.PI / 2;
        wave.position.y = -1.25;
        scenery.add(wave);
      }
    }

    // ---------------- The track ----------------
    const curve = new THREE.CatmullRomCurve3(
      loopPoints.map(([x, z]) => new THREE.Vector3(x, 0, z)),
      true,
      "catmullrom",
      0.5
    );
    curve.arcLengthDivisions = 800;
    const pts = curve.getSpacedPoints(SAMPLES); // SAMPLES+1, last === first
    // Hills and dips: the track climbs and dives like a real kart circuit.
    pts.forEach((p, i) => (p.y = elevationAt(i)));
    const totalLen = curve.getLength();

    const centers: THREE.Vector3[] = [];
    const tangents: THREE.Vector3[] = [];
    const normals: THREE.Vector3[] = [];
    for (let i = 0; i < SAMPLES; i++) {
      const p = pts[i];
      const prev = pts[(i - 1 + SAMPLES) % SAMPLES];
      const next = pts[(i + 1) % SAMPLES];
      const tan = new THREE.Vector3(next.x - prev.x, 0, next.z - prev.z).normalize();
      const nor = new THREE.Vector3(tan.z, 0, -tan.x).normalize(); // left-hand normal
      centers.push(p.clone());
      tangents.push(tan);
      normals.push(nor);
    }

    // Build a closed ribbon offset ±width around the centreline
    const ribbon = (offset: number, width: number): THREE.BufferGeometry => {
      const pos: number[] = [];
      const idx: number[] = [];
      const uv: number[] = [];
      for (let i = 0; i < SAMPLES; i++) {
        const n = normals[i];
        const c = centers[i];
        const l = c.clone().addScaledVector(n, offset + width).setY(c.y);
        const r = c.clone().addScaledVector(n, offset - width).setY(c.y);
        pos.push(l.x, l.y, l.z, r.x, r.y, r.z);
        uv.push(i / SAMPLES, 0, i / SAMPLES, 1);
      }
      for (let i = 0; i < SAMPLES; i++) {
        const a = i * 2;
        const b = i * 2 + 1;
        const c = ((i + 1) % SAMPLES) * 2;
        const d = ((i + 1) % SAMPLES) * 2 + 1;
        // Wound so the face normals point UP — otherwise the road surface
        // is invisible from the chase camera and you only see the ground.
        idx.push(a, b, c, b, d, c);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      g.computeVertexNormals();
      return g;
    };

    // Road surface — real asphalt for every circuit, including neon.
    const road = new THREE.Mesh(
      ribbon(0, HALF_ROAD),
      new THREE.MeshStandardMaterial({
        color: look.road,
        roughness: look.roadRough,
        metalness: look.roadMetal,
      })
    );
    road.position.y = 0.02;
    road.receiveShadow = true;
    scene.add(road);

    // Painted kerbs / shoulders. Only the neon track gets glowing edge lines;
    // the other circuits get proper striped kerbs and white edge paint.
    if (isNeon) {
      for (const side of [1, -1]) {
        const edge = new THREE.Mesh(
          ribbon(side * HALF_ROAD, 0.5),
          new THREE.MeshBasicMaterial({ color: neon })
        );
        edge.position.y = 0.06;
        scene.add(edge);
      }
    } else {
      const kerbA = `#${look.wallA.toString(16).padStart(6, "0")}`;
      const kerbB = `#${look.wallB.toString(16).padStart(6, "0")}`;
      const kerbMat = new THREE.MeshStandardMaterial({
        map: kerbTexture(kerbA, kerbB),
        roughness: 0.9,
        side: THREE.DoubleSide,
      });
      for (const side of [1, -1]) {
        const kerb = new THREE.Mesh(ribbon(side * (HALF_ROAD + 0.15), 0.85), kerbMat);
        kerb.position.y = 0.05;
        kerb.receiveShadow = true;
        scene.add(kerb);
        const paint = new THREE.Mesh(
          ribbon(side * (HALF_ROAD - 0.45), 0.16),
          new THREE.MeshStandardMaterial({ color: look.edge, roughness: 0.85 })
        );
        paint.position.y = 0.07;
        scene.add(paint);
      }
    }

    // Dashed centre line (magenta for neon, road paint for the others)
    const linePos: number[] = [];
    const lineIdx: number[] = [];
    for (let i = 0; i < SAMPLES; i++) {
      const n = normals[i];
      const c = centers[i];
      const l = c.clone().addScaledVector(n, 0.24).setY(c.y + 0.05);
      const r = c.clone().addScaledVector(n, -0.24).setY(c.y + 0.05);
      linePos.push(l.x, l.y, l.z, r.x, r.y, r.z);
    }
    for (let i = 0; i < SAMPLES; i += 14) {
      for (let k = 0; k < 7 && i + k + 1 < SAMPLES; k++) {
        const a = (i + k) * 2;
        const b = (i + k) * 2 + 1;
        const c = (i + k + 1) * 2;
        const d = (i + k + 1) * 2 + 1;
        lineIdx.push(a, b, c, b, d, c);
      }
    }
    const lineGeom = new THREE.BufferGeometry();
    lineGeom.setAttribute("position", new THREE.Float32BufferAttribute(linePos, 3));
    lineGeom.setIndex(lineIdx);
    scene.add(new THREE.Mesh(lineGeom, new THREE.MeshBasicMaterial({ color: look.center })));

    // ---- Barriers: glowing only on neon; solid walls on the real circuits ----
    const WALL_H = look.wall === "concrete" ? 1.05 : look.wall === "metal" ? 1.25 : 1.4;
    const wallGeomAt = (side: number, height: number) => {
      const pos: number[] = [];
      const idx: number[] = [];
      const off = HALF_ROAD + 0.35;
      for (let i = 0; i < SAMPLES; i++) {
        const n = normals[i];
        const c = centers[i];
        const bx = c.x + n.x * side * off;
        const bz = c.z + n.z * side * off;
        pos.push(bx, c.y + 0.04, bz, bx, c.y + height, bz);
      }
      for (let i = 0; i < SAMPLES; i++) {
        const a = i * 2;
        const b = i * 2 + 1;
        const c = ((i + 1) % SAMPLES) * 2;
        const d = ((i + 1) % SAMPLES) * 2 + 1;
        idx.push(a, c, b, b, c, d);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      return g;
    };
    if (look.wall !== "curb") {
      for (const side of [1, -1]) {
        const wall = new THREE.Mesh(
          wallGeomAt(side, WALL_H),
          new THREE.MeshStandardMaterial({
            color: look.wall === "neon" ? look.wallA : side === 1 ? look.wallA : look.wallB,
            emissive: look.wall === "neon" ? (side === 1 ? neon : 0xf472b6) : 0x000000,
            emissiveIntensity: look.wall === "neon" ? 0.55 : 0,
            side: THREE.DoubleSide,
            roughness: look.wall === "metal" ? 0.42 : 0.8,
            metalness: look.wall === "metal" ? 0.7 : 0.1,
          })
        );
        scene.add(wall);
        const cap = new THREE.Mesh(
          ribbon(side * (HALF_ROAD + 0.35), 0.18),
          look.wall === "neon"
            ? new THREE.MeshBasicMaterial({ color: side === 1 ? neon : 0xf472b6 })
            : new THREE.MeshStandardMaterial({ color: look.wallB, roughness: 0.6, metalness: 0.3 })
        );
        cap.position.y = WALL_H;
        scene.add(cap);
      }
    }

    // ---- Marker gates spanning the road at intervals ----
    const makeArch = (i: number, height: number, color: number) => {
      const c = centers[i];
      const n = normals[i];
      const beamAngle = Math.atan2(-n.z, n.x);
      const g = new THREE.Group();
      const mat =
        look.arch === "neon"
          ? new THREE.MeshStandardMaterial({
              color,
              emissive: color,
              emissiveIntensity: 1.5,
              transparent: true,
              opacity: 0.92,
            })
          : look.arch === "wood"
          ? new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 1 })
          : look.arch === "glass"
          ? new THREE.MeshStandardMaterial({
              color: 0x475569,
              metalness: 0.7,
              roughness: 0.3,
              emissive: 0x0e7490,
              emissiveIntensity: 0.25,
            })
          : new THREE.MeshStandardMaterial({ color: 0xdbe3ec, metalness: 0.5, roughness: 0.5 });
      const postGeom =
        look.arch === "wood"
          ? new THREE.CylinderGeometry(0.34, 0.44, height, 8)
          : new THREE.BoxGeometry(0.42, height, 0.42);
      for (const side of [1, -1]) {
        const post = new THREE.Mesh(postGeom, mat);
        post.position.copy(c).addScaledVector(n, side * (HALF_ROAD + 0.7));
        post.position.y = c.y + height / 2;
        post.castShadow = true;
        g.add(post);
      }
      const beam = new THREE.Mesh(new THREE.BoxGeometry((HALF_ROAD + 0.7) * 2, 0.5, 0.5), mat);
      beam.position.set(c.x, c.y + height, c.z);
      beam.rotation.y = beamAngle;
      g.add(beam);
      if (look.arch === "wood" || look.arch === "metal") {
        const flag = new THREE.Mesh(
          new THREE.PlaneGeometry(3.8, 0.9),
          new THREE.MeshStandardMaterial({ color, roughness: 0.9, side: THREE.DoubleSide })
        );
        flag.position.set(c.x, c.y + height - 0.8, c.z);
        flag.rotation.y = beamAngle + Math.PI / 2;
        g.add(flag);
      }
      scene.add(g);
      return g;
    };
    const archColors = isNeon
      ? [neon, 0xf472b6, 0xa78bfa, 0xfde047]
      : [look.edge, look.center, look.wallB, look.edge];
    for (let k = 0; k < 7; k++) {
      const i = Math.round(((k + 0.5) / 7) * SAMPLES) % SAMPLES;
      makeArch(i, 7.2, archColors[k % archColors.length]);
    }

    // ---- Start / finish gantry with checkered banner + start lights ----
    const s0 = centers[0];
    const n0 = normals[0];
    const beamAngle0 = Math.atan2(-n0.z, n0.x);
    const startLights: THREE.MeshStandardMaterial[] = [];
    {
      const gantry = new THREE.Group();
      const postMat = new THREE.MeshStandardMaterial({ color: 0xe5e7eb, emissive: 0x475569, emissiveIntensity: 0.4 });
      const postGeom = new THREE.BoxGeometry(0.6, 9, 0.6);
      for (const side of [1, -1]) {
        const post = new THREE.Mesh(postGeom, postMat);
        post.position.copy(s0).addScaledVector(n0, side * (HALF_ROAD + 0.9));
        post.position.y = s0.y + 4.5;
        post.castShadow = true;
        gantry.add(post);
      }
      const beam = new THREE.Mesh(new THREE.BoxGeometry((HALF_ROAD + 0.9) * 2, 1.4, 0.7), postMat);
      beam.position.set(s0.x, s0.y + 9, s0.z);
      beam.rotation.y = beamAngle0;
      gantry.add(beam);

      // Checkered banner
      const bannerCanvas = document.createElement("canvas");
      bannerCanvas.width = 256;
      bannerCanvas.height = 64;
      const bc = bannerCanvas.getContext("2d")!;
      for (let x = 0; x < 16; x++) {
        for (let y = 0; y < 4; y++) {
          bc.fillStyle = (x + y) % 2 ? "#111827" : "#f8fafc";
          bc.fillRect(x * 16, y * 16, 16, 16);
        }
      }
      const banner = new THREE.Mesh(
        new THREE.PlaneGeometry((HALF_ROAD + 0.9) * 2, 1.3),
        new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(bannerCanvas), side: THREE.DoubleSide })
      );
      banner.position.set(s0.x, s0.y + 7.9, s0.z);
      banner.rotation.y = beamAngle0 + Math.PI / 2;
      gantry.add(banner);

      // "FINISH" sign
      const signCanvas = document.createElement("canvas");
      signCanvas.width = 256;
      signCanvas.height = 64;
      const sc = signCanvas.getContext("2d")!;
      sc.fillStyle = "rgba(9,4,24,0.9)";
      sc.beginPath();
      sc.roundRect(6, 6, 244, 52, 14);
      sc.fill();
      sc.strokeStyle = "#fde047";
      sc.lineWidth = 4;
      sc.stroke();
      sc.fillStyle = "#fde047";
      sc.font = "bold 34px sans-serif";
      sc.textAlign = "center";
      sc.fillText(t("FINISH"), 128, 44);
      const sign = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(signCanvas), transparent: true })
      );
      sign.scale.set(5.2, 1.3, 1);
      sign.position.set(s0.x, s0.y + 10.6, s0.z);
      gantry.add(sign);

      // Five start lights across the beam
      for (let k = 0; k < 5; k++) {
        const lm = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 1.6 });
        startLights.push(lm);
        const light = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 14), lm);
        const off = (k - 2) * 1.1;
        light.position.set(
          s0.x + n0.x * off,
          s0.y + 8.1,
          s0.z + n0.z * off
        );
        gantry.add(light);
      }
      scene.add(gantry);
    }

    // Checkered start line on the tarmac
    {
      const sfCanvas = document.createElement("canvas");
      sfCanvas.width = 256;
      sfCanvas.height = 64;
      const sfc = sfCanvas.getContext("2d")!;
      for (let x = 0; x < 16; x++) {
        for (let y = 0; y < 4; y++) {
          sfc.fillStyle = (x + y) % 2 ? "#111827" : "#f8fafc";
          sfc.fillRect(x * 16, y * 16, 16, 16);
        }
      }
      const startLine = new THREE.Mesh(
        new THREE.PlaneGeometry(HALF_ROAD * 2, 3.6),
        new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sfCanvas) })
      );
      startLine.rotation.x = -Math.PI / 2;
      startLine.rotation.z = -Math.atan2(tangents[0].x, tangents[0].z);
      startLine.position.set(s0.x, s0.y + 0.07, s0.z);
      scene.add(startLine);
    }

    // ---- Boost pads (glowing orange chevrons on two straights) ----
    const boostMats: THREE.MeshBasicMaterial[] = [];
    for (const [a, b] of BOOST_RANGES) {
      for (let i = a; i <= b; i += 4) {
        const c = centers[i];
        const tan = tangents[i];
        const pad = new THREE.Mesh(
          new THREE.PlaneGeometry(HALF_ROAD * 1.5, 1.1),
          new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.85 })
        );
        boostMats.push(pad.material as THREE.MeshBasicMaterial);
        pad.rotation.x = -Math.PI / 2;
        pad.rotation.z = -Math.atan2(tan.x, tan.z);
        pad.position.set(c.x, c.y + 0.08, c.z);
        scene.add(pad);
      }
    }

    // ---- Rock tunnels (the cave sections) ----
    const caveRock = new THREE.MeshStandardMaterial({ color: 0x746052, roughness: 1, side: THREE.DoubleSide });
    const caveMoss = new THREE.MeshStandardMaterial({ color: 0x506b3f, roughness: 1 });
    for (const [a, b] of CAVE_RANGES) {
      for (let i = a; i <= b; i += 3) {
        const c = centers[i];
        const n = normals[i];
        const seg = new THREE.Group();
        const wallH = 7.5;
        const half = HALF_ROAD + 1.6;
        for (const side of [1, -1]) {
          const wall = new THREE.Mesh(new THREE.BoxGeometry(1.6, wallH, 3.6), caveRock);
          wall.position.set(side * half, wallH / 2, 0);
          wall.castShadow = true;
          seg.add(wall);
        }
        const roof = new THREE.Mesh(new THREE.BoxGeometry(half * 2 + 1.6, 1.4, 3.6), caveRock);
        roof.position.set(0, wallH + 0.5, 0);
        roof.castShadow = true;
        seg.add(roof);
        const drip = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.7, 5), caveMoss);
        drip.rotation.x = Math.PI;
        drip.position.set((i % 2 ? 1 : -1) * 2.6, wallH - 0.5, 0);
        seg.add(drip);
        seg.position.set(c.x, c.y, c.z);
        seg.rotation.y = Math.atan2(-n.z, n.x);
        scene.add(seg);
      }
    }

    // ---- Little guard fences along the top of every ramp ----
    // The crest is the highest part of a hill; a short rail on each side
    // gives you something solid to bump against instead of empty air.
    const fencePostMat = new THREE.MeshStandardMaterial({ color: 0x9aa3ad, metalness: 0.35, roughness: 0.6 });
    const fenceRailMat = new THREE.MeshStandardMaterial({
      color: look.wallB,
      metalness: 0.3,
      roughness: 0.6,
    });
    for (let i = 0; i < SAMPLES; i += 3) {
      if (elevationAt(i) < 8.6) continue;
      const c = centers[i];
      const n = normals[i];
      const t = tangents[i];
      for (const side of [1, -1]) {
        const fence = new THREE.Group();
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.1, 0.24), fencePostMat);
        post.position.y = 1.05;
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 3.4), fenceRailMat);
        rail.position.y = 1.7;
        fence.add(post, rail);
        fence.position.set(
          c.x + n.x * side * (HALF_ROAD + 0.55),
          c.y,
          c.z + n.z * side * (HALF_ROAD + 0.55)
        );
        fence.rotation.y = Math.atan2(t.x, t.z);
        scene.add(fence);
      }
    }

    // ---- Floating ? item boxes ----
    const qCanvas = document.createElement("canvas");
    qCanvas.width = 64;
    qCanvas.height = 64;
    const qc = qCanvas.getContext("2d")!;
    qc.fillStyle = "#facc15";
    qc.fillRect(0, 0, 64, 64);
    qc.strokeStyle = "#ffffff";
    qc.lineWidth = 4;
    qc.strokeRect(3, 3, 58, 58);
    qc.fillStyle = "#0b1220";
    qc.font = "bold 46px sans-serif";
    qc.textAlign = "center";
    qc.textBaseline = "middle";
    qc.fillText("?", 32, 36);
    const itemMat = new THREE.MeshStandardMaterial({
      map: new THREE.CanvasTexture(qCanvas),
      emissive: 0xca8a04,
      emissiveIntensity: 0.25,
      roughness: 0.5,
    });
    const itemBoxes: { mesh: THREE.Mesh; sample: number; cooldown: number }[] = [];
    ITEM_SAMPLES.forEach((s) => {
      const c = centers[s];
      const box = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.7, 1.7), itemMat);
      box.position.set(c.x, c.y + 1.7, c.z);
      box.castShadow = true;
      scene.add(box);
      itemBoxes.push({ mesh: box, sample: s, cooldown: 0 });
    });

    // ---- Floating neon crystals — the neon world's signature prop ----
    const crystals: THREE.Mesh[] = [];
    if (isNeon) {
      const crystalColors = [neon, 0xf472b6, 0xa78bfa, 0xfde047, 0x4ade80];
      for (let k = 0; k < 16; k++) {
        const ang = (k / 16) * Math.PI * 2;
        const rr = 92 + (k % 3) * 14;
        const mat = new THREE.MeshStandardMaterial({
          color: crystalColors[k % crystalColors.length],
          emissive: crystalColors[k % crystalColors.length],
          emissiveIntensity: 0.9,
          roughness: 0.2,
          metalness: 0.3,
        });
        const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(2.2 + (k % 4), 0), mat);
        crystal.position.set(Math.cos(ang) * rr, 6 + (k % 5) * 4, Math.sin(ang) * rr);
        crystals.push(crystal);
        scene.add(crystal);
      }
    } else {
      // ---- Roadside furniture: the details that make each track feel real ----
      const lampMetal = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.65, roughness: 0.45 });
      const lampGlow = new THREE.MeshStandardMaterial({
        color: 0xfff3d0,
        emissive: 0xffe9a8,
        emissiveIntensity: 0.4,
        roughness: 0.5,
      });
      for (let i = 0; i < SAMPLES; i += 18) {
        const c = centers[i];
        const n = normals[i];
        for (const side of [1, -1]) {
          const x = c.x + n.x * side * (HALF_ROAD + 7);
          const z = c.z + n.z * side * (HALF_ROAD + 7);
          if (trackTheme === "tropical") {
            if (i % 36 === 0) {
              const p = makePalm(x, z, 0.72);
              p.position.y = c.y - 1.3;
              scenery.add(p);
            }
          } else if (trackTheme === "city") {
            if (i % 36 === 0) {
              const lamp = new THREE.Group();
              const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 7, 8), lampMetal);
              pole.position.y = 3.5;
              const arm = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.12, 0.12), lampMetal);
              arm.position.set(-side * 0.85, 7, 0);
              const head = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.2, 0.45), lampGlow);
              head.position.set(-side * 1.55, 6.9, 0);
              lamp.add(pole, arm, head);
              lamp.position.set(x, c.y, z);
              scenery.add(lamp);
            } else if (i % 72 === 18) {
              const trunk = new THREE.Mesh(
                new THREE.CylinderGeometry(0.18, 0.24, 3.2, 6),
                new THREE.MeshStandardMaterial({ color: 0x6b4a2f, roughness: 1 })
              );
              trunk.position.set(x, c.y + 1.6, z);
              const crown = new THREE.Mesh(
                new THREE.SphereGeometry(1.8, 8, 8),
                new THREE.MeshStandardMaterial({ color: 0x4d9e4d, roughness: 1 })
              );
              crown.position.set(x, c.y + 4.2, z);
              scenery.add(trunk, crown);
            }
          } else {
            // Futuristic guide pylons — solid metal with a slim status light.
            if (i % 36 === 0) {
              const pylon = new THREE.Mesh(
                new THREE.CylinderGeometry(0.14, 0.24, 5.5, 6),
                new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.75, roughness: 0.3 })
              );
              pylon.position.set(x, c.y + 2.75, z);
              const marker = new THREE.Mesh(
                new THREE.BoxGeometry(0.3, 0.3, 0.3),
                new THREE.MeshStandardMaterial({ color: 0x67e8f9, emissive: 0x0e7490, emissiveIntensity: 0.25 })
              );
              marker.position.set(x, c.y + 5.6, z);
              scenery.add(pylon, marker);
            }
          }
        }
      }
    }

    // ---------------- Cars ----------------
    function makeCar(color: number, accent: number, withDriver: boolean) {
      const g = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(2.0, 0.55, 3.9),
        new THREE.MeshStandardMaterial({ color, roughness: 0.3, metalness: 0.5, emissive: color, emissiveIntensity: 0.12 })
      );
      body.position.y = 0.62;
      body.castShadow = true;
      const cabin = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 0.5, 1.7),
        new THREE.MeshStandardMaterial({ color: accent, roughness: 0.25, metalness: 0.4 })
      );
      cabin.position.set(0, 1.05, 0.15);
      cabin.castShadow = true;
      const wing = new THREE.Mesh(
        new THREE.BoxGeometry(1.9, 0.12, 0.5),
        new THREE.MeshStandardMaterial({ color: 0x0b0b14, emissive: accent, emissiveIntensity: 0.6 })
      );
      wing.position.set(0, 1.0, -1.8);
      // Underglow strip
      const glow = new THREE.Mesh(
        new THREE.BoxGeometry(2.05, 0.06, 3.9),
        new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.8 })
      );
      glow.position.y = 0.34;
      g.add(body, cabin, wing, glow);

      const wheelGeom = new THREE.CylinderGeometry(0.44, 0.44, 0.38, 16);
      const wheelMat = new THREE.MeshStandardMaterial({ color: 0x0a0a12, emissive: 0x1f2937, emissiveIntensity: 0.4 });
      const wheels: THREE.Mesh[] = [];
      for (const [wx, wz] of [[-1.0, 1.3], [1.0, 1.3], [-1.0, -1.3], [1.0, -1.3]] as [number, number][]) {
        const w = new THREE.Mesh(wheelGeom, wheelMat);
        w.rotation.z = Math.PI / 2;
        w.position.set(wx, 0.44, wz);
        w.castShadow = true;
        wheels.push(w);
        g.add(w);
      }

      if (withDriver) {
        const head = new THREE.Mesh(
          new THREE.SphereGeometry(0.32, 16, 16),
          new THREE.MeshStandardMaterial({ color: 0xd9a441 })
        );
        head.position.set(0, 1.5, 0.3);
        head.castShadow = true;
        const snout = new THREE.Mesh(
          new THREE.BoxGeometry(0.2, 0.16, 0.22),
          new THREE.MeshStandardMaterial({ color: 0x8a5a1e })
        );
        snout.position.set(0, 1.42, 0.62);
        const earGeom = new THREE.BoxGeometry(0.11, 0.22, 0.08);
        const earL = new THREE.Mesh(earGeom, new THREE.MeshStandardMaterial({ color: 0x8a5a1e }));
        earL.position.set(-0.15, 1.75, 0.3);
        const earR = earL.clone();
        earR.position.x = 0.15;
        g.add(head, snout, earL, earR);
      }
      g.userData.wheels = wheels;
      return g;
    }

    // Different tracks field different rival cars.
    const rivalPalette: [number, number] =
      trackTheme === "tropical"
        ? [0xef4444, 0xfacc15]
        : trackTheme === "city"
        ? [0x2563eb, 0x111827]
        : trackTheme === "futuristic"
        ? [0x22d3ee, 0xf8fafc]
        : [0x7c3aed, 0xfacc15];
    const playerCar = makeCar(track?.color ?? 0xff2d55, 0x7dd3fc, true);
    const rivalCar = makeCar(0x2563eb, 0x93c5fd, false);
    const rivalCar2 = makeCar(rivalPalette[0], 0xffffff, false);
    const rivalCar3 = makeCar(rivalPalette[1], 0x111827, false);
    scene.add(playerCar, rivalCar, rivalCar2, rivalCar3);

    // ---------------- Simulation state ----------------
    const sampleS: number[] = new Array(SAMPLES);
    for (let i = 0; i < SAMPLES; i++) sampleS[i] = (i / SAMPLES) * totalLen;

    const laneOffset = HALF_ROAD - 2.6;
    // A rested dog drives a little faster — low energy trims the top speed.
    const maxSpeed = PLAYER_MAX * (0.82 + (Math.max(0, Math.min(100, dogEnergy)) / 100) * 0.18);
    // Start a little past the line so the finish gantry sits behind the grid.
    const START_I = 34;
    const startPos = (side: number) => centers[START_I].clone().addScaledVector(normals[START_I], side * laneOffset);
    const headingFromTangent = (i: number) => Math.atan2(tangents[i].x, tangents[i].z);

    const sim = {
      elapsed: 0,
      raceStart: -1,
      countdownFrom: 3.5, // rebased when the starting-grid phase begins
      player: {
        pos: startPos(1),
        heading: headingFromTangent(START_I),
        speed: 0,
        lap: 0,
        s: sampleS[START_I],
        prevS: sampleS[START_I],
        idx: START_I,
      },
      ai: {
        pos: startPos(-1),
        heading: headingFromTangent(START_I),
        speed: 0,
        lap: 0,
        s: sampleS[START_I],
        prevS: 0,
        idx: START_I,
        target: AI_BASE,
      },
      boost: 0,
      shield: 0,
      finishedPlace: null as 1 | 2 | null,
    };

    // Using a collected power-up (Space or the on-screen button).
    const usePower = () => {
      const p = powerRef.current;
      if (!p || phaseRef.current !== "racing") return;
      if (p === "boost") {
        sim.boost = 2.2;
        sound.playWhistle();
      } else {
        sim.shield = 5;
        sound.playRewardFanfare();
      }
      powerRef.current = null;
      setPower(null);
    };
    usePowerRef.current = usePower;

    const nearestSample = (p: THREE.Vector3, lastIdx: number) => {
      let best = lastIdx;
      let bestD = Infinity;
      for (let k = -16; k <= 16; k++) {
        const i = (lastIdx + k + SAMPLES) % SAMPLES;
        const dx = centers[i].x - p.x;
        const dz = centers[i].z - p.z;
        const d = dx * dx + dz * dz;
        if (d < bestD) {
          bestD = d;
          best = i;
        }
      }
      if (bestD > 49) {
        for (let i = 0; i < SAMPLES; i += 2) {
          const dx = centers[i].x - p.x;
          const dz = centers[i].z - p.z;
          const d = dx * dx + dz * dz;
          if (d < bestD) {
            bestD = d;
            best = i;
          }
        }
      }
      return { idx: best, lateral: Math.sqrt(bestD) };
    };

    const lateralOffset = (p: THREE.Vector3, idx: number) => {
      const n = normals[idx];
      return (p.x - centers[idx].x) * n.x + (p.z - centers[idx].z) * n.z;
    };

    const progressS = (p: THREE.Vector3, idx: number) => {
      const t = tangents[idx];
      const along = (p.x - centers[idx].x) * t.x + (p.z - centers[idx].z) * t.z;
      return { s: sampleS[idx] + along, idx };
    };

    // ---------------- Engine sound ----------------
    let engineOsc: OscillatorNode | null = null;
    let engineGain: GainNode | null = null;
    const audioCtx = sound.getContext();
    if (audioCtx) {
      try {
        engineOsc = audioCtx.createOscillator();
        engineOsc.type = "sawtooth";
        engineOsc.frequency.value = 60;
        engineGain = audioCtx.createGain();
        engineGain.gain.value = 0;
        engineOsc.connect(engineGain);
        engineGain.connect(audioCtx.destination);
        engineOsc.start();
      } catch {
        engineOsc = null;
      }
    }

    // ---------------- Finish ----------------
    const finishRace = (place: 1 | 2, time: number) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      const timeBonus = Math.max(0, Math.round(95 - time)) * (place === 1 ? 2 : 1);
      const score = (place === 1 ? 150 : 80) + timeBonus;
      const coins = Math.round(score / 5);
      sim.finishedPlace = place;
      setPhase("finished");
      phaseRef.current = "finished";
      setPlace(place);
      setResult({ place, time, score, coins });
      sound.playRewardFanfare();
      if (place === 1) confetti({ particleCount: 90, spread: 80, origin: { y: 0.5 } });
      completeRef.current(score, coins, 14);
    };

    // ---------------- Input ----------------
    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === "w" || k === "arrowup") { keysRef.current.w = true; e.preventDefault(); }
      if (k === "s" || k === "arrowdown") { keysRef.current.s = true; e.preventDefault(); }
      if (k === "a" || k === "arrowleft") { keysRef.current.a = true; e.preventDefault(); }
      if (k === "d" || k === "arrowright") { keysRef.current.d = true; e.preventDefault(); }
      if (k === " " || k === "spacebar") { usePower(); e.preventDefault(); }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === "w" || k === "arrowup") keysRef.current.w = false;
      if (k === "s" || k === "arrowdown") keysRef.current.s = false;
      if (k === "a" || k === "arrowleft") keysRef.current.a = false;
      if (k === "d" || k === "arrowright") keysRef.current.d = false;
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);

    // ---------------- Loop ----------------
    const clock = new THREE.Clock();
    let raf = 0;
    let hudAccum = 0;
    let lastCountdown = -1;
    let lastBoostState = false;
    let previewStart = -1;
    let wasCountdown = false;
    let tunnelBlend = 0;
    const camPos = new THREE.Vector3(sim.player.pos.x, 8, sim.player.pos.z - 15);
    const camLook = new THREE.Vector3();
    // Damped heading: the raw sample index can flicker between neighbours at
    // low speed, which used to make the look direction twitch.
    let camHeading = headingFromTangent(START_I);
    let camHeadingSeeded = false;

    const animate = () => {
      raf = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      sim.elapsed += dt;

      if (phaseRef.current === "preview") {
        if (previewStart < 0) previewStart = sim.elapsed;
      } else {
        previewStart = -1;
      }

      // When the starting-grid phase begins, rebase the lights sequence.
      if (phaseRef.current === "countdown" && !wasCountdown) {
        sim.raceStart = -1;
        sim.countdownFrom = sim.elapsed + 3.5;
        lastCountdown = -1;
        // Start the grid shot from directly behind the cars, not from the
        // swirling intro camera position.
        const gi = (START_I - 8 + SAMPLES) % SAMPLES;
        const gh = headingFromTangent(gi);
        camPos.set(
          centers[gi].x - Math.sin(gh) * 15,
          centers[gi].y + 8,
          centers[gi].z - Math.cos(gh) * 15
        );
        camLook.set(centers[gi].x, centers[gi].y + 1, centers[gi].z);
      }
      wasCountdown = phaseRef.current === "countdown";

      // Countdown
      if (phaseRef.current === "countdown" && sim.raceStart < 0) {
        const remaining = sim.countdownFrom - sim.elapsed;
        const cd = remaining > 1 ? Math.ceil(remaining - 1) : 0;
        if (cd !== lastCountdown) {
          lastCountdown = cd;
          setCountdown(cd);
        }
        if (remaining <= 0.5) {
          sim.raceStart = sim.elapsed;
          setPhase("racing");
          phaseRef.current = "racing";
          sound.playWhistle();
        }
      }

      const racing = phaseRef.current === "racing";

      // ---- Player physics ----
      const p = sim.player;
      const keys = keysRef.current;
      if (racing) {
        if (keys.w) p.speed += 26 * dt;
        else if (keys.s) p.speed -= 34 * dt;
        else p.speed *= 1 - 1.3 * dt;

        const goingForward = p.speed >= 0;
        const steerInput = (keys.a ? 1 : 0) + (keys.d ? -1 : 0);
        if (steerInput !== 0) {
          const grip = Math.min(1, Math.abs(p.speed) / 14);
          p.heading += steerInput * 2.0 * dt * grip * (goingForward ? 1 : -1);
        }
        p.speed = THREE.MathUtils.clamp(p.speed, -14, maxSpeed);
      } else {
        p.speed *= 1 - 4 * dt;
      }

      p.pos.x += Math.sin(p.heading) * p.speed * dt;
      p.pos.z += Math.cos(p.heading) * p.speed * dt;

      // Keep the car on the road: barrier bump when it drifts off the strip
      const near = nearestSample(p.pos, p.idx);
      p.idx = near.idx;
      p.pos.y = centers[p.idx].y; // follow the hills and dips
      const off = lateralOffset(p.pos, p.idx);
      const limit = HALF_ROAD + 0.35 - CAR_HALF; // the glowing wall is the outer edge
      if (Math.abs(off) > limit) {
        const n = normals[p.idx];
        const push = Math.abs(off) - limit;
        p.pos.x -= n.x * Math.sign(off) * push;
        p.pos.z -= n.z * Math.sign(off) * push;
        if (sim.shield <= 0) p.speed *= 0.72; // shield ignores the barrier scrub
      }
      sim.shield = Math.max(0, sim.shield - dt);

      // ---- Boost pads ----
      if (racing) {
        for (const [a, b] of BOOST_RANGES) {
          if (p.idx >= a && p.idx <= b) sim.boost = 1.0;
        }
      }
      sim.boost = Math.max(0, sim.boost - dt);
      const boosted = sim.boost > 0;
      if (boosted && racing) {
        p.speed = Math.min(p.speed + 30 * dt, maxSpeed * 1.5);
      }

      // ---- ? boxes: spin, bob, and hand out a power-up ----
      for (const item of itemBoxes) {
        item.mesh.rotation.y += dt * 1.5;
        item.mesh.position.y = centers[item.sample].y + 1.7 + Math.sin(sim.elapsed * 2 + item.sample) * 0.25;
        if (item.cooldown > 0) {
          item.cooldown -= dt;
          item.mesh.visible = true;
          continue;
        }
        let d = Math.abs(p.idx - item.sample);
        d = Math.min(d, SAMPLES - d);
        if (racing && d < 3 && Math.abs(off) < HALF_ROAD && !powerRef.current) {
          const kind: PowerUp = Math.random() > 0.5 ? "boost" : "shield";
          powerRef.current = kind;
          setPower(kind);
          item.cooldown = 9;
          item.mesh.visible = false;
          sound.playToyBounce();
        }
      }

      // Progress + lap counting for the player
      const prog = progressS(p.pos, p.idx);
      let sNow = prog.s;
      if (sNow < -totalLen * 0.25) sNow += totalLen;
      else if (sNow > totalLen * 1.25) sNow -= totalLen;
      if (p.prevS > totalLen * 0.75 && sNow < totalLen * 0.25) {
        p.lap += 1;
        if (racing && p.lap >= totalLaps) {
          finishRace(sim.ai.lap >= totalLaps ? 2 : 1, sim.elapsed - sim.raceStart);
        }
      } else if (p.prevS < totalLen * 0.25 && sNow > totalLen * 0.75) {
        p.lap = Math.max(0, p.lap - 1);
      }
      p.prevS = sNow;
      p.s = sNow;

      playerCar.position.copy(p.pos);
      playerCar.rotation.y = p.heading;
      const pWheels = playerCar.userData.wheels as THREE.Mesh[];
      const spin = p.speed * dt * 1.6;
      pWheels.forEach((w) => (w.rotation.x += spin));

      // ---- AI opponent (follows the racing line with rubber-banding) ----
      const ai = sim.ai;
      if (racing) {
        const playerTotal = p.lap * totalLen + p.s;
        const aiTotal = ai.lap * totalLen + ai.s;
        const gap = playerTotal - aiTotal; // + = player ahead
        const rubber = THREE.MathUtils.clamp(gap * 0.06, -3.5, 4.5);
        ai.target = AI_BASE + rubber + Math.sin(sim.elapsed * 0.8) * 1.2;
        ai.speed += (ai.target - ai.speed) * Math.min(1, dt * 1.5);
      } else {
        ai.speed += (0 - ai.speed) * Math.min(1, dt * 2);
      }
      ai.s += ai.speed * dt;
      while (ai.s >= totalLen) {
        ai.s -= totalLen;
        ai.lap += 1;
      }
      const aiIdx = Math.floor((ai.s / totalLen) * SAMPLES) % SAMPLES;
      const aiBase = centers[aiIdx];
      const aiN = normals[aiIdx];
      ai.pos.copy(aiBase).addScaledVector(aiN, -laneOffset * 0.85);
      ai.heading = headingFromTangent(aiIdx);
      rivalCar.position.copy(ai.pos);
      rivalCar.rotation.y = ai.heading;
      const rWheels = rivalCar.userData.wheels as THREE.Mesh[];
      rWheels.forEach((w) => (w.rotation.x += ai.speed * dt * 1.6));

      // two more rivals further down the grid, each on its own line
      [
        [rivalCar2, 0.055, laneOffset * 0.15],
        [rivalCar3, 0.1, -laneOffset * 0.35],
      ].forEach(([car, ahead, lane]) => {
        const idx = (aiIdx + Math.floor(SAMPLES * (ahead as number))) % SAMPLES;
        (car as THREE.Group).position
          .copy(centers[idx])
          .addScaledVector(normals[idx], lane as number);
        (car as THREE.Group).rotation.y = headingFromTangent(idx);
        const wheels = (car as THREE.Group).userData.wheels as THREE.Mesh[];
        wheels.forEach((w) => (w.rotation.x += ai.speed * dt * 1.6));
      });

      // ---- Starting grid: all four karts lined up side by side ----
      if (phaseRef.current === "countdown") {
        const gi = (START_I - 8 + SAMPLES) % SAMPLES;
        const lanes = [4.2, 1.4, -1.4, -4.2];
        [playerCar, rivalCar, rivalCar2, rivalCar3].forEach((car, k) => {
          car.position.copy(centers[gi]).addScaledVector(normals[gi], lanes[k]);
          car.rotation.y = headingFromTangent(gi);
          (car.userData.wheels as THREE.Mesh[]).forEach((w) => (w.rotation.x = 0));
        });
      }

      // ---- Start lights: red while counting down, green at GO ----
      const lightsGo = sim.raceStart >= 0;
      for (const lm of startLights) {
        lm.color.setHex(lightsGo ? 0x22c55e : 0xef4444);
        lm.emissive.setHex(lightsGo ? 0x22c55e : 0xef4444);
      }

      // ---- Animate the scenery ----
      const t = sim.elapsed;
      for (const c of crystals) {
        c.rotation.x += dt * 0.6;
        c.rotation.y += dt * 0.9;
        c.position.y += Math.sin(t * 1.2 + c.position.x) * dt * 0.6;
      }
      for (const m of boostMats) {
        m.opacity = boosted ? 1 : 0.55 + Math.sin(t * 6) * 0.18;
      }

      // ---- Tunnel hitbox: drop the camera under the roof on contact ----
      // The roof sits ~8 units above the road, so a normal chase camera only
      // sees its top. Inside the trigger we hug the road instead.
      const touchingTunnel = inTunnelHitbox(p.idx, off);
      tunnelBlend = THREE.MathUtils.lerp(
        tunnelBlend,
        touchingTunnel ? 1 : 0,
        Math.min(1, dt * (touchingTunnel ? 14 : 6))
      );

      // ---- Camera: always frame Happy's car, in every phase ----
      const car = playerCar.position;
      if (phaseRef.current === "ready" || phaseRef.current === "loading" || phaseRef.current === "preview") {
        const k = previewStart < 0 ? 0 : Math.min(1, (sim.elapsed - previewStart) / 4.2);
        const ease = k * k;
        const dist = THREE.MathUtils.lerp(76, 24, ease);
        const swirl = -0.35 + k * 0.9;
        camera.position.set(
          car.x + Math.sin(swirl) * dist * 0.5,
          Math.max(4, car.y + THREE.MathUtils.lerp(46, 10, ease)),
          car.z + Math.cos(swirl) * dist
        );
        // Aim just above the car so it stays low in frame behind the preview
        // card, but never slides off the screen.
        camera.lookAt(car.x, car.y + (phaseRef.current === "preview" ? 3.4 : 1.2), car.z);
        camera.fov = THREE.MathUtils.lerp(70, 58, k);
        camera.updateProjectionMatrix();
      } else {
        // Look well down the road so the next bend is visible before you
        // reach it, while staying directly behind the car.
        const aheadIdx = (p.idx + 16) % SAMPLES;
        const desiredHeading = THREE.MathUtils.lerp(p.heading, headingFromTangent(aheadIdx), 0.45);
        if (!camHeadingSeeded) {
          camHeading = desiredHeading;
          camHeadingSeeded = true;
        } else {
          let dh = (desiredHeading - camHeading + Math.PI) % (Math.PI * 2);
          if (dh < 0) dh += Math.PI * 2;
          camHeading += (dh - Math.PI) * Math.min(1, dt * 6);
        }
        const viewHeading = camHeading;
        // Inside a tunnel: closer, lower, and looking along the road under
        // the roof. Outside: the normal elevated chase view.
        const back = THREE.MathUtils.lerp(boosted ? 18 : 15, 10, tunnelBlend);
        const camHeight = THREE.MathUtils.lerp(boosted ? 8.4 : 9.2, 3.4, tunnelBlend);
        // Keep the look point close enough that the car stays comfortably in
        // frame — a far look point made it drift toward the screen edge.
        const ahead = THREE.MathUtils.lerp(8, 6, tunnelBlend);
        const targetCam = new THREE.Vector3(
          car.x - Math.sin(viewHeading) * back,
          Math.max(2.2, car.y + camHeight),
          car.z - Math.cos(viewHeading) * back
        );
        camPos.lerp(targetCam, Math.min(1, dt * (tunnelBlend > 0.4 ? 12 : 7)));
        camera.position.copy(camPos);
        camLook.lerp(
          new THREE.Vector3(
            car.x + Math.sin(viewHeading) * ahead,
            car.y + THREE.MathUtils.lerp(1.3, 1.0, tunnelBlend),
            car.z + Math.cos(viewHeading) * ahead
          ),
          Math.min(1, dt * 7)
        );
        camera.lookAt(camLook);
        const targetFov = THREE.MathUtils.lerp(boosted ? 76 : 66, 74, tunnelBlend);
        const nextFov = THREE.MathUtils.lerp(camera.fov, targetFov, Math.min(1, dt * 3));
        if (Math.abs(nextFov - camera.fov) > 0.02) {
          camera.fov = nextFov;
          camera.updateProjectionMatrix();
        }
      }

      // NOTE: there is deliberately NO hard "snap back" here. A previous
      // version reprojected the car every frame and teleported the camera
      // when it drifted; the snap fought the chase lerp and made the camera
      // shake violently even with the car standing still.

      // ---- Engine sound ----
      if (engineOsc && engineGain && audioCtx) {
        const s = sound.getSettings();
        const vol = s.sfxEnabled ? s.masterVolume * s.sfxVolume : 0;
        const spd = Math.max(0, p.speed);
        engineOsc.frequency.setTargetAtTime(55 + spd * 5.2, audioCtx.currentTime, 0.05);
        engineGain.gain.setTargetAtTime(vol * (0.02 + spd * 0.0016), audioCtx.currentTime, 0.08);
      }

      // ---- HUD (throttled) ----
      hudAccum += dt;
      if (hudAccum > 0.1) {
        hudAccum = 0;
        if (racing) {
          setRaceTime(sim.elapsed - sim.raceStart);
          setSpeedKmh(Math.max(0, Math.round(p.speed * 2.6)));
          setLap(Math.min(totalLaps, Math.max(1, p.lap + 1)));
          const playerTotal = p.lap * totalLen + p.s;
          const aiTotal = ai.lap * totalLen + ai.s;
          setPlace(playerTotal >= aiTotal ? 1 : 2);
        }
        if (boosted !== lastBoostState) {
          lastBoostState = boosted;
          setBoosting(boosted);
        }
      }

      renderer.render(scene, camera);
    };
    animate();

    const onResize = () => {
      camera.aspect = mount.clientWidth / mount.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(mount.clientWidth, mount.clientHeight);
    };
    window.addEventListener("resize", onResize);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      if (engineOsc && engineGain && audioCtx) {
        try {
          engineGain.gain.setTargetAtTime(0, audioCtx.currentTime, 0.05);
          engineOsc.stop(audioCtx.currentTime + 0.15);
          engineGain.disconnect();
        } catch {
          // ignore
        }
      }
      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        const mat = mesh.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
        else if (mat) mat.dispose();
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) mount.removeChild(renderer.domElement);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dogName, dogEnergy, track?.id, trackTheme]);

  const hold = (key: "w" | "a" | "s" | "d", down: boolean) => {
    keysRef.current[key] = down;
  };

  const padBtn =
    "pointer-events-auto select-none touch-none w-12 h-12 rounded-xl bg-white/12 border border-white/25 text-white flex items-center justify-center active:bg-white/30 backdrop-blur-sm transition-colors";

  return (
    <div ref={rootRef} className="fixed inset-0 z-50 flex flex-col bg-[#0b1220] text-white animate-in fade-in duration-150">
      <div className="relative flex-1 min-h-0 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-3 py-2 shrink-0 border-b border-white/10 bg-[#0f172a]">
          <div className="flex items-center gap-2.5">
            <div className="rounded-xl overflow-hidden"><RacingLogo size={42} compact /></div>
            <div>
              <h3 className="text-sm font-black leading-none">
                {t(track?.name ?? "Galaxy Speedway")} — {t("Puppy Grand Prix")}
              </h3>
              <p className="text-[11px] text-white/60 mt-1">
                {t("{dog} · Energy {n}% · {laps} laps vs the rival · W A S D", { dog: dogName, n: dogEnergy, laps: totalLaps })}
              </p>
            </div>
          </div>
          <button
            onClick={closeRace}
            className="p-2 rounded-xl hover:bg-white/10 transition-colors cursor-pointer"
            aria-label={t("Close race")}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* HUD strip */}
        <div className="grid grid-cols-5 gap-2 px-3 py-2 bg-[#111c30] border-b border-white/10 text-center">
          <div className="flex flex-col items-center">
            <span className="text-[9px] font-black uppercase text-white/50 flex items-center gap-1">
              <Flag className="w-3 h-3 text-emerald-400" /> {t("Lap")}
            </span>
            <span className="text-sm font-black">{lap}/{totalLaps}</span>
          </div>
          <div className="flex flex-col items-center">
            <span className="text-[9px] font-black uppercase text-white/50 flex items-center gap-1">
              <Trophy className="w-3 h-3 text-amber-400" /> {t("Place")}
            </span>
            <span className={`text-sm font-black ${place === 1 ? "text-amber-300" : "text-sky-300"}`}>
              {place === 1 ? t("1st") : t("2nd")}
            </span>
          </div>
          <div className="flex flex-col items-center">
            <span className="text-[9px] font-black uppercase text-white/50 flex items-center gap-1">
              <Timer className="w-3 h-3 text-sky-400" /> {t("Time")}
            </span>
            <span className="text-sm font-black">{raceTime.toFixed(1)}s</span>
          </div>
          <div className="flex flex-col items-center">
            <span className="text-[9px] font-black uppercase text-white/50 flex items-center gap-1">
              <Gauge className="w-3 h-3 text-rose-400" /> {t("Speed")}
            </span>
            <span className="text-sm font-black">{speedKmh}</span>
          </div>
          <div className="flex flex-col items-center">
            <span className="text-[9px] font-black uppercase text-white/50 flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-fuchsia-400" /> {t("Item")}
            </span>
            <span className={`text-sm font-black ${power ? "text-fuchsia-300" : "text-white/30"}`}>
              {power ? (power === "boost" ? t("⚡ Boost") : t("🛡 Shield")) : "—"}
            </span>
          </div>
        </div>

        {/* Canvas */}
        <div ref={mountRef} className="relative w-full flex-1 min-h-0">
          {/* 1. "Ready to race?" gate */}
          {phase === "ready" && (
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-gradient-to-b from-sky-500/70 via-sky-700/75 to-[#0b1220]/85 px-6 text-center">
              <div className="race-item-bob text-6xl sm:text-8xl drop-shadow-2xl">🏎️</div>
              <h2 className="mt-4 text-3xl sm:text-6xl font-black drop-shadow-xl">{t("Ready to race?")}</h2>
              <p className="mt-2 text-sm font-bold text-white/85">
                {t(track?.name ?? "Galaxy Speedway")} · {t("{laps} laps", { laps: totalLaps })} · {dogName}
              </p>
              <p className="mt-1 text-xs text-white/60">{t("Caves, ramps, boost pads and mystery items ahead!")}</p>
              <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                <button
                  onClick={closeRace}
                  className="px-6 py-3 rounded-2xl bg-white/15 hover:bg-white/25 border border-white/25 font-black text-sm cursor-pointer active:scale-95 transition-transform"
                >
                  {t("Not yet")}
                </button>
                <button
                  onClick={startRace}
                  className="flex items-center gap-2 px-8 py-3 rounded-2xl bg-amber-400 hover:bg-amber-300 text-[#0b1220] font-black text-base cursor-pointer active:scale-95 transition-transform shadow-xl shadow-amber-500/30"
                >
                  <Play className="w-5 h-5 fill-current" /> {t("Yes, let's go!")}
                </button>
              </div>
            </div>
          )}

          {/* 2. Loading bar: Happy's racer drives across the screen */}
          {phase === "loading" && (
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#0b1220]/75 px-8">
              <p className="text-xs font-black uppercase tracking-[0.35em] text-amber-300">{t("Starting your engines")}</p>
              <h3 className="mt-1 text-2xl sm:text-4xl font-black drop-shadow-lg">
                {t(track?.name ?? "Galaxy Speedway")}
              </h3>
              <div className="relative mt-8 w-full max-w-2xl h-12 sm:h-14 rounded-2xl bg-white/10 border border-white/20 overflow-hidden">
                <div className="race-load-fill absolute inset-y-0 left-0 bg-gradient-to-r from-amber-500 to-yellow-200" />
                <div className="race-load-car absolute inset-y-0 left-0 flex items-center text-3xl sm:text-4xl">🏎️</div>
              </div>
              <p className="mt-3 text-xs font-bold text-white/55">{t("Warming up Happy's racer…")}</p>
            </div>
          )}

          {/* 3. Preview: the map zooms in while the 3D camera sweeps the circuit */}
          {phase === "preview" && (
            <div className="absolute inset-0 z-10 flex items-center justify-center bg-gradient-to-t from-black/65 via-black/10 to-transparent px-5">
              <div className="flex flex-col lg:flex-row items-center gap-6 lg:gap-10 w-full max-w-5xl">
                <div className="race-map-zoom flex flex-col items-center gap-3 shrink-0">
                  <CarPreview color={track?.hex ?? "#14b8a6"} />
                  <div className="w-60 h-40 sm:w-80 sm:h-52 rounded-2xl border-2 border-white/30 bg-black/60 overflow-hidden shadow-2xl">
                    <TrackPreview points={loopPoints} color={track?.hex ?? "#22d3ee"} />
                  </div>
                </div>
                <div className="race-map-zoom text-center" style={{ animationDelay: "180ms" }}>
                  <p className="text-xs font-black uppercase tracking-[0.35em] text-amber-300">{t("Welcome to")}</p>
                  <h4 className="mt-1 text-4xl sm:text-6xl font-black drop-shadow-xl" style={{ color: track?.hex ?? "#22d3ee" }}>
                    {t(track?.name ?? "Galaxy Speedway")}
                  </h4>
                  <p className="mt-1 text-xs font-bold text-white/75">{t("A Mario-Kart style circuit")}</p>
                  <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-xs font-black">
                    <span className="px-3 py-1.5 rounded-full bg-white/15">🏁 {t("{laps} laps", { laps: totalLaps })}</span>
                    <span className="px-3 py-1.5 rounded-full bg-white/15">🕳️ {t("Caves")}</span>
                    <span className="px-3 py-1.5 rounded-full bg-white/15">⛰️ {t("Hills")}</span>
                    <span className="px-3 py-1.5 rounded-full bg-white/15">⚡ {t("Boosts")}</span>
                    <span className="px-3 py-1.5 rounded-full bg-white/15">❓ {t("Items")}</span>
                  </div>
                  <p className="mt-3 text-[10px] text-white/50">{t("scouting the circuit…")}</p>
                </div>
              </div>
            </div>
          )}

          {/* Countdown with little start lights at the top */}
          {phase === "countdown" && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/40">
              <div className="absolute top-4 left-1/2 -translate-x-1/2 flex gap-3 rounded-2xl bg-black/60 px-4 py-2 border border-white/20">
                {["#ef4444", "#facc15", "#22c55e"].map((c, i) => {
                  const active = countdown > 0 ? i === 3 - countdown : true;
                  return (
                    <span
                      key={c}
                      className="w-6 h-6 rounded-full border-2 border-white/30 transition-all duration-150"
                      style={{
                        background: active ? c : "#1f2937",
                        boxShadow: active ? `0 0 18px ${c}` : "none",
                      }}
                    />
                  );
                })}
              </div>
              <div className="text-6xl font-black text-cyan-300 drop-shadow-[0_0_18px_rgba(34,211,238,0.8)] animate-pulse">
                {countdown > 0 ? countdown : t("GO!")}
              </div>
              <p className="mt-2 text-xs font-bold text-white/70">{t("Starting grid — caves, ramps & mystery items ahead!")}</p>
            </div>
          )}

          {/* Boost flash */}
          {boosting && phase === "racing" && (
            <div className="absolute top-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-400/90 text-[#0b1220] font-black text-xs shadow-lg animate-pulse">
              <Zap className="w-4 h-4 fill-current" /> {t("BOOST!")}
            </div>
          )}

          {/* Use the collected item */}
          {phase === "racing" && power && (
            <button
              onClick={() => usePowerRef.current()}
              className="absolute bottom-28 left-1/2 -translate-x-1/2 z-10 flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-fuchsia-500/90 hover:bg-fuchsia-400 text-white font-black text-xs sm:text-sm shadow-xl shadow-fuchsia-900/40 border border-fuchsia-200/50 cursor-pointer animate-pulse"
            >
              <Sparkles className="w-4 h-4" /> {power === "boost" ? t("USE BOOST (Space)") : t("USE SHIELD (Space)")}
            </button>
          )}

          {/* Mobile touch controls */}
          {phase === "racing" && (
            <>
              <div className="absolute bottom-3 left-3 flex items-center gap-2">
                <button className={padBtn} onPointerDown={() => hold("a", true)} onPointerUp={() => hold("a", false)} onPointerLeave={() => hold("a", false)} aria-label={t("Steer left")}>
                  <ChevronLeft className="w-6 h-6" />
                </button>
                <button className={padBtn} onPointerDown={() => hold("d", true)} onPointerUp={() => hold("d", false)} onPointerLeave={() => hold("d", false)} aria-label={t("Steer right")}>
                  <ChevronRight className="w-6 h-6" />
                </button>
              </div>
              <div className="absolute bottom-3 right-3 flex flex-col gap-2 items-end">
                <button className={`${padBtn} !bg-emerald-500/40 !border-emerald-300/40`} onPointerDown={() => hold("w", true)} onPointerUp={() => hold("w", false)} onPointerLeave={() => hold("w", false)} aria-label={t("Accelerate")}>
                  <ChevronUp className="w-6 h-6" />
                </button>
                <button className={`${padBtn} !bg-rose-500/40 !border-rose-300/40`} onPointerDown={() => hold("s", true)} onPointerUp={() => hold("s", false)} onPointerLeave={() => hold("s", false)} aria-label={t("Brake")}>
                  <ChevronDown className="w-6 h-6" />
                </button>
              </div>
            </>
          )}

          {/* Result overlay */}
          {phase === "finished" && result && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/70 p-6 text-center">
              <div className="text-5xl mb-2">{result.place === 1 ? "🏆" : "🥈"}</div>
              <h4 className="text-2xl font-black text-amber-300">
                {result.place === 1 ? t("You Won the Grand Prix!") : t("So Close — 2nd Place!")}
              </h4>
              <p className="mt-1 text-sm font-bold text-white/80">
                {t("{laps} laps in {time}s", { laps: totalLaps, time: result.time.toFixed(2) })}
              </p>
              <div className="mt-4 flex items-center gap-4 text-sm font-black">
                <span className="px-3 py-1.5 rounded-full bg-white/10">{t("+{coins} Coins", { coins: result.coins })}</span>
                <span className="px-3 py-1.5 rounded-full bg-white/10">{t("+{score} XP", { score: result.score })}</span>
              </div>
              <button
                onClick={closeRace}
                className="mt-6 px-6 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#0b1220] font-black text-sm cursor-pointer active:scale-95 transition-transform"
              >
                {t("Collect & Close")}
              </button>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-2 shrink-0 bg-[#0f172a] border-t border-white/10 flex items-center justify-between gap-3 text-[11px] font-bold text-white/60">
          <span>
            {t("⌨️ W accelerate · S brake · A/D steer · Space use item — 🕳️ caves, ⛰️ hills, ⚡ boosts, ❓ mystery boxes!")}
          </span>
          <button
            onClick={closeRace}
            className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-white/70 cursor-pointer shrink-0"
          >
            {t("Quit race")}
          </button>
        </div>
      </div>
    </div>
  );
};
