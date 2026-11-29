import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { X, Play, Store, Trophy, ChevronLeft, ChevronRight, RotateCcw, Zap, ArrowUp } from "lucide-react";
import { sound } from "../../utils/audio";
import { useT } from "../i18n/I18nContext";
import {
  addBones,
  getBoneBalance,
  getEquippedCostume,
  getEquippedDesign,
  getEquippedJump,
  getEquippedTrail,
  type JumpAnimationKind,
} from "../bonerush/boneRushData";

interface BoneRushRunnerProps {
  dogName: string;
  dogEnergy: number;
  /** Bump this to force re-reading equipped cosmetics after store changes. */
  walletTick?: number;
  onClose: () => void;
  onOpenStore: () => void;
  onGameComplete: (score: number, coinsEarned: number, energyUsed: number) => void;
}

type Phase = "start" | "running" | "results";

const LANES = [-2.4, 0, 2.4];
const HIGHSCORE_KEY = "bonerush_highscore_v1";

/** Background palettes the track cycles through as the run goes on. */
const BIOMES = [
  { sky: 0x8ecae6, grass: 0x69b34c, fog: 0x8ecae6, name: "Sunny Meadow" },
  { sky: 0xf3c98b, grass: 0xc2a14a, fog: 0xf3c98b, name: "Golden Fields" },
  { sky: 0x9fd6d2, grass: 0x4f9a73, fog: 0x9fd6d2, name: "Mossy Hollow" },
  { sky: 0xc8b6e8, grass: 0x7c6cae, fog: 0xc8b6e8, name: "Twilight Trail" },
];

function readHighScore(): number {
  try {
    const n = Number(localStorage.getItem(HIGHSCORE_KEY));
    return Number.isFinite(n) ? n : 0;
  } catch {
    return 0;
  }
}

/** Frame-rate independent exponential damping: smooth at 60-120fps, no stutters. */
function expDamp(current: number, target: number, smoothing: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-smoothing * dt));
}

