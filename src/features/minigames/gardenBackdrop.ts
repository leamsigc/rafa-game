import * as THREE from "three";

/**
 * Garden Match backdrop.
 *
 * A calm 3D garden rendered once per orientation: grass, a leafy tree,
 * scattered flowers and a plate of cookies. No dogs, people or other
 * characters — just scenery for the puzzle board to sit in.
 */

type Orientation = "landscape" | "portrait";

interface BackdropSize {
  w: number;
  h: number;
}

const SIZES: Record<Orientation, BackdropSize> = {
  landscape: { w: 1440, h: 900 },
  portrait: { w: 960, h: 1400 },
};

const cache = new Map<Orientation, string>();
const pending = new Map<Orientation, Promise<string>>();
let queue: Promise<unknown> = Promise.resolve();

function makeSkyTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, "#7ec8f0");
  grad.addColorStop(0.45, "#bfe6f5");
  grad.addColorStop(0.72, "#e9f5d8");
  grad.addColorStop(1, "#f7f0cf");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 512);

  // Soft warm sun glow, no hard disc.
  const sun = ctx.createRadialGradient(790, 120, 10, 790, 120, 170);
  sun.addColorStop(0, "rgba(255,249,210,0.95)");
  sun.addColorStop(0.35, "rgba(255,241,176,0.5)");
  sun.addColorStop(1, "rgba(255,241,176,0)");
  ctx.fillStyle = sun;
  ctx.fillRect(620, 0, 360, 320);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeGrassTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#5fa84b";
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2600; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const shade = Math.random();
    ctx.strokeStyle =
      shade < 0.33 ? "rgba(42,112,40,0.55)" : shade < 0.66 ? "rgba(120,190,80,0.5)" : "rgba(80,150,55,0.45)";
    ctx.lineWidth = 1 + Math.random();
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (Math.random() - 0.5) * 4, y - 3 - Math.random() * 6);
    ctx.stroke();
  }
  // Soft mown stripes so the field has depth.
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.035)" : "rgba(0,50,0,0.045)";
    ctx.fillRect(0, i * 64, 512, 32);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(18, 18);
  return tex;
}

function mat(color: number, opts: THREE.MeshStandardMaterialParameters = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.8, metalness: 0.02, ...opts });
}

