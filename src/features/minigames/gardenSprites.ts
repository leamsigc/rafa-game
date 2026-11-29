import * as THREE from "three";
import type { PieceKind, SpecialKind } from "./gardenMatchEngine";

/**
 * Real 3D item sprites for Garden Match.
 *
 * Every piece, power-up and obstacle is modelled with Three.js and rendered
 * once to a transparent PNG data URL, then cached. The board shows actual
 * little 3D objects instead of emoji glyphs.
 */

export const GARDEN_SPRITE_SIZE = 160;

export type GardenSpriteId =
  | "bone"
  | "ball"
  | "treat"
  | "star"
  | "gem"
  | "leaf"
  | "goldenBone"
  | "rocket"
  | "bomb"
  | "rainbow"
  | "propeller"
  | "crate"
  | "grass"
  | "ice"
  | "chain";

export const PIECE_SPRITE: Record<PieceKind | "goldenBone", GardenSpriteId> = {
  bone: "bone",
  ball: "ball",
  treat: "treat",
  star: "star",
  gem: "gem",
  leaf: "leaf",
  goldenBone: "goldenBone",
};

export const SPECIAL_SPRITE: Record<SpecialKind, GardenSpriteId> = {
  rocketH: "rocket",
  rocketV: "rocket",
  bomb: "bomb",
  rainbow: "rainbow",
  propeller: "propeller",
};

const ALL_SPRITES: GardenSpriteId[] = [
  "bone",
  "ball",
  "treat",
  "star",
  "gem",
  "leaf",
  "goldenBone",
  "rocket",
  "bomb",
  "rainbow",
  "propeller",
  "crate",
  "grass",
  "ice",
  "chain",
];

let renderer: THREE.WebGLRenderer | null = null;
let renderBroken = false;
const cache = new Map<GardenSpriteId, string>();
const pending = new Map<GardenSpriteId, Promise<string>>();
let queue: Promise<unknown> = Promise.resolve();

function getRenderer(): THREE.WebGLRenderer {
  if (renderer) return renderer;
  const canvas = document.createElement("canvas");
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(GARDEN_SPRITE_SIZE, GARDEN_SPRITE_SIZE, false);
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  return renderer;
}

function stdMat(
  color: number,
  opts: THREE.MeshStandardMaterialParameters = {}
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.08, ...opts });
}

/* ---------------------------------------------------------------- textures */

function makeTennisTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#c6ea2e";
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = "rgba(255,255,255,0.95)";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(-10, 16);
  ctx.bezierCurveTo(70, 58, 186, 58, 266, 16);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-10, 112);
  ctx.bezierCurveTo(70, 70, 186, 70, 266, 112);
  ctx.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeWoodTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#8b5a2b";
  ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i % 2 === 0 ? "#9b6735" : "#7d4e24";
    ctx.fillRect(0, i * 32 + 1, 128, 30);
    ctx.fillStyle = "rgba(60,35,10,0.5)";
    ctx.fillRect(0, i * 32 + 31, 128, 2);
  }
  for (let i = 0; i < 46; i++) {
    const y = Math.random() * 128;
    const x = Math.random() * 128;
    ctx.strokeStyle = `rgba(55,32,9,${0.12 + Math.random() * 0.18})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.bezierCurveTo(x + 12, y + 2, x + 22, y - 2, x + 34, y + 1);
    ctx.stroke();
  }
  ctx.strokeStyle = "#5b3a1a";
  ctx.lineWidth = 8;
  ctx.strokeRect(2, 2, 124, 124);
  for (const [x, y] of [[12, 12], [116, 12], [12, 116], [116, 116]]) {
    ctx.fillStyle = "#4b3a2a";
    ctx.beginPath();
    ctx.arc(x, y, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeRainbowTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  const colors = ["#ff5d8f", "#ff9f43", "#ffd166", "#4ade80", "#38bdf8", "#a78bfa"];
  const band = 256 / colors.length;
  colors.forEach((color, i) => {
    const grad = ctx.createLinearGradient(i * band, 0, (i + 1) * band, 0);
    grad.addColorStop(0, color);
    grad.addColorStop(1, colors[(i + 1) % colors.length]);
    ctx.fillStyle = grad;
    ctx.fillRect(i * band, 0, band + 1, 128);
  });
  // Twinkly white glints.
  for (let i = 0; i < 26; i++) {
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    ctx.fillRect(Math.random() * 256, Math.random() * 128, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeShadowTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  grad.addColorStop(0, "rgba(0,0,0,0.55)");
  grad.addColorStop(0.55, "rgba(0,0,0,0.28)");
  grad.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  return tex;
}

/* ---------------------------------------------------------------- geometry */

function mesh(
  geom: THREE.BufferGeometry,
  material: THREE.Material,
  position: [number, number, number] = [0, 0, 0]
): THREE.Mesh {
  const m = new THREE.Mesh(geom, material);
  m.position.set(...position);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function boneGroup(gold = false): THREE.Group {
  const g = new THREE.Group();
  const material = gold
    ? stdMat(0xffcf4a, { metalness: 0.85, roughness: 0.2, emissive: 0xb45309, emissiveIntensity: 0.5 })
    : stdMat(0xf6e7c8, { roughness: 0.52, metalness: 0.03 });
  const shaft = mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.68, 18), material, [0, 0, 0]);
  shaft.rotation.z = Math.PI / 2;
  g.add(shaft);
  const knobGeom = new THREE.SphereGeometry(0.17, 20, 16);
  knobGeom.scale(1.2, 1, 1.05);
  [-1, 1].forEach((sx) => {
    [-1, 1].forEach((sy) => {
      const knob = mesh(knobGeom, material);
      knob.position.set(sx * 0.34, sy * 0.13, 0);
      g.add(knob);
    });
  });
  g.rotation.set(0.18, -0.32, -0.28);
  return g;
}

function ballGroup(): THREE.Group {
  const g = new THREE.Group();
  const tex = makeTennisTexture();
  const ball = mesh(
    new THREE.SphereGeometry(0.46, 36, 26),
    stdMat(0xffffff, { map: tex, roughness: 0.72, metalness: 0.02 })
  );
  g.add(ball);
  g.rotation.set(0.15, 0.55, 0.18);
  return g;
}

function treatGroup(): THREE.Group {
  const g = new THREE.Group();
  const cookie = mesh(
    new THREE.CylinderGeometry(0.4, 0.42, 0.16, 28),
    stdMat(0xc98544, { roughness: 0.82 })
  );
  cookie.rotation.x = Math.PI / 2;
  g.add(cookie);
  const chipMat = stdMat(0x5b3213, { roughness: 0.9 });
  for (let i = 0; i < 7; i++) {
    const angle = (i / 7) * Math.PI * 2 + 0.4;
    const radius = 0.14 + (i % 3) * 0.07;
    const chip = mesh(new THREE.SphereGeometry(0.05, 10, 8), chipMat);
    chip.position.set(Math.cos(angle) * radius, Math.sin(angle) * radius, 0.085);
    g.add(chip);
  }
  // A smaller bitten edge.
  const bite = mesh(new THREE.SphereGeometry(0.09, 12, 10), stdMat(0x9b5a28, { roughness: 0.9 }));
  bite.position.set(0.34, 0.16, 0.06);
  g.add(bite);
  g.rotation.set(0.2, -0.25, 0.12);
  return g;
}

function starGroup(): THREE.Group {
  const shape = new THREE.Shape();
  const points = 10;
  for (let i = 0; i < points; i++) {
    const radius = i % 2 === 0 ? 0.52 : 0.23;
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: 0.16,
    bevelEnabled: true,
    bevelSize: 0.04,
    bevelThickness: 0.05,
    bevelSegments: 3,
  });
  geom.center();
  const star = mesh(
    geom,
    stdMat(0xffcf3f, { metalness: 0.65, roughness: 0.28, emissive: 0x8a5a00, emissiveIntensity: 0.25 })
  );
  const g = new THREE.Group();
  g.add(star);
  g.rotation.set(0.12, -0.35, 0.08);
  return g;
}

function gemGroup(): THREE.Group {
  const gem = mesh(
    new THREE.OctahedronGeometry(0.5, 0),
    stdMat(0x0ea5e9, {
      metalness: 0.25,
      roughness: 0.16,
      emissive: 0x0369a1,
      emissiveIntensity: 0.3,
      flatShading: true,
    })
  );
  gem.scale.set(1, 1.25, 1);
  const g = new THREE.Group();
  g.add(gem);
  // A smaller inner glint.
  const glint = mesh(
    new THREE.OctahedronGeometry(0.15, 0),
    new THREE.MeshBasicMaterial({ color: 0xe0f2fe })
  );
  glint.position.set(0.14, 0.2, 0.24);
  g.add(glint);
  g.rotation.set(0.2, 0.55, 0.12);
  return g;
}

function leafGroup(): THREE.Group {
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.58);
  shape.bezierCurveTo(0.46, -0.28, 0.44, 0.28, 0, 0.55);
  shape.bezierCurveTo(-0.44, 0.28, -0.46, -0.28, 0, -0.58);
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: 0.07,
    bevelEnabled: true,
    bevelSize: 0.025,
    bevelThickness: 0.025,
    bevelSegments: 2,
  });
  geom.center();
  const leaf = mesh(geom, stdMat(0x34a853, { roughness: 0.5, metalness: 0.04 }));
  const g = new THREE.Group();
  g.add(leaf);
  const stem = mesh(new THREE.CylinderGeometry(0.028, 0.035, 0.24, 8), stdMat(0x4b7a2a));
  stem.position.y = -0.55;
  stem.rotation.z = 0.2;
  g.add(stem);
  const vein = mesh(new THREE.BoxGeometry(0.018, 0.72, 0.02), stdMat(0x23703d));
  vein.position.z = 0.055;
  g.add(vein);
  g.rotation.set(0.12, 0.3, -0.16);
  return g;
}

function rocketGroup(): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = stdMat(0xe2e8f0, { metalness: 0.6, roughness: 0.3 });
  const redMat = stdMat(0xef4444, { metalness: 0.35, roughness: 0.4 });
  const body = mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.62, 20), bodyMat, [0, 0.02, 0]);
  g.add(body);
  const nose = mesh(new THREE.ConeGeometry(0.17, 0.3, 20), redMat, [0, 0.48, 0]);
  g.add(nose);
  const window = mesh(
    new THREE.SphereGeometry(0.085, 16, 12),
    stdMat(0x38bdf8, { metalness: 0.4, roughness: 0.15, emissive: 0x0284c7, emissiveIntensity: 0.4 }),
    [0, 0.14, 0.15]
  );
  g.add(window);
  const finGeom = new THREE.BoxGeometry(0.05, 0.28, 0.22);
  const finL = mesh(finGeom, redMat, [-0.22, -0.26, 0]);
  finL.rotation.z = 0.3;
  const finR = mesh(finGeom, redMat, [0.22, -0.26, 0]);
  finR.rotation.z = -0.3;
  const finB = mesh(finGeom, redMat, [0, -0.26, -0.2]);
  finB.rotation.x = -0.3;
  g.add(finL, finR, finB);
  const flame = mesh(
    new THREE.ConeGeometry(0.12, 0.32, 14),
    new THREE.MeshBasicMaterial({ color: 0xffb703 }),
    [0, -0.46, 0]
  );
  flame.rotation.x = Math.PI;
  g.add(flame);
  g.rotation.set(0.14, 0.35, 0.08);
  return g;
}

function bombGroup(): THREE.Group {
  const g = new THREE.Group();
  const bomb = mesh(
    new THREE.SphereGeometry(0.4, 26, 20),
    stdMat(0x27303d, { metalness: 0.5, roughness: 0.35 })
  );
  g.add(bomb);
  const shine = mesh(new THREE.SphereGeometry(0.1, 10, 8), new THREE.MeshBasicMaterial({ color: 0x93c5fd }));
  shine.position.set(-0.14, 0.16, 0.3);
  g.add(shine);
  const fuse = mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.3, 8), stdMat(0x8a5a2b, { roughness: 0.9 }), [0.1, 0.42, 0]);
  fuse.rotation.z = -0.5;
  g.add(fuse);
  const spark = mesh(
    new THREE.SphereGeometry(0.09, 12, 10),
    new THREE.MeshBasicMaterial({ color: 0xffd166 }),
    [0.2, 0.56, 0]
  );
  g.add(spark);
  g.rotation.set(0.1, -0.3, 0.05);
  return g;
}

function rainbowGroup(): THREE.Group {
  const tex = makeRainbowTexture();
  const ball = mesh(
    new THREE.SphereGeometry(0.44, 32, 24),
    stdMat(0xffffff, {
      map: tex,
      roughness: 0.22,
      metalness: 0.25,
      emissive: 0x3b0764,
      emissiveIntensity: 0.2,
    })
  );
  const g = new THREE.Group();
  g.add(ball);
  for (let i = 0; i < 4; i++) {
    const spark = mesh(
      new THREE.OctahedronGeometry(0.045),
      new THREE.MeshBasicMaterial({ color: 0xffffff }),
      [Math.cos(i * 2.1) * 0.56, Math.sin(i * 1.7) * 0.5, 0.18]
    );
    g.add(spark);
  }
  g.rotation.set(0.18, -0.3, 0.1);
  return g;
}

function propellerGroup(): THREE.Group {
  const g = new THREE.Group();
  const body = mesh(
    new THREE.SphereGeometry(0.25, 20, 16),
    stdMat(0x7dd3fc, { metalness: 0.3, roughness: 0.35 }),
    [0, 0, 0]
  );
  body.scale.set(1.15, 0.85, 1.5);
  g.add(body);
  const cockpit = mesh(
    new THREE.SphereGeometry(0.13, 16, 12),
    stdMat(0x1e293b, { metalness: 0.4, roughness: 0.15 }),
    [0, 0.1, 0.14]
  );
  g.add(cockpit);
  const boom = mesh(new THREE.BoxGeometry(0.07, 0.07, 0.55), stdMat(0x38bdf8), [0, 0.04, -0.5]);
  g.add(boom);
  const tail = mesh(new THREE.BoxGeometry(0.02, 0.2, 0.12), stdMat(0x0ea5e9), [0, 0.14, -0.68]);
  g.add(tail);
  const mast = mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.22, 8), stdMat(0x475569), [0, 0.33, 0]);
  g.add(mast);
  const hub = mesh(new THREE.SphereGeometry(0.06, 10, 8), stdMat(0x94a3b8), [0, 0.44, 0]);
  g.add(hub);
  const bladeGeom = new THREE.BoxGeometry(0.95, 0.035, 0.1);
  const bladeA = mesh(bladeGeom, stdMat(0x64748b), [0, 0.44, 0]);
  const bladeB = mesh(bladeGeom, stdMat(0x64748b), [0, 0.44, 0]);
  bladeB.rotation.y = Math.PI / 2;
  g.add(bladeA, bladeB);
  const skidGeom = new THREE.CylinderGeometry(0.025, 0.025, 0.52, 8);
  const skidL = mesh(skidGeom, stdMat(0x475569), [-0.2, -0.24, 0.02]);
  skidL.rotation.x = Math.PI / 2;
  const skidR = mesh(skidGeom, stdMat(0x475569), [0.2, -0.24, 0.02]);
  skidR.rotation.x = Math.PI / 2;
  g.add(skidL, skidR);
  g.rotation.set(0.22, -0.45, 0.06);
  return g;
}

function crateGroup(): THREE.Group {
  const g = new THREE.Group();
  const tex = makeWoodTexture();
  const box = mesh(
    new THREE.BoxGeometry(0.95, 0.95, 0.95),
    stdMat(0xffffff, { map: tex, roughness: 0.82, metalness: 0.04 })
  );
  g.add(box);
  const beamMat = stdMat(0x6b3f1d, { roughness: 0.9 });
  const beamGeom = new THREE.BoxGeometry(1.04, 0.1, 0.1);
  [
    [0, 0.5, 0.5, 0, 0],
    [0, -0.5, 0.5, 0, 0],
    [0, 0.5, -0.5, 0, 0],
    [0, -0.5, -0.5, 0, 0],
    [0.5, 0.5, 0, 0, Math.PI / 2],
    [0.5, -0.5, 0, 0, Math.PI / 2],
    [-0.5, 0.5, 0, 0, Math.PI / 2],
    [-0.5, -0.5, 0, 0, Math.PI / 2],
  ].forEach(([x, y, z, , ry]) => {
    const beam = mesh(beamGeom, beamMat, [x, y, z]);
    beam.rotation.y = ry;
    g.add(beam);
  });
  const nailMat = stdMat(0x2f2418, { metalness: 0.5, roughness: 0.5 });
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      const nail = mesh(new THREE.SphereGeometry(0.05, 8, 6), nailMat, [sx * 0.52, sy * 0.28, 0.52]);
      g.add(nail);
    }
  }
  g.rotation.set(0.18, -0.5, 0.04);
  return g;
}

function grassGroup(): THREE.Group {
  const g = new THREE.Group();
  // A tiny mound of earth, just enough to root the blades.
  const soil = mesh(
    new THREE.SphereGeometry(0.3, 18, 12),
    stdMat(0x5b3b1e, { roughness: 1 }),
    [0, -0.34, 0]
  );
  soil.scale.set(1.15, 0.28, 1.15);
  g.add(soil);
  const greens = [0x6ddb4f, 0x4caf50, 0x8bd94a, 0x2f9e44, 0x7ac74f, 0x46c26f];
  for (let i = 0; i < 13; i++) {
    const height = 0.55 + Math.random() * 0.45;
    const blade = mesh(
      new THREE.ConeGeometry(0.07 + Math.random() * 0.025, height, 8),
      stdMat(greens[i % greens.length], { roughness: 0.65, metalness: 0.02 })
    );
    const angle = (i / 13) * Math.PI * 2;
    const radius = 0.04 + (i % 4) * 0.055;
    blade.position.set(
      Math.cos(angle) * radius,
      -0.3 + height / 2,
      Math.sin(angle) * radius
    );
    blade.rotation.z = Math.cos(angle) * 0.38;
    blade.rotation.x = Math.sin(angle) * 0.38;
    blade.scale.set(1, 1, 0.55 + (i % 3) * 0.15);
    g.add(blade);
  }
  g.rotation.set(0.12, -0.3, 0);
  return g;
}

function iceGroup(): THREE.Group {
  const g = new THREE.Group();
  const slab = mesh(
    new THREE.BoxGeometry(1.02, 0.14, 1.02),
    new THREE.MeshPhysicalMaterial({
      color: 0xbfefff,
      transparent: true,
      opacity: 0.52,
      roughness: 0.08,
      metalness: 0.05,
      clearcoat: 1,
      clearcoatRoughness: 0.1,
    })
  );
  g.add(slab);
  const rimMat = stdMat(0xe0f7ff, { roughness: 0.2, metalness: 0.1 });
  const rimGeom = new THREE.BoxGeometry(1.04, 0.03, 0.05);
  [
    [0, 0.09, 0.51],
    [0, 0.09, -0.51],
  ].forEach(([x, y, z]) => {
    g.add(mesh(rimGeom, rimMat, [x, y, z]));
  });
  const rimSide = mesh(new THREE.BoxGeometry(0.05, 0.03, 1.04), rimMat, [0.51, 0.09, 0]);
  const rimSide2 = mesh(new THREE.BoxGeometry(0.05, 0.03, 1.04), rimMat, [-0.51, 0.09, 0]);
  g.add(rimSide, rimSide2);
  for (let i = 0; i < 6; i++) {
    const shard = mesh(
      new THREE.OctahedronGeometry(0.07 + Math.random() * 0.05),
      stdMat(0xe0f7ff, { roughness: 0.15, metalness: 0.1 }),
      [Math.random() * 0.7 - 0.35, 0.1, Math.random() * 0.7 - 0.35]
    );
    g.add(shard);
  }
  const crackMat = stdMat(0xffffff, { roughness: 0.3 });
  for (let i = 0; i < 3; i++) {
    const crack = mesh(new THREE.BoxGeometry(0.4 + Math.random() * 0.2, 0.012, 0.02), crackMat, [
      -0.2 + i * 0.2,
      0.085,
      -0.25 + i * 0.24,
    ]);
    crack.rotation.y = i * 0.8;
    g.add(crack);
  }
  return g;
}

function chainGroup(): THREE.Group {
  const g = new THREE.Group();
  const metal = stdMat(0x9aa6b2, { metalness: 0.85, roughness: 0.3 });
  for (let i = 0; i < 3; i++) {
    const link = mesh(new THREE.TorusGeometry(0.19, 0.05, 10, 28), metal);
    link.position.set((i - 1) * 0.22, i % 2 === 0 ? -0.08 : 0.12, 0);
    link.rotation.y = i % 2 === 0 ? 0 : Math.PI / 2;
    link.rotation.z = 0.3;
    g.add(link);
  }
  g.rotation.set(0.1, -0.25, 0);
  return g;
}

/* --------------------------------------------------------------- rendering */

function buildItem(id: GardenSpriteId): THREE.Group {
  switch (id) {
    case "bone":
      return boneGroup(false);
    case "goldenBone":
      return boneGroup(true);
    case "ball":
      return ballGroup();
    case "treat":
      return treatGroup();
    case "star":
      return starGroup();
    case "gem":
      return gemGroup();
    case "leaf":
      return leafGroup();
    case "rocket":
      return rocketGroup();
    case "bomb":
      return bombGroup();
    case "rainbow":
      return rainbowGroup();
    case "propeller":
      return propellerGroup();
    case "crate":
      return crateGroup();
    case "grass":
      return grassGroup();
    case "ice":
      return iceGroup();
    case "chain":
      return chainGroup();
  }
}

const OVERLAYS = new Set<GardenSpriteId>(["grass", "ice", "chain"]);

function buildScene(id: GardenSpriteId): { scene: THREE.Scene; camera: THREE.PerspectiveCamera } {
  const scene = new THREE.Scene();
  const item = buildItem(id);
  scene.add(item);

  // Auto-frame the item so every sprite has a consistent visual weight.
  const box = new THREE.Box3().setFromObject(item);
  const sphere = box.getBoundingSphere(new THREE.Sphere());
  const center = sphere.center.clone();
  const radius = Math.max(0.3, sphere.radius);
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);
  const dir = new THREE.Vector3(0.55, 0.8, 1.15).normalize();
  const distance = (radius / Math.sin((32 * Math.PI) / 360)) * 0.9;
  camera.position.copy(center).addScaledVector(dir, distance);
  camera.lookAt(center);

  // Lights.
  scene.add(new THREE.HemisphereLight(0xffffff, 0x6b5a3a, 0.8));
  const key = new THREE.DirectionalLight(0xfff4e0, 2.0);
  key.position.set(3.2, 5.5, 4.5);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xdff3ff, 0.8);
  rim.position.set(-3.5, 3, -3.5);
  scene.add(rim);
  const fill = new THREE.PointLight(0xffd98a, 10, 8);
  fill.position.set(-2, 2.4, 3);
  scene.add(fill);

  // Soft contact shadow for solid objects (not flat overlays).
  if (!OVERLAYS.has(id)) {
    const shadowTex = makeShadowTexture();
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(radius * 3.2, radius * 3.2),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.set(center.x, center.y - radius * 0.92, center.z);
    scene.add(shadow);
  }

  return { scene, camera };
}

function disposeScene(scene: THREE.Scene) {
  scene.traverse((obj) => {
    const m = obj as THREE.Mesh;
    if (m.geometry) m.geometry.dispose();
    const materials = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
    materials.forEach((material) => {
      const std = material as THREE.MeshStandardMaterial;
      std.map?.dispose();
      std.normalMap?.dispose();
      std.emissiveMap?.dispose();
      material.dispose();
    });
  });
  scene.clear();
}

async function renderSprite(id: GardenSpriteId): Promise<string> {
  if (renderBroken) throw new Error("3D item sprites are unavailable");
  const r = getRenderer();
  const { scene, camera } = buildScene(id);
  await new Promise((resolve) => setTimeout(resolve, 0));
  r.render(scene, camera);
  const url = r.domElement.toDataURL("image/png");
  disposeScene(scene);
  return url;
}

export function getCachedGardenSprite(id: GardenSpriteId): string | undefined {
  return cache.get(id);
}

export function getGardenSprite(id: GardenSpriteId): Promise<string> {
  const cached = cache.get(id);
  if (cached) return Promise.resolve(cached);
  const inFlight = pending.get(id);
  if (inFlight) return inFlight;
  const task = queue
    .then(() => renderSprite(id))
    .then((url) => {
      cache.set(id, url);
      return url;
    })
    .catch((error) => {
      renderBroken = true;
      throw error;
    })
    .finally(() => {
      pending.delete(id);
    });
  pending.set(id, task);
  queue = task.catch(() => undefined);
  return task;
}

/** Warms the cache for every board sprite. */
export function preloadGardenSprites(): Promise<unknown> {
  return Promise.allSettled(ALL_SPRITES.map((id) => getGardenSprite(id)));
}