export const BoneRushRunner: React.FC<BoneRushRunnerProps> = ({
  dogName,
  dogEnergy,
  walletTick = 0,
  onClose,
  onOpenStore,
  onGameComplete,
}) => {
  const t = useT();
  const mountRef = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<Phase>("start");
  const [score, setScore] = useState(0);
  const [balance, setBalance] = useState(() => getBoneBalance());
  const [lastCoins, setLastCoins] = useState(0);
  const [speedPct, setSpeedPct] = useState(0);
  const [highScore, setHighScore] = useState<number>(() => readHighScore());
  const [biomeName, setBiomeName] = useState<string>(BIOMES[0].name);

  // Everything the render loop needs lives in one mutable ref blob.
  const g = useRef({
    raf: 0 as number,
    renderer: null as THREE.WebGLRenderer | null,
    // gameplay
    running: false,
    dogX: 0,
    targetLane: 1,
    tilt: 0,
    speed: 9,
    dist: 0,
    bones: 0,
    time: 0,
    spawnTimer: 0,
    objects: [] as { mesh: THREE.Object3D; kind: "bone" | "crate" | "wall"; height?: number; halfWidth?: number }[],
    // jumping
    jumpY: 0,
    jumpVel: 0,
    jumping: false,
    jumpT: 0,
    jumpKind: "plain" as JumpAnimationKind,
    // side spectators + score
    spectators: [] as {
      group: THREE.Group;
      cheer: THREE.Sprite;
      cheered: boolean;
      cheerT: number;
      side: number;
    }[],
    dogBonus: 0,
    nextSpectator: 55,
    uiTimer: 0,
    biome: 0,
    // three refs
    dog: null as THREE.Group | null,
    legs: [] as THREE.Object3D[],
    tail: null as THREE.Object3D | null,
    trail: null as THREE.Points | null,
    trailData: null as { life: Float32Array; size: number } | null,
    trailTimer: 0,
    boneMat: null as THREE.MeshStandardMaterial | null,
    trailMat: null as THREE.PointsMaterial | null,
    crateMat: null as THREE.MeshStandardMaterial | null,
    crateMats: [] as THREE.MeshStandardMaterial[],
    sideTrees: null as THREE.Group | null,
    groundMat: null as THREE.MeshStandardMaterial | null,
    scene: null as THREE.Scene | null,
    completed: false,
  });

  const buildBoneMesh = (mat: THREE.Material): THREE.Group => {
    const bone = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.42, 8), mat);
    shaft.rotation.z = Math.PI / 2;
    bone.add(shaft);
    const knob = new THREE.SphereGeometry(0.11, 8, 8);
    [-0.24, 0.24].forEach((x) => {
      [-0.06, 0.06].forEach((y) => {
        const k = new THREE.Mesh(knob, mat);
        k.position.set(x, y, 0);
        bone.add(k);
      });
    });
    bone.rotation.z = Math.random() * Math.PI;
    return bone;
  };

  const makeBoneMaterial = (): THREE.MeshStandardMaterial => {
    const d = getEquippedDesign();
    const mat = new THREE.MeshStandardMaterial({
      color: d.color,
      roughness: 0.35,
      metalness: d.id === "diamond_crystal" ? 0.7 : 0.15,
    });
    if (d.emissive) {
      mat.emissive = new THREE.Color(d.emissive);
      mat.emissiveIntensity = d.hueCycle ? 0.9 : 0.6;
    }
    if (d.stripes) {
      // Peppermint candy stripes via tiny canvas texture
      const c = document.createElement("canvas");
      c.width = 64;
      c.height = 64;
      const ctx = c.getContext("2d")!;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, 64, 64);
      ctx.strokeStyle = "#e11d48";
      ctx.lineWidth = 10;
      for (let i = -64; i < 128; i += 24) {
        ctx.beginPath();
        ctx.moveTo(i, -10);
        ctx.lineTo(i + 74, 74);
        ctx.stroke();
      }
      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(2, 1);
      mat.map = tex;
    }
    return mat;
  };

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x8ecae6);
    scene.fog = new THREE.Fog(0x8ecae6, 30, 70);
    g.current.scene = scene;

    const camera = new THREE.PerspectiveCamera(60, mount.clientWidth / mount.clientHeight, 0.1, 120);
    camera.position.set(0, 3.4, 6.6);
    camera.lookAt(0, 1, -7);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    mount.appendChild(renderer.domElement);
    g.current.renderer = renderer;

    scene.add(new THREE.HemisphereLight(0xcfe8ff, 0x4a7c3a, 0.95));
    const sun = new THREE.DirectionalLight(0xfff2cc, 1.5);
    sun.position.set(6, 14, 4);
    scene.add(sun);

    // ---- Track: 3 grassy lanes with a stone divider (subway-park style) ----
    const track = new THREE.Group();
    const laneGrass = new THREE.MeshStandardMaterial({ color: 0x69b34c, roughness: 0.9 });
    g.current.groundMat = laneGrass;
    // Wide side floor so the forest trees stand on solid ground.
    const sideGround = new THREE.Mesh(
      new THREE.PlaneGeometry(70, 280),
      new THREE.MeshStandardMaterial({ color: 0x4d8a37, roughness: 1 })
    );
    sideGround.rotation.x = -Math.PI / 2;
    sideGround.position.set(0, -0.06, -110);
    sideGround.receiveShadow = true;
    track.add(sideGround);
    const dividerMat = new THREE.MeshStandardMaterial({ color: 0xd6c29e, roughness: 0.9 });
    const trackFloor = new THREE.Mesh(new THREE.PlaneGeometry(8.5, 220), laneGrass);
    trackFloor.rotation.x = -Math.PI / 2;
    trackFloor.position.z = -90;
    track.add(trackFloor);
    LANES.forEach((x) => {
      const stripe = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 220), dividerMat);
      stripe.rotation.x = -Math.PI / 2;
      stripe.position.set(x + 1.2, 0.01, -90);
      track.add(stripe);
    });
    // Side rails + a scrolling forest on both sides.
    const railMat = new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.8 });
    [-4.4, 4.4].forEach((x) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.4, 220), railMat);
      rail.position.set(x, 0.2, -90);
      track.add(rail);
    });
    const sideTrees = new THREE.Group();
    const treeMats = [0x2e7d32, 0x388e3c, 0x1f6b3a, 0x4c9a3f].map(
      (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 })
    );
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.9 });
    for (let i = 0; i < 60; i++) {
      const tall = i % 3 === 0;
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.26, tall ? 2.4 : 1.6, 6),
        trunkMat
      );
      const canopy = new THREE.Mesh(
        tall
          ? new THREE.ConeGeometry(1.05, 2.4, 7)
          : new THREE.SphereGeometry(0.9, 8, 8),
        treeMats[i % treeMats.length]
      );
      canopy.position.y = tall ? 2.3 : 1.7;
      const t = new THREE.Group();
      t.add(trunk, canopy);
      t.position.set((i % 2 ? 1 : -1) * (6.2 + Math.random() * 3.4), 0, -i * 4.4 - Math.random() * 4);
      sideTrees.add(t);
    }
    track.add(sideTrees);
    scene.add(track);
    g.current.sideTrees = sideTrees;

    // ---- Runner pup (costume coat colors from the wallet) ----
    const costume = getEquippedCostume();
    const dogGroup = new THREE.Group();
    const fur = new THREE.MeshStandardMaterial({ color: costume.body, roughness: 0.8 });
    const accent = new THREE.MeshStandardMaterial({ color: costume.accent, roughness: 0.7 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.5, 1.25), fur);
    body.position.y = 0.62;
    body.castShadow = true;
    dogGroup.add(body);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.48, 0.55), fur);
    head.position.set(0, 1.0, -0.72);
    dogGroup.add(head);
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.24, 0.3), accent);
    snout.position.set(0, 0.88, -1.05);
    dogGroup.add(snout);
    [-0.22, 0.22].forEach((x) => {
      const ear = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.3, 0.1), accent);
      ear.position.set(x, 1.28, -0.68);
      dogGroup.add(ear);
    });
    [-0.24, 0.24].forEach((x) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), new THREE.MeshStandardMaterial({ color: 0x111111 }));
      eye.position.set(x, 1.08, -0.99);
      dogGroup.add(eye);
    });
    if (costume.visor) {
      const visor = new THREE.Mesh(
        new THREE.BoxGeometry(0.56, 0.14, 0.06),
        new THREE.MeshStandardMaterial({ color: costume.visor, emissive: costume.visor, emissiveIntensity: 1.4 })
      );
      visor.position.set(0, 1.12, -1.0);
      dogGroup.add(visor);
    }
    const legs: THREE.Object3D[] = [];
    [
      [-0.26, 0.5], [0.26, 0.5], [-0.26, 0.5], [0.26, 0.5],
    ].forEach(([x, z], i) => {
      const leg = new THREE.Group();
      leg.position.set(x, 0.4, i < 2 ? z : -z);
      const legMesh = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.5, 0.18), accent);
      legMesh.position.y = -0.25;
      leg.add(legMesh);
      dogGroup.add(leg);
      legs.push(leg);
    });
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.45), accent);
    tail.position.set(0, 0.85, 0.75);
    tail.rotation.x = -0.5;
    dogGroup.add(tail);
    scene.add(dogGroup);
    g.current.dog = dogGroup;
    g.current.legs = legs;
    g.current.tail = tail;

    // ---- Shared materials ----
    const boneMat = makeBoneMaterial();
    g.current.boneMat = boneMat;

    // Three obstacle textures: wooden planks, hazard stripes, riveted metal.
    const makeCrateMaterial = (style: number) => {
      const c = document.createElement("canvas");
      c.width = 128;
      c.height = 128;
      const ctx = c.getContext("2d")!;
      if (style === 0) {
        ctx.fillStyle = "#b45309";
        ctx.fillRect(0, 0, 128, 128);
        ctx.fillStyle = "#92400e";
        for (let y = 10; y < 128; y += 26) ctx.fillRect(0, y, 128, 6);
        ctx.strokeStyle = "#78350f";
        ctx.lineWidth = 8;
        ctx.strokeRect(4, 4, 120, 120);
      } else if (style === 1) {
        ctx.fillStyle = "#facc15";
        ctx.fillRect(0, 0, 128, 128);
        ctx.fillStyle = "#1f2937";
        for (let i = -128; i < 256; i += 36) {
          ctx.beginPath();
          ctx.moveTo(i, 0);
          ctx.lineTo(i + 18, 0);
          ctx.lineTo(i + 18 - 128, 128);
          ctx.lineTo(i - 128, 128);
          ctx.closePath();
          ctx.fill();
        }
      } else {
        ctx.fillStyle = "#94a3b8";
        ctx.fillRect(0, 0, 128, 128);
        ctx.fillStyle = "#64748b";
        ctx.fillRect(8, 8, 112, 112);
        ctx.fillStyle = "#cbd5e1";
        for (let x = 18; x < 128; x += 30) {
          for (let y = 18; y < 128; y += 30) {
            ctx.beginPath();
            ctx.arc(x, y, 3.5, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.strokeStyle = "#475569";
        ctx.lineWidth = 6;
        ctx.strokeRect(4, 4, 120, 120);
      }
      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(1, 1);
      return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 });
    };
    g.current.crateMats = [makeCrateMaterial(0), makeCrateMaterial(1), makeCrateMaterial(2)];
    g.current.crateMat = g.current.crateMats[0];

    // ---- 3D trail particle emitter (equipped trail effect) ----
    const trail = getEquippedTrail();
    if (trail.id !== "none") {
      const size = 110;
      const positions = new Float32Array(size * 3);
      const life = new Float32Array(size);
      for (let i = 0; i < size; i++) {
        positions[i * 3 + 2] = 50; // parked far away until spawned
        life[i] = 0;
      }
      const geom = new THREE.BufferGeometry();
      geom.setAttribute("position", new THREE.BufferAttribute(positions, 3));
      const trailMat = new THREE.PointsMaterial({
        color: trail.color,
        size: 0.22,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
      });
      const points = new THREE.Points(geom, trailMat);
      points.frustumCulled = false;
      scene.add(points);
      g.current.trail = points;
      g.current.trailMat = trailMat;
      g.current.trailData = { life, size };
    }

    // ---- Render loop ----
    const clock = new THREE.Clock();
    let hueT = 0;

    const spawnWave = () => {
      const roll = Math.random();
      if (roll < 0.55) {
        // A line of 3-5 bones in one lane
        const lane = Math.floor(Math.random() * 3);
        const n = 3 + Math.floor(Math.random() * 3);
        for (let i = 0; i < n; i++) {
          const mesh = buildBoneMesh(boneMat);
          mesh.position.set(LANES[lane], 0.55, -46 - i * 1.6);
          scene.add(mesh);
          g.current.objects.push({ mesh, kind: "bone" });
        }
      } else {
        // Obstacles: small crates, big (jumpable) crates and towering walls
        // that are too tall to jump. Never block all three lanes.
        const tall = Math.random() < 0.18;
        const big = !tall && Math.random() < 0.35;
        const lanes = [0, 1, 2]
          .sort(() => Math.random() - 0.5)
          .slice(0, tall || big ? 1 : 1 + (Math.random() < 0.45 ? 1 : 0));
        lanes.forEach((lane) => {
          // Small crate = 0.45 tall, the big crate = 1.1 (jumpable), and the
          // towering wall is exactly twice as tall as the big crate (2.2),
          // so it can never be cleared with a jump and must be dodged.
          const h = tall ? 2.2 : big ? 1.1 : 0.45;
          const w = tall ? 1.5 : big ? 1.25 : 0.85;
          const d = tall ? 0.9 : big ? 1.0 : 0.8;
          const mat = tall
            ? g.current.crateMats[1]
            : g.current.crateMats[Math.floor(Math.random() * g.current.crateMats.length)] ?? crateMatFallback;
          const crate = new THREE.Group();
          const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
          box.position.y = h / 2;
          box.castShadow = true;
          crate.add(box);
          const slat = new THREE.Mesh(
            new THREE.BoxGeometry(w + 0.06, 0.1, d + 0.06),
            new THREE.MeshStandardMaterial({ color: 0x4b2d11, roughness: 0.8 })
          );
          slat.position.y = h - 0.05;
          crate.add(slat);
          if (tall) {
            // Red warning band: this one is too tall to jump — change lanes!
            const band = new THREE.Mesh(
              new THREE.BoxGeometry(w + 0.1, 0.24, d + 0.1),
              new THREE.MeshStandardMaterial({
                color: 0xe11d48,
                emissive: 0x7f1029,
                emissiveIntensity: 0.7,
                roughness: 0.45,
              })
            );
            band.position.y = h - 0.42;
            crate.add(band);
          }
          crate.position.set(LANES[lane], 0, -46);
          scene.add(crate);
          g.current.objects.push({
            mesh: crate,
            kind: tall ? "wall" : "crate",
            height: h,
            halfWidth: w / 2,
          });
        });
      }
    };

    const crateMatFallback = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.8 });

    // ---- Little spectator dogs on the sideline ----
    const cheerTex = (() => {
      const c = document.createElement("canvas");
      c.width = 256;
      c.height = 128;
      const ctx = c.getContext("2d")!;
      ctx.fillStyle = "rgba(255,255,255,0.96)";
      ctx.beginPath();
      ctx.roundRect(8, 8, 240, 88, 26);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(104, 94);
      ctx.lineTo(128, 122);
      ctx.lineTo(152, 94);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#386641";
      ctx.font = "900 44px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(t("Great!"), 128, 54);
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    })();

    const spawnSpectator = () => {
      const side = Math.random() < 0.5 ? -1 : 1;
      const colors = [
        [0xd9a05b, 0x8a5a2b],
        [0x8d6e63, 0x5d4037],
        [0xf5f5f0, 0x222222],
        [0xd2a15a, 0x8d6e63],
      ][Math.floor(Math.random() * 4)];
      const fur = new THREE.MeshStandardMaterial({ color: colors[0], roughness: 0.85 });
      const accent = new THREE.MeshStandardMaterial({ color: colors[1], roughness: 0.8 });
      const dog = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.42, 0.95), fur);
      body.position.y = 0.55;
      dog.add(body);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.42, 0.46), fur);
      head.position.set(0, 0.92, 0.5);
      dog.add(head);
      [-0.17, 0.17].forEach((x) => {
        const ear = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.24, 0.09), accent);
        ear.position.set(x, 1.16, 0.48);
        dog.add(ear);
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), new THREE.MeshStandardMaterial({ color: 0x111111 }));
        eye.position.set(x, 0.98, 0.74);
        dog.add(eye);
      });
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.4), accent);
      tail.position.set(0, 0.72, -0.55);
      tail.rotation.x = -0.6;
      dog.add(tail);
      dog.position.set(side * (5.1 + Math.random() * 0.9), 0, -55);
      dog.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
      scene.add(dog);

      const cheer = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: cheerTex, transparent: true, depthTest: false })
      );
      cheer.scale.set(2.4, 1.2, 1);
      cheer.position.set(dog.position.x, 2.1, dog.position.z);
      cheer.visible = false;
      scene.add(cheer);

      g.current.spectators.push({ group: dog, cheer, cheered: false, cheerT: 0, side });
    };

    const endRun = () => {
      if (g.current.completed) return;
      g.current.completed = true;
      g.current.running = false;
      const banked = g.current.bones;
      addBones(banked); // Bone Points Wallet: bank every bone collected
      const finalScore = Math.floor(g.current.dist) + banked + g.current.dogBonus;
      const coins = Math.floor(finalScore / 50); // a high score pays out coins too
      const best = Math.max(finalScore, readHighScore());
      try {
        localStorage.setItem(HIGHSCORE_KEY, String(best));
      } catch {
        // ignore
      }
      setHighScore(best);
      setScore(finalScore);
      setBalance(getBoneBalance());
      setLastCoins(coins);
      setPhase("results");
      sound.playRewardFanfare();
      onGameComplete(finalScore, coins, 8);
    };

    const animate = () => {
      g.current.raf = requestAnimationFrame(animate);
      // CLAMPED frame timing: physics never stutters or clips through the floor
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.getElapsedTime();
      const S = g.current;

      if (S.running) {
        S.time += dt;
        // Speed ramps up with distance (gentle curve)
        S.speed = 9 + Math.min(9, S.time * 0.22);
        S.dist += S.speed * dt;
        setSpeedPct(Math.round((S.speed - 9) * 11));

        // Gentle biome cycle: the scenery changes every 300 metres.
        const biomeIdx = Math.floor(S.dist / 300) % BIOMES.length;
        if (biomeIdx !== S.biome) {
          S.biome = biomeIdx;
          const b = BIOMES[biomeIdx];
          (scene.background as THREE.Color).setHex(b.sky);
          (scene.fog as THREE.Fog).color.setHex(b.fog);
          S.groundMat?.color.setHex(b.grass);
          setBiomeName(b.name);
        }

        // Exponential-decay lane smoothing (buttery, frame-rate independent)
        S.dogX = expDamp(S.dogX, LANES[S.targetLane], 13, dt);
        // Banking tilt into lane shifts with smooth centrifugal recovery
        const targetTilt = -THREE.MathUtils.clamp((LANES[S.targetLane] - S.dogX) * 0.22, -0.45, 0.45);
        S.tilt = expDamp(S.tilt, targetTilt, 10, dt);

        // Jump physics
        if (S.jumping) {
          S.jumpVel -= 24 * dt;
          S.jumpY += S.jumpVel * dt;
          S.jumpT += dt;
          if (S.jumpY <= 0) {
            S.jumpY = 0;
            S.jumpVel = 0;
            S.jumpT = 0;
            S.jumping = false;
            if (S.dog) {
              S.dog.rotation.x = 0;
              S.dog.rotation.y = 0;
              S.dog.scale.set(1, 1, 1);
            }
          }
        }
        const jumpProgress = S.jumping ? Math.min(1, S.jumpT / 0.77) : 0;

        if (S.dog) {
          S.dog.position.x = S.dogX;
          S.dog.rotation.z =
            S.tilt +
            (S.jumping && S.jumpKind === "twist" ? Math.sin(jumpProgress * Math.PI * 4) * 0.5 : 0);
          // Gallop bob + paddling paws (stronger, so it clearly reads as running)
          const bob = Math.abs(Math.sin(t * (S.speed * 0.85))) * 0.075;
          S.dog.position.y = bob + S.jumpY;
          S.legs.forEach((leg, i) => {
            leg.rotation.x = Math.sin(t * S.speed * 1.05 + (i % 2 ? Math.PI : 0)) * 0.85;
          });
          if (S.tail) S.tail.rotation.x = -0.5 + Math.sin(t * 14) * 0.38;

          // Equipped jump animation
          if (S.jumping) {
            if (S.jumpKind === "spin") S.dog.rotation.y = jumpProgress * Math.PI * 2;
            else if (S.jumpKind === "backflip") S.dog.rotation.x = -jumpProgress * Math.PI * 2;
            else if (S.jumpKind === "twist") S.dog.rotation.x = -0.25 * Math.sin(jumpProgress * Math.PI);
            else S.dog.rotation.x = -0.38 * Math.sin(jumpProgress * Math.PI);
            if (S.jumpKind === "super") {
              S.dog.scale.set(1, 1.15 + Math.sin(jumpProgress * Math.PI) * 0.28, 1);
            }
          } else {
            S.dog.rotation.x = 0;
            S.dog.rotation.y = 0;
            S.dog.scale.set(1, 1, 1);
          }
        }

        // Scroll the forest so the runner visibly passes trees.
        if (S.sideTrees) {
          S.sideTrees.children.forEach((tree, i) => {
            tree.position.z += S.speed * dt * 0.9;
            if (tree.position.z > 16) {
              tree.position.z = -150 - Math.random() * 40;
              tree.position.x = (i % 2 ? 1 : -1) * (6.2 + Math.random() * 3.4);
            }
          });
        }

        // World scroll: move collectibles/obstacles toward the camera
        S.spawnTimer -= dt;
        if (S.spawnTimer <= 0) {
          spawnWave();
          S.spawnTimer = Math.max(0.7, 1.45 - S.time * 0.012);
        }
        for (let i = S.objects.length - 1; i >= 0; i--) {
          const o = S.objects[i];
          o.mesh.position.z += S.speed * dt;
          if (o.kind === "bone") {
            o.mesh.rotation.y += dt * 3;
            o.mesh.position.y = 0.55 + Math.sin(t * 4 + o.mesh.position.z) * 0.08;
          }
          // Collision window around the runner (z ≈ 0)
          if (o.mesh.position.z > -0.75 && o.mesh.position.z < 0.75) {
            const dx = Math.abs(o.mesh.position.x - S.dogX);
            if (o.kind === "bone" && dx < 0.95) {
              scene.remove(o.mesh);
              S.objects.splice(i, 1);
              S.bones += 1;
              setScore(Math.floor(S.dist) + S.bones + S.dogBonus);
              sound.playSqueak();
              continue;
            }
            if ((o.kind === "crate" || o.kind === "wall") && dx < (o.halfWidth ?? 0.5) + 0.28) {
              const clearance = (o.height ?? 1) * 0.62;
              // Walls are twice as tall as the biggest crate and can't be
              // cleared with a jump — the player must switch lanes.
              if (o.kind === "wall" || S.jumpY < clearance) {
                sound.playBark("low");
                endRun();
              }
            }
          }
          if (o.mesh.position.z > 12) {
            scene.remove(o.mesh);
            S.objects.splice(i, 1);
          }
        }

        // Side-line spectator pups: pass them for a "Great!" score bonus.
        if (S.dist >= S.nextSpectator) {
          spawnSpectator();
          S.nextSpectator += 55 + Math.random() * 25;
        }
        for (let i = S.spectators.length - 1; i >= 0; i--) {
          const sp = S.spectators[i];
          sp.group.position.z += S.speed * dt;
          sp.cheer.position.z = sp.group.position.z;
          sp.group.position.y = Math.abs(Math.sin(t * 6 + sp.group.position.x)) * 0.05;
          if (!sp.cheered && sp.group.position.z > 2) {
            sp.cheered = true;
            sp.cheer.visible = true;
            sp.cheerT = 1.5;
            S.dogBonus += 10;
            sound.playSoftWoof();
            setScore(Math.floor(S.dist) + S.bones + S.dogBonus);
          }
          if (sp.cheerT > 0) {
            sp.cheerT -= dt;
            (sp.cheer.material as THREE.SpriteMaterial).opacity = Math.max(0, Math.min(1, sp.cheerT));
            if (sp.cheerT <= 0) sp.cheer.visible = false;
          }
          if (sp.group.position.z > 18) {
            scene.remove(sp.group);
            scene.remove(sp.cheer);
            S.spectators.splice(i, 1);
          }
        }

        // Throttled HUD score: one point per metre + bones + dog cheers.
        S.uiTimer -= dt;
        if (S.uiTimer <= 0) {
          S.uiTimer = 0.12;
          setScore(Math.floor(S.dist) + S.bones + S.dogBonus);
        }


        // 3D trail emitter: stream particles behind the galloping paws
        if (S.trail && S.trailData && S.trailMat) {
          const pos = S.trail.geometry.getAttribute("position") as THREE.BufferAttribute;
          const arr = pos.array as Float32Array;
          const life = S.trailData.life;
          S.trailTimer -= dt;
          if (S.trailTimer <= 0) {
            // spawn 3 particles behind the paws
            for (let n = 0; n < 3; n++) {
              const idx = Math.floor(Math.random() * life.length);
              arr[idx * 3] = S.dogX + (Math.random() - 0.5) * 0.5;
              arr[idx * 3 + 1] = 0.12 + Math.random() * 0.25;
              arr[idx * 3 + 2] = 0.55;
              life[idx] = 1;
            }
            S.trailTimer = 0.02;
          }
          const trailDef = getEquippedTrail();
          for (let i = 0; i < life.length; i++) {
            if (life[i] > 0) {
              life[i] -= dt * 1.6;
              arr[i * 3 + 2] += S.speed * dt; // trail scrolls away with the world
              arr[i * 3 + 1] += dt * (trailDef.id === "aqua_bubbles" ? 1.1 : 0.15);
            }
          }
          if (trailDef.hueCycle) {
            hueT = (hueT + dt * 0.35) % 1;
            S.trailMat.color.setHSL(hueT, 0.85, 0.6);
          }
          pos.needsUpdate = true;
        }
        // Prismatic rainbow bones hue-cycle in real time
        const designDef = getEquippedDesign();
        if (designDef.hueCycle && S.boneMat) {
          hueT = (hueT + dt * 0.5) % 1;
          S.boneMat.color.setHSL(hueT, 0.9, 0.62);
          S.boneMat.emissive.setHSL(hueT, 0.9, 0.35);
        }
      }

      renderer.render(scene, camera);
    };
    animate();

    // ---- Controls: keyboard + touch swipe ----
    const onKey = (e: KeyboardEvent) => {
      if (!g.current.running) return;
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
        g.current.targetLane = Math.max(0, g.current.targetLane - 1);
        sound.playButtonTap();
      } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
        g.current.targetLane = Math.min(2, g.current.targetLane + 1);
        sound.playButtonTap();
      } else if (e.key === "ArrowUp" || e.key === "w" || e.key === "W" || e.key === " ") {
        e.preventDefault();
        triggerJump();
      }
    };
    window.addEventListener("keydown", onKey);

    let touchStartX: number | null = null;
    let touchStartY: number | null = null;
    const onDown = (e: PointerEvent) => {
      touchStartX = e.clientX;
      touchStartY = e.clientY;
    };
    const onUp = (e: PointerEvent) => {
      if (touchStartX === null || touchStartY === null || !g.current.running) return;
      const dx = e.clientX - touchStartX;
      const dy = e.clientY - touchStartY;
      if (Math.abs(dy) > 28 && Math.abs(dy) > Math.abs(dx)) {
        if (dy < 0) triggerJump();
      } else if (Math.abs(dx) > 28) {
        g.current.targetLane = THREE.MathUtils.clamp(
          g.current.targetLane + (dx > 0 ? 1 : -1),
          0,
          2
        );
        sound.playButtonTap();
      }
      touchStartX = null;
      touchStartY = null;
    };
    mount.addEventListener("pointerdown", onDown);
    mount.addEventListener("pointerup", onUp);

    return () => {
      cancelAnimationFrame(g.current.raf);
      window.removeEventListener("keydown", onKey);
      mount.removeEventListener("pointerdown", onDown);
      mount.removeEventListener("pointerup", onUp);
      renderer.dispose();
      if (mount.contains(renderer.domElement)) mount.removeChild(renderer.domElement);
      g.current.renderer = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Re-sync equipped cosmetics + balance when the store changes something
  useEffect(() => {
    setBalance(getBoneBalance());
    const mat = g.current.boneMat;
    const design = getEquippedDesign();
    if (mat) {
      mat.color.setHex(design.color);
      if (design.emissive) {
        mat.emissive.setHex(design.emissive);
        mat.emissiveIntensity = design.hueCycle ? 0.9 : 0.6;
      } else {
        mat.emissive.setHex(0x000000);
      }
    }
  }, [walletTick]);

  const startRun = () => {
    // Reset round state
    const S = g.current;
    // Clear the previous run's leftovers
    S.objects.forEach((o) => o.mesh.parent?.remove(o.mesh));
    S.objects = [];
    S.spectators.forEach((sp) => {
      sp.group.parent?.remove(sp.group);
      sp.cheer.parent?.remove(sp.cheer);
    });
    S.spectators = [];
    S.dist = 0;
    S.bones = 0;
    S.time = 0;
    S.speed = 9;
    S.targetLane = 1;
    S.dogX = 0;
    S.tilt = 0;
    S.jumpY = 0;
    S.jumpVel = 0;
    S.jumping = false;
    S.jumpT = 0;
    S.dogBonus = 0;
    S.nextSpectator = 55;
    S.uiTimer = 0;
    S.biome = 0;
    if (S.scene?.background) (S.scene.background as THREE.Color).setHex(BIOMES[0].sky);
    if (S.scene?.fog) (S.scene.fog as THREE.Fog).color.setHex(BIOMES[0].fog);
    S.groundMat?.color.setHex(BIOMES[0].grass);
    setBiomeName(BIOMES[0].name);
    S.completed = false;
    S.running = true;
    S.spawnTimer = 0.6;
    setScore(0);
    setPhase("running");
    sound.playWhistle();
  };

  /** Jump! Used by the up button, swipe-up, Space and ArrowUp. */
  function triggerJump() {
    const S = g.current;
    if (!S.running || S.jumping) return;
    S.jumping = true;
    S.jumpY = 0.01;
    S.jumpVel = 9.2;
    S.jumpT = 0;
    S.jumpKind = getEquippedJump().kind;
    sound.playButtonTap();
  }

  const nudge = (dir: -1 | 1) => {
    if (!g.current.running) return;
    g.current.targetLane = THREE.MathUtils.clamp(g.current.targetLane + dir, 0, 2);
    sound.playButtonTap();
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#1f2937] flex flex-col">
      {/* Header bar: score + banked bones + STORE launcher */}
      <div className="flex items-center justify-between px-4 py-2.5 bg-[#F2E8CF]/95 border-b-4 border-[#A7C957] text-[#386641] z-10">
        <div className="flex items-center gap-3">
          <span className="text-xs font-black tabular-nums">🏁 {t("{score} score", { score })}</span>
          <span className="hidden sm:inline text-[10px] font-bold bg-[#A7C957]/40 rounded-full px-2 py-0.5">🏆 {t("Best {best}", { best: highScore })}</span>
          {phase === "running" && <span className="text-[10px] font-bold text-[#386641]/70">{t(biomeName)}</span>}
          {phase === "running" && <span className="text-[10px] font-bold text-[#BC4749]">⚡ {speedPct}%</span>}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-black bg-white rounded-full px-3 py-1 border border-[#386641]/20">
            💰 {t("{bones} Bones banked", { bones: balance })}
          </span>
          <button
            onClick={onOpenStore}
            className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-white text-xs font-black shadow flex items-center gap-1.5 cursor-pointer active:scale-95 transition-transform"
          >
            <Store className="w-3.5 h-3.5" /> {t("Store")}
          </button>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-[#e8dcb8] cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* 3D canvas */}
      <div className="relative flex-1">
        <div ref={mountRef} className="absolute inset-0 touch-none" />

        {/* Lane nudge buttons (touch-friendly) */}
        {phase === "running" && (
          <>
            <button
              onClick={() => nudge(-1)}
              className="absolute left-3 top-1/2 -translate-y-1/2 p-4 rounded-full bg-black/35 hover:bg-black/50 text-white shadow-xl cursor-pointer active:scale-90 transition-transform"
              aria-label={t("Move left")}
            >
              <ChevronLeft className="w-7 h-7" />
            </button>
            <button
              onClick={() => nudge(1)}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-4 rounded-full bg-black/35 hover:bg-black/50 text-white shadow-xl cursor-pointer active:scale-90 transition-transform"
              aria-label={t("Move right")}
            >
              <ChevronRight className="w-7 h-7" />
            </button>
            <button
              onClick={triggerJump}
              className="absolute bottom-5 left-1/2 -translate-x-1/2 px-6 py-4 rounded-full bg-[#A7C957]/90 hover:bg-[#A7C957] text-[#16321f] font-black shadow-2xl cursor-pointer active:scale-90 transition-transform flex flex-col items-center gap-0.5"
              aria-label={t("Jump")}
            >
              <ArrowUp className="w-7 h-7" />
              <span className="text-[9px] uppercase tracking-widest">{t("Jump")}</span>
            </button>
            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 translate-y-16 text-[9px] font-bold text-white/70">
              {t("swipe ↑ or Space")}
            </div>
          </>
        )}

        {/* START screen */}
        {phase === "start" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-black/45 backdrop-blur-xs text-center px-6">
            <div className="bg-[#F2E8CF] rounded-3xl border-4 border-[#A7C957] p-6 sm:p-8 shadow-2xl max-w-sm w-full space-y-4">
              <div className="text-5xl">🦴🐕💨</div>
              <h2 className="text-xl font-black text-[#386641]">Subway Pup: Bone Rush</h2>
              <p className="text-xs font-bold text-[#386641]/75 leading-relaxed">
                {t("Slide {dog} across three lanes, grab bones, hop the big crates and dodge the towering walls. Every metre you run is one score — passing sideline pups earns a \"Great!\" bonus.", { dog: dogName })}
              </p>
              <p className="text-[10px] font-bold text-[#BC4749]">{t("◀ ▶ Arrow keys / swipe / tap buttons — jump with ↑ / Space")}</p>
              <p className="text-[10px] font-bold text-[#386641]/70">{t("🏆 High score: {score}", { score: highScore })}</p>
              <div className="flex items-center justify-center gap-2 text-xs font-black text-[#386641]">
                <Zap className="w-4 h-4 text-[#6A994E]" /> {t("Energy {n}%", { n: Math.round(dogEnergy) })}
              </div>
              <button
                onClick={startRun}
                className="w-full py-3.5 rounded-2xl bg-[#386641] hover:bg-[#2c5234] text-[#F2E8CF] font-black text-sm shadow-lg flex items-center justify-center gap-2 cursor-pointer active:scale-95 transition-transform"
              >
                <Play className="w-5 h-5 fill-current" /> {t("Start Running!")}
              </button>
              <button
                onClick={onOpenStore}
                className="w-full py-2.5 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 text-white font-black text-xs shadow flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition-transform"
              >
                <Store className="w-4 h-4" /> {t("Bone Rush Store · 💰 {bones} bones", { bones: balance })}
              </button>
            </div>
          </div>
        )}

        {/* RESULTS card */}
        {phase === "results" && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
            <div className="bg-[#F2E8CF] rounded-3xl border-4 border-[#A7C957] p-6 sm:p-8 shadow-2xl max-w-sm w-full space-y-4 text-center">
              <Trophy className="w-10 h-10 mx-auto text-[#D4A373]" />
              <h2 className="text-lg font-black text-[#386641]">{t("Run Complete!")}</h2>
              <div className="text-4xl font-black text-[#386641] tabular-nums">🏁 {score}</div>
              <p className="text-xs font-bold text-[#386641]/75">
                {t("{score} score · +{coins} 🪙 Treat Coins · 🏆 Best {best}", { score, coins: lastCoins, best: highScore })}
              </p>
              <p className="text-[11px] font-bold text-[#386641]/60">
                {score >= highScore && score > 0 ? t("🎉 New high score!") : t("Jump the big crates — the tall red-banded walls must be dodged!")}
              </p>
              <button
                onClick={startRun}
                className="w-full py-3 rounded-2xl bg-[#386641] hover:bg-[#2c5234] text-[#F2E8CF] font-black text-sm shadow flex items-center justify-center gap-2 cursor-pointer active:scale-95 transition-transform"
              >
                <RotateCcw className="w-4 h-4" /> {t("Run Again!")}
              </button>
              <button
                onClick={onOpenStore}
                className="w-full py-2.5 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 text-white font-black text-xs shadow flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition-transform"
              >
                <Store className="w-4 h-4" /> {t("Spend your 💰 {bones} bones in the Store", { bones: balance })}
              </button>
              <button
                onClick={onClose}
                className="text-xs font-bold text-[#386641]/70 hover:text-[#386641] cursor-pointer"
              >
                {t("Back to the park")}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