function mesh(
  geom: THREE.BufferGeometry,
  material: THREE.Material,
  x = 0,
  y = 0,
  z = 0
): THREE.Mesh {
  const m = new THREE.Mesh(geom, material);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function addTree(scene: THREE.Scene, x: number, z: number, scale: number) {
  const g = new THREE.Group();
  const trunkMat = mat(0x7a4a2b, { roughness: 0.95 });
  const trunk = mesh(new THREE.CylinderGeometry(0.42 * scale, 0.72 * scale, 5.2 * scale, 12), trunkMat, 0, 2.6 * scale, 0);
  g.add(trunk);

  // A couple of chunky branches.
  const branchA = mesh(new THREE.CylinderGeometry(0.18 * scale, 0.3 * scale, 2.2 * scale, 8), trunkMat, -1.0 * scale, 4.2 * scale, 0.1 * scale);
  branchA.rotation.z = 0.75;
  branchA.rotation.x = 0.15;
  g.add(branchA);
  const branchB = mesh(new THREE.CylinderGeometry(0.16 * scale, 0.26 * scale, 2.0 * scale, 8), trunkMat, 1.0 * scale, 4.5 * scale, -0.1 * scale);
  branchB.rotation.z = -0.7;
  branchB.rotation.x = -0.1;
  g.add(branchB);

  const leafColors = [0x3f7d3a, 0x4f9a4a, 0x2f6b34, 0x5cae50, 0x3c8c3f];
  const blobs: [number, number, number, number][] = [
    [0, 6.6, 0, 2.4],
    [-1.9, 5.9, 0.3, 1.8],
    [1.9, 6.1, -0.2, 1.9],
    [-0.9, 7.7, -0.4, 1.8],
    [1.0, 7.5, 0.4, 1.7],
    [0.2, 5.6, 1.3, 1.5],
    [-0.1, 5.8, -1.4, 1.4],
  ];
  blobs.forEach(([bx, by, bz, radius], i) => {
    const foliage = mesh(
      new THREE.IcosahedronGeometry(radius * scale, 1),
      mat(leafColors[i % leafColors.length], { roughness: 0.9, flatShading: true }),
      bx * scale,
      by * scale,
      bz * scale
    );
    foliage.scale.set(1.05, 0.92, 1.0);
    g.add(foliage);
  });

  g.position.set(x, 0, z);
  scene.add(g);
}

function addFlowers(scene: THREE.Scene, x: number, z: number, count: number, spread: number) {
  const petalColors = [0xff8fab, 0xffffff, 0xffd166, 0xb388ff, 0xff6f91, 0xf9c74f];
  const stemMat = mat(0x3d8f3a, { roughness: 0.9 });
  const leafMat = mat(0x4aa443, { roughness: 0.9 });
  for (let i = 0; i < count; i++) {
    const fx = x + (Math.random() - 0.5) * spread;
    const fz = z + (Math.random() - 0.5) * spread;
    const scale = 1.15 + Math.random() * 0.65;
    const height = (0.7 + Math.random() * 0.4) * scale;
    const group = new THREE.Group();

    const stem = mesh(new THREE.CylinderGeometry(0.026, 0.036, height, 6), stemMat, 0, height / 2, 0);
    group.add(stem);

    const leaf = mesh(new THREE.SphereGeometry(0.12, 8, 6), leafMat, 0.13, height * 0.38, 0);
    leaf.scale.set(1.7, 0.35, 0.9);
    leaf.rotation.z = -0.4;
    group.add(leaf);
    const leaf2 = leaf.clone();
    leaf2.position.x = -0.13;
    leaf2.rotation.z = 0.4;
    group.add(leaf2);

    const head = new THREE.Group();
    head.position.y = height;
    const color = petalColors[Math.floor(Math.random() * petalColors.length)];
    const petalMat = mat(color, { roughness: 0.55 });
    for (let p = 0; p < 5; p++) {
      const angle = (p / 5) * Math.PI * 2;
      const petal = mesh(
        new THREE.SphereGeometry(0.15, 10, 8),
        petalMat,
        Math.cos(angle) * 0.17,
        0,
        Math.sin(angle) * 0.17
      );
      petal.scale.set(0.95, 0.32, 1.65);
      petal.rotation.y = -angle;
      head.add(petal);
    }
    head.add(mesh(new THREE.SphereGeometry(0.1, 10, 8), mat(0xffcf3f, { roughness: 0.6 }), 0, 0.045, 0));
    group.add(head);

    group.position.set(fx, 0, fz);
    group.rotation.y = Math.random() * Math.PI * 2;
    scene.add(group);
  }
}

function addGrassTufts(scene: THREE.Scene, x: number, z: number, count: number, spread: number) {
  const colors = [0x5cae50, 0x4c9a45, 0x6fbf5a, 0x3e8638];
  for (let i = 0; i < count; i++) {
    const gx = x + (Math.random() - 0.5) * spread;
    const gz = z + (Math.random() - 0.5) * spread;
    const blades = 3 + Math.floor(Math.random() * 4);
    for (let b = 0; b < blades; b++) {
      const h = 0.28 + Math.random() * 0.32;
      const blade = mesh(
        new THREE.ConeGeometry(0.035, h, 5),
        mat(colors[Math.floor(Math.random() * colors.length)], { roughness: 0.9 }),
        gx + (Math.random() - 0.5) * 0.24,
        h / 2,
        gz + (Math.random() - 0.5) * 0.24
      );
      blade.rotation.z = (Math.random() - 0.5) * 0.6;
      blade.rotation.x = (Math.random() - 0.5) * 0.6;
      scene.add(blade);
    }
  }
}

function addCookiesPlate(scene: THREE.Scene, x: number, z: number, scale: number) {
  const g = new THREE.Group();
  const plateMat = mat(0xf7f2e8, { roughness: 0.35, metalness: 0.05 });
  const plate = mesh(new THREE.CylinderGeometry(1.25 * scale, 1.4 * scale, 0.12 * scale, 40), plateMat, 0, 0.06 * scale, 0);
  g.add(plate);
  const rim = mesh(new THREE.TorusGeometry(1.32 * scale, 0.07 * scale, 10, 48), mat(0xe6ddcc, { roughness: 0.4 }), 0, 0.13 * scale, 0);
  rim.rotation.x = Math.PI / 2;
  g.add(rim);
  const inner = mesh(new THREE.CylinderGeometry(0.9 * scale, 0.9 * scale, 0.03 * scale, 32), mat(0xfffaf0, { roughness: 0.5 }), 0, 0.125 * scale, 0);
  g.add(inner);

  const cookieMat = mat(0xc98544, { roughness: 0.85 });
  const chipMat = mat(0x5b3213, { roughness: 0.9 });
  const cookieSpots: [number, number, number][] = [
    [-0.5, -0.3, 0.34],
    [0.4, -0.45, 0.3],
    [0.55, 0.25, 0.32],
    [-0.35, 0.45, 0.29],
    [-0.02, 0.02, 0.36],
  ];
  cookieSpots.forEach(([cx, cz, radius], i) => {
    const cookie = new THREE.Group();
    const body = mesh(new THREE.CylinderGeometry(radius * scale, radius * scale * 1.02, 0.09 * scale, 22), cookieMat, 0, 0, 0);
    cookie.add(body);
    for (let c = 0; c < 5; c++) {
      const angle = (c / 5) * Math.PI * 2 + i;
      const chip = mesh(
        new THREE.SphereGeometry(0.035 * scale, 8, 6),
        chipMat,
        Math.cos(angle) * radius * scale * 0.55,
        0.055 * scale,
        Math.sin(angle) * radius * scale * 0.55
      );
      cookie.add(chip);
    }
    cookie.position.set(cx * scale, 0.18 * scale, cz * scale);
    cookie.rotation.y = Math.random() * Math.PI;
    g.add(cookie);
  });

  // A few stray crumbs on the plate.
  for (let i = 0; i < 7; i++) {
    const crumb = mesh(
      new THREE.SphereGeometry(0.025 * scale, 6, 5),
      cookieMat,
      (Math.random() - 0.5) * 1.8 * scale,
      0.15 * scale,
      (Math.random() - 0.5) * 1.4 * scale
    );
    g.add(crumb);
  }

  g.position.set(x, 0.05, z);
  g.rotation.y = -0.35;
  scene.add(g);
}

function buildScene(portrait: boolean): { scene: THREE.Scene; camera: THREE.PerspectiveCamera } {
  const size = SIZES[portrait ? "portrait" : "landscape"];
  const scene = new THREE.Scene();
  const sky = makeSkyTexture();
  scene.background = sky;
  scene.fog = new THREE.Fog(0xdfead0, 22, 62);

  const camera = new THREE.PerspectiveCamera(portrait ? 52 : 46, size.w / size.h, 0.1, 160);
  if (portrait) {
    camera.position.set(0, 4.6, 14.5);
    camera.lookAt(0, 2.1, 0);
  } else {
    camera.position.set(0, 4.4, 13.5);
    camera.lookAt(0, 2.2, 0);
  }

  // Ground.
  const ground = mesh(
    new THREE.PlaneGeometry(90, 90),
    new THREE.MeshStandardMaterial({ map: makeGrassTexture(), roughness: 1, metalness: 0 }),
    0,
    0,
    0
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  ground.castShadow = false;
  scene.add(ground);

  // Warm daylight.
  scene.add(new THREE.HemisphereLight(0xfff5dd, 0x4f7a3a, 0.9));
  const sun = new THREE.DirectionalLight(0xfff1cf, 2.3);
  sun.position.set(9, 14, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -14;
  sun.shadow.camera.right = 14;
  sun.shadow.camera.top = 16;
  sun.shadow.camera.bottom = -6;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 45;
  scene.add(sun);
  const fill = new THREE.PointLight(0xffe4b0, 10, 40);
  fill.position.set(-6, 5, 6);
  scene.add(fill);

  if (portrait) {
    addTree(scene, -3.7, -5.0, 1.12);
    addFlowers(scene, -2.6, 4.4, 14, 2.8);
    addFlowers(scene, -1.1, 6.5, 10, 2.2);
    addFlowers(scene, -0.4, 7.0, 8, 3.0);
    addGrassTufts(scene, 0, 6.4, 24, 8);
    addCookiesPlate(scene, 1.9, 5.5, 0.95);
  } else {
    addTree(scene, -6.3, -5.0, 1.22);
    addFlowers(scene, -5.0, 3.8, 18, 3.2);
    addFlowers(scene, 5.8, 5.6, 10, 1.8);
    addFlowers(scene, 1.0, 6.4, 11, 3.2);
    addGrassTufts(scene, 0, 5.8, 32, 17);
    addCookiesPlate(scene, 3.4, 3.1, 1.18);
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

async function renderBackdrop(portrait: boolean): Promise<string> {
  const orientation: Orientation = portrait ? "portrait" : "landscape";
  const size = SIZES[orientation];
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(size.w, size.h, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const { scene, camera } = buildScene(portrait);
  await new Promise((resolve) => setTimeout(resolve, 0));
  renderer.render(scene, camera);
  const url = renderer.domElement.toDataURL("image/jpeg", 0.88);
  const background = scene.background;
  disposeScene(scene);
  if (background instanceof THREE.Texture) background.dispose();
  renderer.dispose();
  return url;
}

export function isPortraitViewport(): boolean {
  return window.innerWidth < 720 || window.innerHeight > window.innerWidth * 1.08;
}

export function getCachedGardenBackdrop(portrait: boolean): string | undefined {
  return cache.get(portrait ? "portrait" : "landscape");
}

export function getGardenBackdrop(portrait: boolean): Promise<string> {
  const orientation: Orientation = portrait ? "portrait" : "landscape";
  const cached = cache.get(orientation);
  if (cached) return Promise.resolve(cached);
  const inFlight = pending.get(orientation);
  if (inFlight) return inFlight;

  const task = queue
    .then(() => renderBackdrop(portrait))
    .then((url) => {
      cache.set(orientation, url);
      return url;
    })
    .finally(() => pending.delete(orientation));

  pending.set(orientation, task);
  queue = task.catch(() => undefined);
  return task;
}
