import * as THREE from "three";
import { Dog3D } from "../dog3d/DogModel";
import { THEME_STYLE, type HappyCard } from "./cardCatalog";

/**
 * Card art renderer.
 *
 * Every Happy Card image is a real 3D scene built with Three.js and the same
 * procedural Dog3D model used in the game world — no AI image generation. The
 * scene is rendered offscreen to a canvas and cached as a data URL so the grid
 * stays smooth while scrolling.
 */

const ART_W = 320;
const ART_H = 400;

let renderer: THREE.WebGLRenderer | null = null;
let renderFailed = false;

const cache = new Map<number, string>();
const pending = new Map<number, Promise<string>>();
let queue: Promise<unknown> = Promise.resolve();

/** Tiny deterministic RNG so a card always renders the same prop layout. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeRenderer(): THREE.WebGLRenderer {
  const canvas = document.createElement("canvas");
  const r = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    preserveDrawingBuffer: true,
    powerPreference: "low-power",
  });
  r.setPixelRatio(1);
  r.setSize(ART_W, ART_H, false);
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.toneMappingExposure = 1.08;
  r.shadowMap.enabled = true;
  r.shadowMap.type = THREE.PCFSoftShadowMap;
  return r;
}

function buildScene(card: HappyCard): { scene: THREE.Scene; camera: THREE.Camera } {
  const style = THEME_STYLE[card.theme];
  const rand = mulberry32(card.id * 7919 + 13);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(style.sky);
  if (card.theme !== "space") scene.fog = new THREE.Fog(style.sky, 10, 22);

  const mat = (color: number, opts: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0.05, ...opts });

  const add = (geom: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number, cast = true) => {
    const mesh = new THREE.Mesh(geom, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    scene.add(mesh);
    return mesh;
  };

  // ---- Ground ----
  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(16, 48),
    new THREE.MeshStandardMaterial({ color: style.ground, roughness: 0.95, metalness: 0.02 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // A soft spotlight-style backdrop disc behind the dog, like a studio card.
  const halo = new THREE.Mesh(
    new THREE.CircleGeometry(4.4, 48),
    new THREE.MeshBasicMaterial({ color: style.accent, transparent: true, opacity: card.theme === "space" ? 0.16 : 0.22 })
  );
  halo.position.set(0, 1.6, 9);
  scene.add(halo);

  // ---- Theme props ----
  const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x28323f, roughness: 0.8 });

  const tree = (x: number, z: number, scale = 1) => {
    const trunk = add(new THREE.CylinderGeometry(0.09 * scale, 0.13 * scale, 1.1 * scale, 8), mat(0x7a4b2a), x, 0.55 * scale, z);
    const leaves = add(new THREE.ConeGeometry(0.55 * scale, 1.35 * scale, 10), mat(0x3f7d3a), x, 1.5 * scale, z);
    trunk.castShadow = true;
    leaves.castShadow = true;
  };

  const cloud = (x: number, y: number, z: number, scale = 1) => {
    const g = new THREE.Group();
    for (let i = 0; i < 3; i++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.42 * scale, 10, 10), cloudMat);
      puff.position.set((i - 1) * 0.42 * scale, Math.abs(i - 1) * 0.08 * scale, 0);
      g.add(puff);
    }
    g.position.set(x, y, z);
    scene.add(g);
  };

  switch (card.theme) {
    case "meadow": {
      tree(-3.1, 5.2, 1.1);
      tree(3.4, 6.2, 1.3);
      tree(4.2, 3.2, 0.8);
      cloud(-3.6, 4.5, 7, 1.1);
      cloud(3.2, 5.1, 8, 0.8);
      // Wildflowers
      for (let i = 0; i < 12; i++) {
        const x = (rand() - 0.5) * 7;
        const z = 1.6 + rand() * 4.5;
        add(new THREE.SphereGeometry(0.07, 6, 6), mat(rand() > 0.5 ? 0xffe066 : 0xff8fab), x, 0.08, z, false);
      }
      break;
    }
    case "beach": {
      const sun = add(new THREE.SphereGeometry(1.1, 20, 20), new THREE.MeshBasicMaterial({ color: 0xfff2a8 }), -3.4, 4.4, 8.4, false);
      sun.scale.setScalar(1);
      cloud(3.1, 4.9, 7.6, 1);
      // Beach ball
      const ball = add(new THREE.SphereGeometry(0.42, 18, 18), mat(0xff5d5d), 2.6, 0.42, 3.2);
      ball.rotation.z = 0.4;
      add(new THREE.TorusGeometry(0.43, 0.05, 8, 24), mat(0xffffff), 2.6, 0.42, 3.2).rotation.x = Math.PI / 2;
      // Shells
      for (let i = 0; i < 7; i++) {
        const shell = add(
          new THREE.ConeGeometry(0.11, 0.16, 7),
          mat(i % 2 ? 0xffd6c9 : 0xfff1e6),
          (rand() - 0.5) * 6,
          0.08,
          2 + rand() * 4
        );
        shell.rotation.x = Math.PI / 2.4;
      }
      break;
    }
    case "sunset": {
      // Layered hills
      const hill1 = add(new THREE.SphereGeometry(3.2, 24, 16), mat(0x7a3f2a), -2.8, -1.9, 7.5, false);
      hill1.scale.set(1.6, 0.75, 1);
      const hill2 = add(new THREE.SphereGeometry(2.7, 24, 16), mat(0x94513a), 3.2, -1.7, 8.2, false);
      hill2.scale.set(1.5, 0.7, 1);
      const sun = add(new THREE.SphereGeometry(1.3, 24, 24), new THREE.MeshBasicMaterial({ color: 0xffe08a }), 0.4, 2.8, 9.4, false);
      sun.scale.setScalar(1);
      // Birds
      for (let i = 0; i < 4; i++) {
        const bird = add(new THREE.BoxGeometry(0.28, 0.035, 0.06), darkMat, -2 + i * 1.1, 3.6 + (i % 2) * 0.4, 8.2, false);
        bird.rotation.z = i % 2 ? 0.35 : -0.35;
      }
      break;
    }
    case "snow": {
      tree(-3.2, 2.6, 1);
      tree(3.3, 3.4, 1.2);
      tree(-2.4, 4.6, 0.8);
      // Snow caps
      for (let i = 0; i < 16; i++) {
        add(new THREE.SphereGeometry(0.05 + rand() * 0.05, 6, 6), mat(0xffffff), (rand() - 0.5) * 8, 0.6 + rand() * 3.4, 1 + rand() * 5, false);
      }
      const snowman = new THREE.Group();
      const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 16), mat(0xffffff, { roughness: 0.9 }));
      b1.position.y = 0.34;
      const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 16), mat(0xffffff, { roughness: 0.9 }));
      b2.position.y = 0.76;
      snowman.add(b1, b2);
      snowman.position.set(2.9, 0, 2.4);
      scene.add(snowman);
      break;
    }
    case "space": {
      // Stars
      for (let i = 0; i < 70; i++) {
        add(
          new THREE.SphereGeometry(0.02 + rand() * 0.03, 4, 4),
          new THREE.MeshBasicMaterial({ color: i % 4 === 0 ? style.accent : 0xffffff }),
          (rand() - 0.5) * 14,
          1 + rand() * 6,
          6 + rand() * 6,
          false
        );
      }
      // Ringed planet
      const planet = add(new THREE.SphereGeometry(1.25, 24, 24), mat(0x8b7bd8, { emissive: 0x3b2d7a, emissiveIntensity: 0.4 }), -3.4, 3.4, 8.6, false);
      planet.rotation.z = 0.3;
      const ring = add(new THREE.TorusGeometry(1.8, 0.09, 8, 48), mat(0xd9c8ff), -3.4, 3.4, 8.6, false);
      ring.rotation.set(1.15, 0.2, 0.35);
      // Little moon
      add(new THREE.SphereGeometry(0.36, 16, 16), mat(0xb9b3c9), 3.2, 2.2, 7.4, false);
      break;
    }
    case "candy": {
      cloud(-3.4, 4.3, 7, 1.15);
      cloud(2.9, 5, 8, 0.9);
      const lollipop = (x: number, z: number, color: number, scale = 1) => {
        add(new THREE.CylinderGeometry(0.035, 0.035, 1.15 * scale, 8), mat(0xffffff), x, 0.57 * scale, z, false);
        add(new THREE.SphereGeometry(0.3 * scale, 16, 16), mat(color, { roughness: 0.35, metalness: 0.1 }), x, 1.2 * scale, z, false);
      };
      lollipop(-2.9, 2.6, 0xff5d8f, 1.1);
      lollipop(-2.1, 3.6, 0x8b5cf6, 0.85);
      lollipop(3.1, 2.8, 0x22c55e, 1.05);
      // Gumdrops
      for (let i = 0; i < 5; i++) {
        add(
          new THREE.ConeGeometry(0.16, 0.24, 12),
          mat([0xffd166, 0xff8fab, 0x9b5de5, 0x76c893][i % 4], { roughness: 0.3 }),
          (rand() - 0.5) * 4.5,
          0.12,
          2.2 + rand() * 3.6
        );
      }
      break;
    }
    case "forest": {
      tree(-3.3, 2.2, 1.2);
      tree(3.4, 2.9, 1.35);
      tree(-2.6, 4.8, 0.9);
      tree(4.1, 5.2, 1);
      // Mushrooms
      for (let i = 0; i < 4; i++) {
        const x = (rand() - 0.5) * 5.5;
        const z = 2 + rand() * 3.8;
        add(new THREE.CylinderGeometry(0.06, 0.08, 0.22, 8), mat(0xf5e6c8), x, 0.11, z, false);
        add(new THREE.SphereGeometry(0.16, 12, 8), mat(0xe63946), x, 0.26, z, false).scale.y = 0.6;
      }
      break;
    }
    case "city": {
      // Skyline
      for (let i = 0; i < 6; i++) {
        const h = 1.6 + rand() * 2.6;
        const x = -4.6 + i * 1.9;
        const b = add(new THREE.BoxGeometry(1.25, h, 1.2), mat(i % 2 ? 0x475569 : 0x334155), x, h / 2, 8, false);
        b.castShadow = false;
        // Lit windows
        for (let w = 0; w < 3; w++) {
          add(
            new THREE.BoxGeometry(0.13, 0.18, 0.04),
            new THREE.MeshBasicMaterial({ color: 0xffd166 }),
            x + (rand() - 0.5) * 0.7,
            0.5 + rand() * (h - 0.8),
            7.38,
            false
          );
        }
      }
      // Street lamp
      add(new THREE.CylinderGeometry(0.04, 0.05, 2.4, 8), darkMat, 2.9, 1.2, 2.6);
      add(new THREE.SphereGeometry(0.18, 12, 12), new THREE.MeshBasicMaterial({ color: 0xffe08a }), 2.9, 2.45, 2.6, false);
      break;
    }
    case "rainbow": {
      cloud(-3.2, 4.2, 7.4, 1.2);
      cloud(3.2, 4.2, 7.4, 1.2);
      const colors = [0xff595e, 0xffca3a, 0x8ac926, 0x1982c4, 0x6a4c93];
      colors.forEach((color, i) => {
        const arc = add(
          new THREE.TorusGeometry(3.1 + i * 0.16, 0.1, 8, 48, Math.PI),
          new THREE.MeshBasicMaterial({ color }),
          0,
          1.3,
          9.4,
          false
        );
        arc.rotation.z = 0;
      });
      // Hearts on the ground
      for (let i = 0; i < 5; i++) {
        const x = (rand() - 0.5) * 5;
        const z = 2.2 + rand() * 3.4;
        const heart = add(new THREE.OctahedronGeometry(0.12), mat(0xff7eb6), x, 0.12, z, false);
        heart.scale.set(1, 1.4, 1);
      }
      break;
    }
    case "cozy": {
      // Warm rug
      const rug = add(new THREE.CircleGeometry(2.6, 40), mat(0x9f5f4a, { roughness: 1 }), 0, 0.02, 2.2, false);
      rug.rotation.x = -Math.PI / 2;
      // Back wall + window
      add(new THREE.BoxGeometry(10, 6, 0.2), mat(0x5a3b2e), 0, 3, 9, false);
      add(new THREE.BoxGeometry(2.1, 1.5, 0.12), mat(0x1e293b, { emissive: 0x1d4ed8, emissiveIntensity: 0.25 }), -2.4, 3.1, 8.8, false);
      // Lamp
      add(new THREE.CylinderGeometry(0.05, 0.07, 1.9, 8), mat(0x3f2a20), 2.8, 0.95, 3.4);
      add(new THREE.ConeGeometry(0.45, 0.5, 16), mat(0xf4a261, { emissive: 0xffb703, emissiveIntensity: 0.5 }), 2.8, 2.05, 3.4, false);
      // Cushions
      add(new THREE.BoxGeometry(0.7, 0.34, 0.7), mat(0xd97757), -2.4, 0.17, 2.2);
      add(new THREE.BoxGeometry(0.6, 0.3, 0.6), mat(0x8f9e6a), 2.4, 0.15, 2);
      break;
    }
  }

  // ---- Lighting ----
  const hemi = new THREE.HemisphereLight(0xffffff, style.ground, card.theme === "space" ? 0.85 : 1.15);
  scene.add(hemi);

  const key = new THREE.DirectionalLight(0xfff4e0, card.theme === "space" ? 2.6 : 2.4);
  key.position.set(3.2, 6.5, -5.2);
  key.castShadow = true;
  key.shadow.mapSize.set(512, 512);
  key.shadow.camera.left = -6;
  key.shadow.camera.right = 6;
  key.shadow.camera.top = 8;
  key.shadow.camera.bottom = -2;
  key.shadow.camera.near = 0.5;
  key.shadow.camera.far = 20;
  scene.add(key);

  const fill = new THREE.PointLight(style.accent, card.theme === "space" ? 1.6 : 1.1, 16);
  fill.position.set(-3.4, 2.6, 2.4);
  scene.add(fill);

  const rim = new THREE.DirectionalLight(style.sparkle, 1.1);
  rim.position.set(-2, 4, 7);
  scene.add(rim);

  // ---- Dog ----
  const dog = new Dog3D(card.breed, card.collar);
  dog.group.rotation.y =
    Math.PI + (card.variant === 0 ? 0.30 : -0.30); // face the camera (+Z is the dog's front)
  dog.group.scale.setScalar(1.08);
  dog.setAction(card.pose);
  dog.update(0.28, 1.35);
  dog.update(0.12, 1.62);
  dog.group.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    }
  });
  scene.add(dog.group);

  // ---- Sparkles for the ten holo cards ----
  if (card.sparkly) {
    const sparkleMat = new THREE.MeshBasicMaterial({ color: style.sparkle, transparent: true, opacity: 0.95 });
    for (let i = 0; i < 18; i++) {
      const angle = (i / 18) * Math.PI * 2 + rand() * 0.25;
      const radius = 1.15 + rand() * 1.25;
      const s = 0.05 + rand() * 0.085;
      const star = add(
        new THREE.OctahedronGeometry(s),
        sparkleMat,
        Math.cos(angle) * radius,
        0.45 + rand() * 2.5,
        Math.sin(angle) * radius * 0.6 + 0.6,
        false
      );
      star.scale.set(1, 1.6, 1);
      star.rotation.set(rand() * 3, rand() * 3, rand() * 3);
    }
    // Holographic halo behind the pup
    const haloRing = add(new THREE.TorusGeometry(1.55, 0.035, 8, 64), sparkleMat, 0, 1.25, 1.2, false);
    haloRing.rotation.x = 0.1;
  }

  // Camera angles: two distinct compositions per theme, all facing the dog.
  const camera = new THREE.PerspectiveCamera(36, ART_W / ART_H, 0.1, 60);
  if (card.variant === 0) {
    camera.position.set(2.4, 2.45, -6.9);
    camera.lookAt(0, 1.08, 0);
  } else {
    camera.position.set(-2.2, 2.0, -6.5);
    camera.lookAt(0, 1.1, 0);
  }

  return { scene, camera };
}

function disposeScene(scene: THREE.Scene) {
  scene.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    const materials = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : [];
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

async function renderCard(card: HappyCard): Promise<string> {
  if (renderFailed) throw new Error("3D card art is unavailable in this browser");
  renderer = renderer ?? makeRenderer();
  const { scene, camera } = buildScene(card);
  // Let the browser paint once between renders so pack openings stay smooth.
  await new Promise((resolve) => setTimeout(resolve, 0));
  renderer.render(scene, camera);
  const url = renderer.domElement.toDataURL("image/jpeg", 0.86);
  disposeScene(scene);
  return url;
}

/** Resolves to a data URL for the card's rendered 3D scene. Queued + cached. */
export function getCardArt(card: HappyCard): Promise<string> {
  const cached = cache.get(card.id);
  if (cached) return Promise.resolve(cached);
  const inFlight = pending.get(card.id);
  if (inFlight) return inFlight;

  const task = queue
    .then(() => renderCard(card))
    .then((url) => {
      cache.set(card.id, url);
      return url;
    })
    .catch((error) => {
      renderFailed = true;
      throw error;
    })
    .finally(() => {
      pending.delete(card.id);
    });

  pending.set(card.id, task);
  queue = task.catch(() => undefined);
  return task;
}

export function getCachedCardArt(cardId: number): string | undefined {
  return cache.get(cardId);
}
