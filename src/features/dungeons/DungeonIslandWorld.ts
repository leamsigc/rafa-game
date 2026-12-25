import * as THREE from "three";
import type { DogAction, DogBreed } from "../../types/pet";
import { Dog3D } from "../dog3d/DogModel";
import { sound } from "../../utils/audio";
import { BREED_COATS } from "./dungeonData";

export type DungeonWorldId = "green" | "snow";

// World scale — the islands are deliberately huge, roomy playgrounds for the
// real Happy model: plenty of space to run, meet NPCs and explore.
const ISLAND_R = 34;
const ISLAND_WALK_R = 33;
const BRIDGE_START = -33;
const BRIDGE_END = -46;
const ARENA_Z = -66;
const ARENA_R = 24;
const ARENA_WALK_R = 23;

// Snow Kingdom start area: a parallelogram plateau (skewed to the north),
// which flows into a causeway gate plaza and then the circular boss arena
// across the ice bridge. West/east edges are given at the south rim and
// drift by SNOW_SHEAR towards the north rim.
const SNOW_SOUTH = 30;
const SNOW_NORTH = -22;
const SNOW_WEST_S = -35;
const SNOW_EAST_S = 29;
const SNOW_SHEAR = 6;
const SNOW_ROAD_HALF = 7;

/** An interactable spot in the dungeon world. */
export interface WorldSpot {
  id: string;
  label: string;
  object: THREE.Object3D;
  radius: number;
}

export interface NearbySpot {
  id: string;
  label: string;
}

function mat(color: number, opts: THREE.MeshStandardMaterialParameters = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...opts });
}

/** Low-poly dog used for Happy and for the talking NPCs. */
function littleDog(coat: number, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const fur = mat(coat);
  const cream = mat(0xf0e2c8);
  const dark = mat(0x2b2119);
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.5, 14, 12), fur);
  body.scale.set(1, 0.85, 1.35);
  body.position.y = 0.62;
  body.castShadow = true;
  g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.33, 14, 12), fur);
  head.position.set(0, 1.15, 0.45);
  g.add(head);
  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), cream);
  snout.position.set(0, 1.08, 0.73);
  g.add(snout);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), dark);
  nose.position.set(0, 1.11, 0.87);
  g.add(nose);
  [-1, 1].forEach((s) => {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.3, 8), fur);
    ear.position.set(s * 0.24, 1.42, 0.4);
    ear.rotation.z = s * 0.3;
    g.add(ear);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), dark);
    eye.position.set(s * 0.14, 1.2, 0.72);
    g.add(eye);
    [-0.28, 0.28].forEach((pz) => {
      const paw = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.38, 8), fur);
      paw.position.set(s * 0.28, 0.2, pz);
      g.add(paw);
    });
  });
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.08, 0.55, 8), fur);
  tail.position.set(0, 0.85, -0.65);
  tail.rotation.x = -0.9;
  g.add(tail);
  g.scale.setScalar(scale);
  return g;
}

/**
 * The Happy & Dungeons overworld: a round island with a long bridge to a
 * boss arena, a green quest land with trees and a farm, talking dogs, an
 * airplane and collectible golden bones.
 */
export class DungeonIslandWorld {
  private mount: HTMLElement;
  private world: DungeonWorldId;
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private raf = 0;
  private clock = new THREE.Clock();
  private disposed = false;
  private resizeObs?: ResizeObserver;

  /** The exact same Dog3D model the main park game uses. */
  private dog!: Dog3D;
  private player!: THREE.Group;
  private playerVelocityY = 0;
  private playerOnGround = true;
  private input = { x: 0, y: 0 };
  private spots: WorldSpot[] = [];
  private npcs: { object: THREE.Object3D; dog: Dog3D; base: THREE.Vector3; phase: number }[] = [];
  private sneaky!: THREE.Group;
  private sneakyDog?: Dog3D;
  private allDogs: Dog3D[] = [];
  private sneakyBase = new THREE.Vector3(-5.5, 0, -1.5);
  private cow!: THREE.Group;
  private boss!: THREE.Group;
  private bossActive = false;
  private bossPhase: 1 | 2 = 1;
  private bossHp = 3;
  private bossTimer = 0;
  private bossState: "idle" | "entrance" | "flying" | "diving" | "stunned" | "rising" | "defeated" = "idle";
  private bossStateT = 0;
  private bossStunUntil = 0;
  private bossHitThisStun = false;
  private bossLanded = false;
  private bossFallVelocity = 0;
  private cinematicT = 0;
  private bossTarget = new THREE.Vector3(0, 5, ARENA_Z);
  private bossDefeatT = 0;
  private bossExploded = false;
  private cage!: THREE.Group;
  private cageBars!: THREE.Group;
  private brotherDog?: Dog3D;
  private brotherGroup!: THREE.Group;
  private nextSmash = 0;
  private smashUntil = 0;
  private shakeUntil = 0;
  private shockwaves: { mesh: THREE.Mesh; life: number; max: number }[] = [];
  private bones: THREE.Group[] = [];
  private plane!: THREE.Group;
  private planeBones = 0;
  private carryingBone: THREE.Object3D | null = null;
  private carryT = 0;
  /** Soft snowfall that drifts over the Snow Village. */
  private snowfall: THREE.Points | null = null;
  private snowfallSpeeds: Float32Array | null = null;

  constructor(mount: HTMLElement, breed: DogBreed, collarColor = "#e11d48", world: DungeonWorldId = "green") {
    this.mount = mount;
    this.world = world;
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(mount.clientWidth || 800, mount.clientHeight || 500);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    mount.appendChild(this.renderer.domElement);
    Object.assign(this.renderer.domElement.style, { width: "100%", height: "100%", display: "block", borderRadius: "0px" });

    this.camera = new THREE.PerspectiveCamera(52, 1, 0.1, 520);
    const sky = this.world === "snow" ? 0xc4dcea : 0x8ec9e8;
    this.scene.background = new THREE.Color(sky);
    this.scene.fog = new THREE.Fog(sky, 70, this.world === "snow" ? 190 : 220);
    this.scene.add(new THREE.AmbientLight(0xffffff, 0.92));
    const sun = new THREE.DirectionalLight(0xfff3d6, 1.5);
    sun.position.set(-18, 30, 14);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    const shadowCam = sun.shadow.camera as THREE.OrthographicCamera;
    shadowCam.left = -60;
    shadowCam.right = 60;
    shadowCam.top = 60;
    shadowCam.bottom = -60;
    shadowCam.far = 160;
    this.scene.add(sun);

    // Same model, same collar colour, same tricks as the overworld dog.
    this.dog = new Dog3D(breed, collarColor);
    this.player = this.dog.group;

    if (this.world === "snow") {
      // Snow Kingdom is a completely different map: a parallelogram start
      // plateau flowing into a circular boss arena, not the round Green Island.
      this.buildSnowVillage();
      this.buildBridgeAndArena();
      this.buildFarm();
      this.buildSnowfall();
    } else {
      this.buildIsland();
      this.buildBridgeAndArena();
      this.buildTreesAndFarm();
    }
    this.buildHorizon();
    this.buildBiomesAndLandmarks();
    this.buildNpcs();
    this.buildPlane();
    this.buildBones();
    this.buildBoss();
    this.buildCage();

    this.player.position.set(0, 0, 6);
    this.scene.add(this.player);

    this.resizeObs = new ResizeObserver(() => this.resize());
    this.resizeObs.observe(mount);
    this.resize();
    this.animate();

    // Dev-only handle for headless verification scripts.
    if (import.meta.env.DEV && typeof window !== "undefined") {
      (window as unknown as Record<string, unknown>).__dw = this;
    }
  }

  private resize() {
    const w = this.mount.clientWidth || 800;
    const h = this.mount.clientHeight || 500;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  private addSpot(id: string, label: string, object: THREE.Object3D, radius = 1.8) {
    this.spots.push({ id, label, object, radius });
  }

  /* ------------------------------------------------------------------ land */

  private buildIsland() {
    const snow = this.world === "snow";
    const ground = new THREE.Mesh(
      new THREE.CylinderGeometry(ISLAND_R, ISLAND_R + 0.4, 0.8, 48),
      [mat(snow ? 0x9fb4c4 : 0x8b5a3c), mat(snow ? 0xeaf4f8 : 0x69a94f, { roughness: 1 }), mat(snow ? 0x8fa7b8 : 0x5a3a28)]
    );
    ground.position.y = -0.4;
    ground.receiveShadow = true;
    this.scene.add(ground);
    // A soft circular plaza where Happy spawns.
    const plaza = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 4.5, 0.06, 40), mat(snow ? 0xdcecf5 : 0xd9c9a3));
    plaza.position.set(0, 0.03, 6);
    this.scene.add(plaza);
  }

  private buildBridgeAndArena() {
    const snow = this.world === "snow";
    const bridgeLen = Math.abs(BRIDGE_END - BRIDGE_START);
    const bridge = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 0.25, bridgeLen),
      snow
        ? mat(0xbfe8f7, { metalness: 0.35, roughness: 0.15 })
        : mat(0x9a6b3f)
    );
    bridge.position.set(0, -0.02, (BRIDGE_START + BRIDGE_END) / 2);
    bridge.receiveShadow = true;
    this.scene.add(bridge);

    // Snow bridge gets a frosty ice parapet with little crystal shards;
    // the Green Island keeps its simple wooden rails.
    const railCount = 9;
    for (let i = 0; i < railCount; i += 1) {
      const z = BRIDGE_START - 0.6 - (i / Math.max(1, railCount - 1)) * (bridgeLen - 1.2);
      [-1.6, 1.6].forEach((side) => {
        const rail = new THREE.Mesh(
          new THREE.BoxGeometry(0.14, snow ? 0.85 : 0.7, 0.14),
          snow ? mat(0x8fd4ea, { metalness: 0.3, roughness: 0.2 }) : mat(0x7c4a24)
        );
        rail.position.set(side, snow ? 0.42 : 0.35, z);
        this.scene.add(rail);
        if (snow && i % 2 === 0) {
          const crystal = new THREE.Mesh(
            new THREE.ConeGeometry(0.14, 0.5, 5),
            new THREE.MeshStandardMaterial({
              color: 0xd7f4ff,
              emissive: 0x6fc9e8,
              emissiveIntensity: 0.35,
              roughness: 0.1,
              metalness: 0.2,
            })
          );
          crystal.position.set(side, 0.95, z);
          this.scene.add(crystal);
        }
      });
    }

    const arena = new THREE.Mesh(
      new THREE.CylinderGeometry(ARENA_R, ARENA_R + 0.3, 0.8, 48),
      [mat(snow ? 0xa8c4d4 : 0x5c5f63), mat(snow ? 0xe4f1f7 : 0x8d9296), mat(snow ? 0x94adbd : 0x4a4d50)]
    );
    arena.position.set(0, -0.4, ARENA_Z);
    arena.receiveShadow = true;
    this.scene.add(arena);

    for (let i = 0; i < 26; i += 1) {
      const a = (i / 26) * Math.PI * 2;
      const pillar = new THREE.Mesh(
        snow
          ? new THREE.ConeGeometry(0.3, 2.4, 6)
          : new THREE.CylinderGeometry(0.22, 0.28, 1.6, 8),
        snow ? mat(0x9fdcf0, { metalness: 0.25, roughness: 0.2 }) : mat(0x6b6e72)
      );
      pillar.position.set(
        Math.cos(a) * (ARENA_R - 0.5),
        snow ? 1.2 : 0.8,
        ARENA_Z + Math.sin(a) * (ARENA_R - 0.5)
      );
      this.scene.add(pillar);
    }

    if (snow) {
      // A glowing ice ring marks the circular boss arena of the Snow Kingdom.
      const iceRing = new THREE.Mesh(
        new THREE.RingGeometry(ARENA_WALK_R - 3.4, ARENA_WALK_R - 2.4, 64),
        new THREE.MeshBasicMaterial({ color: 0x9fdcf0, transparent: true, opacity: 0.5, side: THREE.DoubleSide })
      );
      iceRing.rotation.x = -Math.PI / 2;
      iceRing.position.set(0, 0.06, ARENA_Z);
      this.scene.add(iceRing);
    }
  }

  /** One low-poly pine / leafy tree, shared by both island designs. */
  private makeDungeonTree(x: number, z: number, snowy: boolean, scale = 1): THREE.Group {
    const tree = new THREE.Group();
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.2, 0.8, 8),
      mat(snowy ? 0x5b4636 : 0x6b4423)
    );
    trunk.position.y = 0.4;
    tree.add(trunk);
    for (let t = 0; t < 2; t += 1) {
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(0.75 - t * 0.18, 1.3, 9),
        mat(snowy ? (t ? 0xe8f6fb : 0xc9e4ef) : (t ? 0x2f7d43 : 0x266b39))
      );
      cone.position.y = 1.25 + t * 0.65;
      cone.castShadow = true;
      tree.add(cone);
    }
    if (snowy) {
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.5, 9), mat(0xffffff));
      cap.position.y = 2.45;
      tree.add(cap);
    }
    tree.scale.setScalar(scale);
    tree.position.set(x, 0, z);
    return tree;
  }

  private buildTreesAndFarm() {
    const nearSpawn = (x: number, z: number) => Math.hypot(x, z - 6) < 8.5;
    // Inner ring around the spawn meadow.
    for (let i = 0; i < 18; i += 1) {
      const a = (i / 18) * Math.PI * 2;
      const r = 10 + (i % 4) * 1.5;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      if (Math.abs(x) < 3 && z > 3) continue; // keep spawn path clear
      if (nearSpawn(x, z)) continue;
      this.scene.add(this.makeDungeonTree(x, z, false, 0.9 + (i % 4) * 0.08));
    }
    // Outer forest ring: fills the bigger island out to its new shoreline.
    for (let i = 0; i < 32; i += 1) {
      const a = (i / 32) * Math.PI * 2 + 0.08;
      const r = 16 + (i % 5) * 1.6;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      if (Math.abs(x) < 3 && z > 3) continue; // keep the spawn/bridge line open
      if (nearSpawn(x, z)) continue;
      this.scene.add(this.makeDungeonTree(x, z, false, 1 + (i % 3) * 0.14));
    }
    // Third ring: the huge meadow's edge, with gaps around the landmarks.
    const landmarkCenters: [number, number][] = [
      [-18, -18], [28, -10], [27, 9], [13, 24], [-27, 10], [-14, 24],
      [28, 15], [6, -29], [-6, 26], [18, -6], [0, 28], [-26, 18], [22, 16], [-29, 2], [4, 27],
    ];
    for (let i = 0; i < 48; i += 1) {
      const a = (i / 48) * Math.PI * 2 + 0.31;
      const r = 24 + (i % 6) * 1.3;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      if (Math.abs(x) < 3.4 && z < -18) continue; // bridge road
      if (landmarkCenters.some(([lx, lz]) => Math.hypot(x - lx, z - lz) < 5.5)) continue;
      this.scene.add(this.makeDungeonTree(x, z, false, 1.05 + (i % 4) * 0.13));
    }
    this.buildFarm();
  }

  /** Farm corner with a fence and a milkable cow (or the village fire). */
  private buildFarm() {
    const snow = this.world === "snow";
    const fenceMat = mat(snow ? 0x9eb5c4 : 0xb98a52);
    for (let i = -2; i <= 2; i += 1) {
      [-1, 1].forEach((s) => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.8, 0.14), fenceMat);
        post.position.set(8 + i * 0.9, 0.4, 4 + s * 1.8);
        this.scene.add(post);
      });
    }
    this.cow = new THREE.Group();
    if (snow) {
      // Snow Village task object: the village's magic warming fire.
      const pit = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.1, 0.25, 14), mat(0x6b7280));
      pit.position.y = 0.12;
      this.cow.add(pit);
      for (let i = 0; i < 5; i += 1) {
        const a = (i / 5) * Math.PI * 2;
        const log = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 1.1, 7), mat(0x6b4423));
        log.rotation.z = Math.PI / 2;
        log.rotation.y = a;
        log.position.y = 0.28;
        this.cow.add(log);
      }
      const flame = new THREE.Mesh(
        new THREE.ConeGeometry(0.38, 0.9, 10),
        new THREE.MeshBasicMaterial({ color: 0xff9a3c, transparent: true, opacity: 0.9 })
      );
      flame.position.y = 0.8;
      this.cow.add(flame);
      const light = new THREE.PointLight(0xff8b2c, 1.4, 9);
      light.position.y = 1;
      this.cow.add(light);
    } else {
      const cowBody = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.8, 0.75), mat(0xf5f5f0));
      cowBody.position.y = 0.7;
      this.cow.add(cowBody);
      [[-0.35, 0.22], [0.35, 0.22], [-0.35, -0.22], [0.35, -0.22]].forEach(([x, z]) => {
        const spot = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 0.02), mat(0x2b2119));
        spot.position.set(x, 0.75, z * 4);
        this.cow.add(spot);
      });
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.5, 0.5), mat(0xf5f5f0));
      head.position.set(0.9, 0.85, 0);
      this.cow.add(head);
      const udder = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), mat(0xf0a0a8));
      udder.position.set(0.2, 0.32, 0.32);
      this.cow.add(udder);
    }
    this.cow.position.set(8, 0, 4);
    this.scene.add(this.cow);
    this.addSpot("cow", snow ? "Warm the village fire" : "Milk the cow", this.cow, 2.2);
  }

  /* ---------------------------------------------------------- snow village */

  /** A snow-capped log cottage with a glowing window and chimney. */
  private buildSnowCabin(x: number, z: number, rot: number, wallColor: number) {
    const g = new THREE.Group();
    const walls = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.5, 3.3), mat(wallColor));
    walls.position.y = 1.25;
    walls.castShadow = true;
    g.add(walls);

    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(2.95, 1.5, 4),
      mat(0x7c3f2a, { roughness: 0.9 })
    );
    roof.position.y = 3.05;
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    g.add(roof);

    const snowCap = new THREE.Mesh(new THREE.ConeGeometry(3.02, 0.5, 4), mat(0xffffff));
    snowCap.position.y = 3.5;
    snowCap.rotation.y = Math.PI / 4;
    g.add(snowCap);

    const door = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.4, 0.09), mat(0x4a2f1c));
    door.position.set(0, 0.7, 1.68);
    g.add(door);

    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), mat(0xf3c969, { metalness: 0.7 }));
    knob.position.set(0.27, 0.72, 1.74);
    g.add(knob);

    [-1.05, 1.05].forEach((wx) => {
      const windowMat = new THREE.MeshStandardMaterial({
        color: 0xffe2a8,
        emissive: 0xffb64d,
        emissiveIntensity: 0.9,
        roughness: 0.4,
      });
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.62, 0.07), windowMat);
      win.position.set(wx, 1.45, 1.67);
      g.add(win);
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.78, 0.05), mat(0x5b3a24));
      frame.position.set(wx, 1.45, 1.63);
      g.add(frame);
    });

    const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.38, 1.2, 0.38), mat(0x6b7280));
    chimney.position.set(1.05, 3.35, 0.55);
    chimney.castShadow = true;
    g.add(chimney);

    const snowLip = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 0.46), mat(0xffffff));
    snowLip.position.set(1.05, 3.98, 0.55);
    g.add(snowLip);

    g.position.set(x, 0, z);
    g.rotation.y = rot;
    this.scene.add(g);
  }

  /** A little lamp post with a warm, snow-dusted lantern. */
  private buildSnowLamp(x: number, z: number, withLight: boolean) {
    const g = new THREE.Group();
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 2.5, 8), mat(0x374151, { metalness: 0.3 }));
    post.position.y = 1.25;
    g.add(post);
    const lantern = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.38, 0.32),
      new THREE.MeshStandardMaterial({
        color: 0xfff1c1,
        emissive: 0xffc65c,
        emissiveIntensity: 1.1,
        roughness: 0.3,
      })
    );
    lantern.position.y = 2.62;
    g.add(lantern);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.22, 4), mat(0xffffff));
    cap.position.y = 2.91;
    cap.rotation.y = Math.PI / 4;
    g.add(cap);
    if (withLight) {
      const light = new THREE.PointLight(0xffc65c, 0.9, 7);
      light.position.y = 2.6;
      g.add(light);
    }
    g.position.set(x, 0, z);
    this.scene.add(g);
  }

  /**
   * Snow Kingdom start area: a big parallelogram plateau — a sheared slab
   * of packed snow leaning north toward the ice-bridge gate — with a
   * lamp-lit village, frozen pond and pine-lined skewed edges. Deliberately
   * nothing like the round Green Island; the boss fight beyond the bridge
   * happens in a circle.
   */
  private buildSnowVillage() {
    // The parallelogram plateau: an extruded shape so all four edges are
    // visibly skewed — snow on top, icy rock on the sides.
    const para = new THREE.Shape();
    para.moveTo(SNOW_WEST_S, -SNOW_SOUTH);
    para.lineTo(SNOW_EAST_S, -SNOW_SOUTH);
    para.lineTo(SNOW_EAST_S + SNOW_SHEAR, -SNOW_NORTH);
    para.lineTo(SNOW_WEST_S + SNOW_SHEAR, -SNOW_NORTH);
    para.closePath();
    const groundGeo = new THREE.ExtrudeGeometry(para, { depth: 0.7, bevelEnabled: false });
    groundGeo.rotateX(-Math.PI / 2); // shape (x, -z) → world x/z; extrusion → +y
    const ground = new THREE.Mesh(groundGeo, [
      mat(0xf4fbff, { roughness: 1 }),
      mat(0x8aa3b4, { roughness: 1 }),
    ]);
    ground.position.y = -0.7;
    ground.receiveShadow = true;
    this.scene.add(ground);

    // Village streets: one long avenue toward the ice bridge, one cross street.
    const pathMat = mat(0xd6e7f2, { roughness: 0.85 });
    const avenue = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.05, 52), pathMat);
    avenue.position.set(0, 0.055, 4);
    avenue.receiveShadow = true;
    this.scene.add(avenue);

    // Causeway gate plaza: a wide ice road running north off the
    // parallelogram rim, narrowing down to the ice bridge.
    const causeway = new THREE.Mesh(new THREE.BoxGeometry(SNOW_ROAD_HALF * 2, 0.06, 9), mat(0xcfe6f4, { roughness: 0.55 }));
    causeway.position.set(0, 0.04, -25.5);
    causeway.receiveShadow = true;
    this.scene.add(causeway);
    const neck = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.06, 3.4), mat(0xcfe6f4, { roughness: 0.55 }));
    neck.position.set(0, 0.04, -31.7);
    neck.receiveShadow = true;
    this.scene.add(neck);
    const cross = new THREE.Mesh(new THREE.BoxGeometry(60, 0.05, 3.6), pathMat);
    cross.position.set(0, 0.055, 6);
    cross.receiveShadow = true;
    this.scene.add(cross);

    // Central village square with the spawn plaza.
    const square = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 5.2, 0.07, 40), mat(0xdfeef8));
    square.position.set(0, 0.06, 6);
    square.receiveShadow = true;
    this.scene.add(square);

    // Ring of cottages facing the square.
    this.buildSnowCabin(-10.5, 9.8, 0.42, 0x7a4a2f);
    this.buildSnowCabin(10.5, 9.8, -0.42, 0x8a5a3b);
    this.buildSnowCabin(-11.4, 1.0, Math.PI / 2, 0x6b4226);
    this.buildSnowCabin(11.4, 1.0, -Math.PI / 2, 0x7c4a2c);
    this.buildSnowCabin(-8.2, -8.8, 0.2, 0x8a5a3b);
    this.buildSnowCabin(8.2, -8.8, -0.2, 0x7a4a2f);
    // Outskirts cottages for the bigger village.
    this.buildSnowCabin(-24, 24, 0.7, 0x8a5a3b);
    this.buildSnowCabin(24, 24, -0.7, 0x7a4a2f);
    this.buildSnowCabin(-24, -18, -0.3, 0x7c4a2c);
    this.buildSnowCabin(24, -18, 0.3, 0x6b4226);

    // Frozen pond on the east side of the village.
    const pond = new THREE.Mesh(
      new THREE.CircleGeometry(4.2, 40),
      new THREE.MeshStandardMaterial({
        color: 0xbfe9f7,
        metalness: 0.35,
        roughness: 0.08,
        envMapIntensity: 0.6,
      })
    );
    pond.rotation.x = -Math.PI / 2;
    pond.position.set(13.6, 0.09, 14.2);
    this.scene.add(pond);
    const pondRim = new THREE.Mesh(
      new THREE.TorusGeometry(4.2, 0.22, 8, 40),
      mat(0xe8f6fb, { roughness: 0.9 })
    );
    pondRim.rotation.x = -Math.PI / 2;
    pondRim.position.set(13.6, 0.1, 14.2);
    this.scene.add(pondRim);
    // Ice cracks.
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * Math.PI * 2 + 0.4;
      const crack = new THREE.Mesh(
        new THREE.BoxGeometry(0.05, 0.01, 1.8 + (i % 3) * 0.7),
        new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 })
      );
      crack.rotation.y = a;
      crack.position.set(13.6 + Math.cos(a) * 1.2, 0.11, 14.2 + Math.sin(a) * 1.2);
      this.scene.add(crack);
    }

    // Snowman beside the square.
    const snowman = new THREE.Group();
    const snowMat = mat(0xffffff, { roughness: 0.95 });
    const bottom = new THREE.Mesh(new THREE.SphereGeometry(0.62, 14, 12), snowMat);
    bottom.position.y = 0.62;
    snowman.add(bottom);
    const middle = new THREE.Mesh(new THREE.SphereGeometry(0.45, 14, 12), snowMat);
    middle.position.y = 1.38;
    snowman.add(middle);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 12), snowMat);
    head.position.y = 1.95;
    snowman.add(head);
    [-1, 1].forEach((s) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), mat(0x1f2937));
      eye.position.set(s * 0.11, 2.0, 0.28);
      snowman.add(eye);
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 6), mat(0x6b4423));
      arm.position.set(s * 0.7, 1.5, 0);
      arm.rotation.z = s * 1.15;
      snowman.add(arm);
    });
    const carrot = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.34, 8), mat(0xf97316));
    carrot.rotation.x = Math.PI / 2;
    carrot.position.set(0, 1.95, 0.38);
    snowman.add(carrot);
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.09, 6, 16), mat(0xdc2626));
    scarf.rotation.x = Math.PI / 2;
    scarf.position.y = 1.72;
    snowman.add(scarf);
    snowman.position.set(-4.6, 0.08, 12.6);
    this.scene.add(snowman);

    // Lamp-lit avenue.
    this.buildSnowLamp(-2.9, 11.5, false);
    this.buildSnowLamp(2.9, 11.5, true);
    this.buildSnowLamp(-2.9, 0.5, true);
    this.buildSnowLamp(2.9, 0.5, false);
    this.buildSnowLamp(-2.9, -10.5, false);
    this.buildSnowLamp(2.9, -10.5, false);

    // The parallelogram reads at a glance: pines and icy boulders line the
    // four skewed edges. The north edge stays open where the causeway runs
    // out to the ice bridge; the south edge stays open for the dock.
    const iceRock = mat(0xa9c3d3, { roughness: 0.95 });
    const paraCorners: [number, number][] = [
      [SNOW_WEST_S, SNOW_SOUTH],
      [SNOW_EAST_S, SNOW_SOUTH],
      [SNOW_EAST_S + SNOW_SHEAR, SNOW_NORTH],
      [SNOW_WEST_S + SNOW_SHEAR, SNOW_NORTH],
    ];
    const keepOut: [number, number, number][] = [
      [-27, 10, 6],    // waterfall
      [-26, 18, 4],    // fishing dock
      [-29, 2, 4],     // sunrise dock
      [-18, -18, 5],   // the Old Oak
      [-14, 24, 4.5],  // mushroom grove
      [13, 24, 4],     // harbour bell
      [28, -10, 5.5],  // stone circle
      [27, 9, 5],      // rocky ridge
      [28, 15, 4.5],   // lighthouse
    ];
    for (let e = 0; e < 4; e += 1) {
      const [ax, az] = paraCorners[e];
      const [bx, bz] = paraCorners[(e + 1) % 4];
      const len = Math.hypot(bx - ax, bz - az) || 1;
      // Inward normal of the rim (corners run counter-clockwise).
      const ix = (bz - az) / len;
      const iz = -(bx - ax) / len;
      const steps = Math.max(2, Math.round(len / 4.6));
      for (let i = 0; i <= steps; i += 1) {
        const t = i / steps;
        const ex = ax + (bx - ax) * t;
        const ez = az + (bz - az) * t;
        if (ez < SNOW_NORTH + 2 && Math.abs(ex) < SNOW_ROAD_HALF + 2.5) continue; // causeway gap
        if (ez > SNOW_SOUTH - 2 && Math.abs(ex) < 9) continue; // dock, board & chests
        const px = ex + ix * 2.1;
        const pz = ez + iz * 2.1;
        if (keepOut.some(([kx, kz, kr]) => Math.hypot(px - kx, pz - kz) < kr)) continue;
        if (i % 2 === 0) {
          this.scene.add(this.makeDungeonTree(px, pz, true, 1.05 + (i % 3) * 0.18));
        } else {
          const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(1.4 + (i % 4) * 0.35, 0), iceRock);
          rock.position.set(px, 0.9 + (i % 3) * 0.5, pz);
          rock.rotation.set(i * 0.7, i * 1.3, i * 0.4);
          rock.castShadow = true;
          this.scene.add(rock);
          const cap = new THREE.Mesh(new THREE.ConeGeometry(0.85, 0.5, 6), mat(0xffffff));
          cap.position.set(px, 2.2 + (i % 3) * 0.5, pz);
          this.scene.add(cap);
        }
      }
    }

    // Pines clustered between the cottages.
    [
      [-16, 15, 1.2], [16, 4, 1.1], [-16.5, -6, 1.3], [16.5, -7, 1.15],
      [-6, 16.5, 1.0], [6, 16.5, 1.05], [-14, -15, 1.25], [14, -15, 1.2],
      [-26, 28, 1.35], [26, 28, 1.2], [-20, -17, 1.3], [20, -17, 1.25],
    ].forEach(([x, z, s]) => this.scene.add(this.makeDungeonTree(x, z, true, s)));

    // Drifted snowbanks hugging the skewed rim.
    for (let i = 0; i < 26; i += 1) {
      const e = Math.min(3, Math.floor((i / 26) * 4));
      const [ax, az] = paraCorners[e];
      const [bx, bz] = paraCorners[(e + 1) % 4];
      const t = ((i / 26) * 4) % 1;
      const bankX = ax + (bx - ax) * t;
      const bankZ = az + (bz - az) * t;
      if (bankZ < SNOW_NORTH + 1 && Math.abs(bankX) < 8) continue; // keep the causeway mouth clear
      const bank = new THREE.Mesh(new THREE.SphereGeometry(1.1, 10, 8), mat(0xf4fbff, { roughness: 1 }));
      bank.scale.set(1.8, 0.4, 1.1);
      bank.position.set(bankX, 0.12, bankZ);
      bank.receiveShadow = true;
      this.scene.add(bank);
    }

    // Ice-cave gate over the north road to the boss arena.
    [-1, 1].forEach((s) => {
      const pillarRock = new THREE.Mesh(new THREE.DodecahedronGeometry(3.4, 0), iceRock);
      pillarRock.position.set(s * 7.2, 3.4, -37);
      pillarRock.scale.set(1, 1.6, 1.2);
      pillarRock.castShadow = true;
      this.scene.add(pillarRock);
      for (let i = 0; i < 3; i += 1) {
        const icicle = new THREE.Mesh(
          new THREE.ConeGeometry(0.35 - i * 0.06, 1.6 + i * 0.4, 6),
          mat(0xd8f2fb, { roughness: 0.15, metalness: 0.2 })
        );
        icicle.position.set(s * (5.2 + i * 1.1), 7.4, -36.4);
        icicle.rotation.z = Math.PI;
        this.scene.add(icicle);
      }
    });
    const gate = new THREE.Mesh(new THREE.BoxGeometry(17, 2.2, 5), iceRock);
    gate.position.set(0, 8.6, -37);
    gate.castShadow = true;
    this.scene.add(gate);
    const gateSnow = new THREE.Mesh(new THREE.BoxGeometry(17.6, 0.5, 5.4), mat(0xffffff));
    gateSnow.position.set(0, 9.8, -37);
    this.scene.add(gateSnow);
    // Frozen stream running across the village square.
    const stream = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 0.04, 30),
      new THREE.MeshStandardMaterial({ color: 0xbfe9f7, metalness: 0.3, roughness: 0.1, transparent: true, opacity: 0.85 })
    );
    stream.position.set(-17, 0.06, 8);
    stream.rotation.y = 0.4;
    this.scene.add(stream);
  }

  /** Gentle drifting snowfall over the Snow Village. */
  private buildSnowfall() {
    const count = 850;
    const positions = new Float32Array(count * 3);
    const speeds = new Float32Array(count);
    for (let i = 0; i < count; i += 1) {
      positions[i * 3] = -40 + Math.random() * 80;
      positions[i * 3 + 1] = Math.random() * 16;
      positions[i * 3 + 2] = -70 + Math.random() * 104;
      speeds[i] = 0.7 + Math.random() * 1.7;
    }
    const geom = new THREE.BufferGeometry();
    geom.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const material = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.13,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    });
    const points = new THREE.Points(geom, material);
    points.frustumCulled = false;
    this.scene.add(points);
    this.snowfall = points;
    this.snowfallSpeeds = speeds;
  }

  /* ------------------------------------------------------- horizon & biomes */

  /**
   * A real horizon: the island sits in a wide lake/sea with a distant wooded
   * shore and low hills beyond, so it never feels like a floating disc.
   */
  private buildHorizon() {
    const snow = this.world === "snow";
    const sea = new THREE.Mesh(
      new THREE.CircleGeometry(260, 72),
      mat(snow ? 0xbfe0ee : 0x2f6f7e, { roughness: 0.35, metalness: 0.15 })
    );
    sea.rotation.x = -Math.PI / 2;
    sea.position.y = -1.1;
    this.scene.add(sea);

    // Distant shore: a wide dark-green (or snowy) band beyond the water.
    const shore = new THREE.Mesh(
      new THREE.RingGeometry(48, 240, 80),
      mat(snow ? 0xe8f4fa : 0x2a5531, { roughness: 1 })
    );
    shore.rotation.x = -Math.PI / 2;
    shore.position.y = -0.98;
    this.scene.add(shore);

    // Wooded horizon line.
    for (let i = 0; i < 96; i += 1) {
      const a = (i / 96) * Math.PI * 2 + (i % 3) * 0.03;
      const r = 51 + ((i * 37) % 14);
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      // The cave arena stays clear — it's a cave, not a wilderness.
      if (Math.hypot(x, z - ARENA_Z) < ARENA_R + 4) continue;
      const tree = this.makeDungeonTree(x, z, snow, 1.7 + ((i * 29) % 14) / 10);
      tree.position.y = -0.92;
      this.scene.add(tree);
    }

    // Low distant hills / mountains behind the trees.
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2 + 0.2;
      const r = 90 + (i % 4) * 14;
      const h = 10 + (i % 3) * 6;
      const hill = new THREE.Mesh(
        new THREE.ConeGeometry(18 + (i % 4) * 5, h, 5),
        mat(snow ? 0xcfe5f0 : 0x3f6b48, { roughness: 1 })
      );
      hill.position.set(Math.cos(a) * r, -0.9 + h / 2, Math.sin(a) * r);
      hill.rotation.y = a;
      this.scene.add(hill);
      if (snow) {
        const cap = new THREE.Mesh(new THREE.ConeGeometry(9 + (i % 3) * 2, h * 0.35, 5), mat(0xffffff));
        cap.position.set(hill.position.x, -0.9 + h * 0.82, hill.position.z);
        cap.rotation.y = a;
        this.scene.add(cap);
      }
    }
  }

  /** Ground patches that make the big island read as several biomes. */
  private buildBiomesAndLandmarks() {
    const snow = this.world === "snow";
    const patch = (x: number, z: number, rx: number, rz: number, color: number, opacity = 0.38) => {
      const p = new THREE.Mesh(
        new THREE.CircleGeometry(1, 40),
        new THREE.MeshStandardMaterial({ color, transparent: true, opacity, roughness: 1, depthWrite: false })
      );
      p.rotation.x = -Math.PI / 2;
      p.scale.set(rx, rz, 1);
      p.position.set(x, 0.045, z);
      p.receiveShadow = true;
      this.scene.add(p);
    };

    // Sandy shore ring (the round Green Island only).
    if (!snow) {
      const beach = new THREE.Mesh(
        new THREE.RingGeometry(29.5, ISLAND_R + 0.4, 72),
        mat(0xd9c49a, { roughness: 1 })
      );
      beach.rotation.x = -Math.PI / 2;
      beach.position.y = 0.05;
      beach.receiveShadow = true;
      this.scene.add(beach);
    }

    // Biome tints.
    patch(-19, -15, 15, 13, snow ? 0xdcecf5 : 0x2f6b36, 0.4);   // deep wood
    patch(27, 6, 9, 13, snow ? 0x9fb2c2 : 0x6e6a64, 0.35);      // rocky ridge
    patch(11, 5, 10, 9, snow ? 0xa8b6c2 : 0x7a5a34, 0.3);       // farmland
    patch(0, 12, 13, 9, snow ? 0xeef8fd : 0x76bf4f, 0.3);       // meadow
    patch(-25, 17, 7, 7, snow ? 0xbfe0ee : 0x3f7c8c, 0.25);     // pond / lake

    /* ---- 15 dock-job landmarks ---- */

    // 1. The Old Oak (huge tree).
    const oak = this.makeDungeonTree(-18, -18, snow, 3.1);
    this.scene.add(oak);
    this.addSpot("lm_oak", "The Old Oak", oak, 5);

    // 2. Stone circle.
    const stones = new THREE.Group();
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      const stone = new THREE.Mesh(
        new THREE.BoxGeometry(0.9, 2.2 + (i % 3) * 0.4, 0.6),
        mat(snow ? 0xa8b8c4 : 0x8a8f96, { roughness: 0.95 })
      );
      stone.position.set(Math.cos(a) * 4, 1.1, Math.sin(a) * 4);
      stone.rotation.y = a;
      stone.castShadow = true;
      stones.add(stone);
      if (snow) {
        const cap = new THREE.Mesh(new THREE.BoxGeometry(1, 0.2, 0.7), mat(0xffffff));
        cap.position.set(stone.position.x, 2.3, stone.position.z);
        cap.rotation.y = a;
        stones.add(cap);
      }
    }
    stones.position.set(28, 0, -10);
    this.scene.add(stones);
    this.addSpot("lm_stones", "The Stone Circle", stones, 5.5);

    // 3. Rocky ridge.
    const ridge = new THREE.Group();
    [
      [0, 0, 2.8], [2.4, 0, 2.1], [-2.4, 0, 2.3], [1.2, 2.1, 1.8], [-1.4, 2, 1.6],
    ].forEach(([x, y, s], i) => {
      const rock = new THREE.Mesh(
        new THREE.DodecahedronGeometry(s, 0),
        mat(snow ? 0xd6ecf6 : 0x77736e, { roughness: 1 })
      );
      rock.position.set(x, y + 1, 0);
      rock.rotation.set(i, i * 1.7, i * 0.6);
      rock.castShadow = true;
      ridge.add(rock);
    });
    ridge.position.set(27, 0, 9);
    this.scene.add(ridge);
    this.addSpot("lm_ridge", "The Rocky Ridge", ridge, 5.5);

    // 4. Harbour bell.
    const bell = new THREE.Group();
    const bellPost = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 3.2, 8), mat(0x6b4423));
    bellPost.position.y = 1.6;
    bell.add(bellPost);
    const bellTop = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.18, 0.18), mat(0x6b4423));
    bellTop.position.y = 3.15;
    bell.add(bellTop);
    const bellBody = new THREE.Mesh(
      new THREE.ConeGeometry(0.55, 1.1, 14, 1, true),
      new THREE.MeshStandardMaterial({ color: 0xf2c14e, metalness: 0.7, roughness: 0.3, side: THREE.DoubleSide })
    );
    bellBody.position.set(0.6, 2.55, 0);
    bell.add(bellBody);
    bell.position.set(13, 0, 24);
    this.scene.add(bell);
    this.addSpot("lm_bell", "Ring the Harbour Bell", bell, 4.5);

    // 5. Waterfall.
    const falls = new THREE.Group();
    const cliff = new THREE.Mesh(new THREE.BoxGeometry(7, 7, 2.2), mat(snow ? 0xa9c3d3 : 0x6b6e72, { roughness: 1 }));
    cliff.position.set(0, 3.3, -1.2);
    cliff.castShadow = true;
    falls.add(cliff);
    const water = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 5.6, 0.35),
      new THREE.MeshStandardMaterial({ color: 0x7fd7ea, transparent: true, opacity: 0.85, roughness: 0.15, metalness: 0.2 })
    );
    water.position.set(0.6, 2.8, 0.05);
    falls.add(water);
    const pool = new THREE.Mesh(
      new THREE.CylinderGeometry(3.1, 3.1, 0.14, 28),
      new THREE.MeshStandardMaterial({ color: 0x5fc4df, transparent: true, opacity: 0.8, roughness: 0.1, metalness: 0.3 })
    );
    pool.position.set(0.6, 0.1, 2.2);
    falls.add(pool);
    for (let i = 0; i < 5; i += 1) {
      const foam = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), mat(0xffffff));
      foam.position.set(0.6 + (Math.random() - 0.5) * 2.2, 0.25, 2.2 + (Math.random() - 0.5) * 2.2);
      falls.add(foam);
    }
    falls.position.set(-27, 0, 10);
    this.scene.add(falls);
    this.addSpot("lm_waterfall", "The Waterfall", falls, 5.5);

    // 6. Mushroom grove.
    const shrooms = new THREE.Group();
    for (let i = 0; i < 6; i += 1) {
      const s = 0.7 + (i % 3) * 0.3;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.13 * s, 0.18 * s, 0.8 * s, 8), mat(0xf0e2c8));
      stem.position.set((i - 2.5) * 0.9, 0.4 * s, (i % 2) * 0.8);
      shrooms.add(stem);
      const cap = new THREE.Mesh(
        new THREE.SphereGeometry(0.45 * s, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2),
        mat(0xef476f, { emissive: 0x8a1c37, emissiveIntensity: 0.35 })
      );
      cap.position.set(stem.position.x, 0.8 * s, stem.position.z);
      shrooms.add(cap);
    }
    shrooms.position.set(-14, 0, 24);
    this.scene.add(shrooms);
    this.addSpot("lm_shrooms", "The Mushroom Grove", shrooms, 5);

    // 7. Lighthouse.
    const lighthouse = new THREE.Group();
    for (let i = 0; i < 4; i += 1) {
      const seg = new THREE.Mesh(
        new THREE.CylinderGeometry(1.55 - i * 0.18, 1.7 - i * 0.18, 2.1, 18),
        mat(i % 2 === 0 ? 0xf8f8f4 : 0xbc4749)
      );
      seg.position.y = 1.05 + i * 2.1;
      seg.castShadow = true;
      lighthouse.add(seg);
    }
    const lamp = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 0.95, 1.4, 14),
      new THREE.MeshStandardMaterial({ color: 0xfff1c1, emissive: 0xffc65c, emissiveIntensity: 1.2, roughness: 0.2 })
    );
    lamp.position.y = 9.1;
    lighthouse.add(lamp);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.2, 1.2, 14), mat(0xbc4749));
    roof.position.y = 10.3;
    lighthouse.add(roof);
    const light = new THREE.PointLight(0xffc65c, 1.2, 26);
    light.position.y = 9.1;
    lighthouse.add(light);
    lighthouse.position.set(28, 0, 15);
    this.scene.add(lighthouse);
    this.addSpot("lm_lighthouse", "Lighthouse Point", lighthouse, 5.5);

    // 8. North rune marker.
    const rune = new THREE.Group();
    const runeStone = new THREE.Mesh(new THREE.BoxGeometry(1.4, 3.4, 0.7), mat(snow ? 0x9fb2c2 : 0x77736e));
    runeStone.position.y = 1.7;
    runeStone.castShadow = true;
    rune.add(runeStone);
    const runeGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(0.8, 2),
      new THREE.MeshBasicMaterial({ color: snow ? 0x81d4fa : 0x9be27a })
    );
    runeGlow.position.set(0, 1.8, 0.37);
    rune.add(runeGlow);
    rune.position.set(6, 0, -29);
    this.scene.add(rune);
    this.addSpot("lm_north", "The North Rune", rune, 4);

    // 9 + 10. Treasure chests.
    this.makeChest("lm_chest1", "Open the hidden chest", -6, 26);
    this.makeChest("lm_chest2", "Open the farmer's chest", 18, -6);

    /* ---- different kinds of docks everywhere ---- */
    this.buildDock("dock_main", "The Dock Jobs board", 0, 28, 0, "wood");
    this.buildDock("dock_fish", "Walk the fishing dock", -26, 18, 0.5, "wood");
    this.buildDock("dock_stone", "The Old Stone Pier", 22, 16, -0.7, "stone");
    this.buildDock("dock_sunrise", "The Sunrise Dock", -29, 2, 1.2, "ice");

    // The dock jobs board on the main pier.
    const board = new THREE.Group();
    [-1.5, 1.5].forEach((bx) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.6, 0.16), mat(0x6b4423));
      post.position.set(bx, 1.3, 0);
      board.add(post);
    });
    const panel = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2, 0.12), mat(0x9a6b3f));
    panel.position.y = 2.1;
    board.add(panel);
    for (let i = 0; i < 3; i += 1) {
      const paper = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.9), mat(0xf2e8cf));
      paper.position.set(-1 + i * 1, 2.05 + (i % 2) * 0.1, 0.08);
      board.add(paper);
    }
    board.position.set(4, 0, 27.2);
    board.rotation.y = -0.2;
    this.scene.add(board);
    this.addSpot("quest_board", "Read the Dock Jobs board", board, 3.4);
  }

  private makeChest(id: string, label: string, x: number, z: number) {
    const chest = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.9, 1.1), mat(0x7a4a2f));
    base.position.y = 0.45;
    chest.add(base);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.4, 1.2), mat(0x9a6b3f));
    lid.position.set(0, 1.0, -0.08);
    lid.rotation.x = -0.25;
    chest.add(lid);
    [-0.55, 0.55].forEach((bx) => {
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.95, 1.14), mat(0xf2c14e, { metalness: 0.7 }));
      band.position.set(bx, 0.45, 0);
      chest.add(band);
    });
    const glow = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 8, 6),
      new THREE.MeshBasicMaterial({ color: 0xffe08a })
    );
    glow.position.set(0, 1.18, 0.2);
    chest.add(glow);
    chest.position.set(x, 0, z);
    this.scene.add(chest);
    this.addSpot(id, label, chest, 3.2);
  }

  /** Wooden / stone / ice piers. Each is a landmark with its own flavour. */
  private buildDock(id: string, label: string, x: number, z: number, rot: number, kind: "wood" | "stone" | "ice") {
    const g = new THREE.Group();
    const deckMat =
      kind === "stone"
        ? mat(0x8b8f96, { roughness: 0.9 })
        : kind === "ice"
        ? mat(0xbfe8f7, { metalness: 0.3, roughness: 0.15 })
        : mat(0x9a6b3f, { roughness: 0.9 });
    const deck = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.2, 10), deckMat);
    deck.position.set(0, 0.12, 5);
    deck.receiveShadow = true;
    g.add(deck);
    for (let i = 0; i < 6; i += 1) {
      const plank = new THREE.Mesh(
        new THREE.BoxGeometry(4.4, 0.06, 0.12),
        mat(kind === "stone" ? 0x6f747a : kind === "ice" ? 0xe8f6fb : 0x7c4a24)
      );
      plank.position.set(0, 0.24, 1 + i * 1.55);
      g.add(plank);
    }
    [[-2, 1], [2, 1], [-2, 9], [2, 9]].forEach(([px, pz]) => {
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.13, 0.16, 2.2, 8),
        mat(kind === "ice" ? 0x9fdcf0 : 0x6b4423)
      );
      post.position.set(px, 0.2, pz);
      g.add(post);
    });
    const lamp = new THREE.Mesh(
      new THREE.BoxGeometry(0.3, 0.34, 0.3),
      new THREE.MeshStandardMaterial({ color: 0xfff1c1, emissive: 0xffc65c, emissiveIntensity: 1 })
    );
    lamp.position.set(0, 1.5, 9.4);
    g.add(lamp);
    const lampPost = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.4, 6), mat(0x374151));
    lampPost.position.set(0, 0.85, 9.4);
    g.add(lampPost);
    g.position.set(x, 0, z);
    g.rotation.y = rot;
    this.scene.add(g);
    this.addSpot(id, label, g, 5.2);
  }

  /** The fifth cage with Happy's brother, revealed after the golem falls. */
  private buildCage() {
    this.cage = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(2, 2.2, 0.25, 18), mat(0x5b6169, { metalness: 0.4 }));
    base.position.y = 0.12;
    this.cage.add(base);

    this.cageBars = new THREE.Group();
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      const bar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.07, 0.07, 2.6, 6),
        mat(0x6b7280, { metalness: 0.6, roughness: 0.35 })
      );
      bar.position.set(Math.cos(a) * 1.75, 1.3, Math.sin(a) * 1.75);
      this.cageBars.add(bar);
    }
    const ringTop = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.08, 6, 24), mat(0x6b7280, { metalness: 0.6 }));
    ringTop.rotation.x = Math.PI / 2;
    ringTop.position.y = 2.6;
    this.cageBars.add(ringTop);
    this.cage.add(this.cageBars);

    this.brotherDog = new Dog3D("golden", "#d2a15a");
    this.brotherGroup = this.brotherDog.group;
    this.brotherGroup.scale.setScalar(0.9);
    this.brotherGroup.rotation.y = Math.PI;
    this.cage.add(this.brotherGroup);

    this.cage.position.set(0, 0, ARENA_Z + 10);
    this.cage.visible = false;
    this.scene.add(this.cage);
  }

  private buildNpcs() {
    const place = (id: string, label: string, breed: DogBreed, collar: string, x: number, z: number, wander = false) => {
      // Real overworld Happy model for every dog in the dungeon.
      const dog = new Dog3D(breed, collar);
      const npc = dog.group;
      npc.scale.setScalar(0.95);
      npc.position.set(x, 0, z);
      npc.rotation.y = Math.PI;
      this.scene.add(npc);
      this.allDogs.push(dog);
      this.addSpot(id, label, npc, 2.2);
      if (wander) this.npcs.push({ object: npc, dog, base: new THREE.Vector3(x, 0, z), phase: Math.random() * 10 });
    };
    place("npc_boss", "Talk to the guarding pup", "chocolate", "#8d6e63", 0, 3.4);
    place("npc_sneaky", "Talk to the nervous pup", "husky", "#9e9e9e", -6, 1.2);
    place("npc_farmer", "Talk to Farmer Biscuit", "golden", "#d2a15a", 8, 7);
    // Wandering townsfolk who offer a friendly hint when talked to.
    place("npc_town1", "Chat with a park pup", "dalmatian", "#bcaaa4", -5, 8, true);
    place("npc_town2", "Chat with a curious pup", "corgi", "#90a4ae", 5, -2, true);
    place("npc_town3", "Chat with a sleepy pup", "chocolate", "#a1887f", 9, -4, true);

    this.sneakyBase.set(-8, 0, -2);
    this.sneakyDog = new Dog3D("chocolate", "#3f2b20");
    this.sneaky = this.sneakyDog.group;
    this.sneaky.scale.setScalar(0.75);
    this.allDogs.push(this.sneakyDog);
    this.sneaky.position.copy(this.sneakyBase);
    this.scene.add(this.sneaky);
    this.addSpot("sneaky_dog", "Catch the sneaky pup!", this.sneaky, 1.7);
    this.sneaky.visible = false;
  }

  private buildPlane() {
    this.plane = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.42, 3.4, 14), mat(0xe2e8f0, { metalness: 0.4 }));
    body.rotation.x = Math.PI / 2;
    this.plane.add(body);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.5, 14, 10), mat(0xbc4749));
    nose.position.z = 1.7;
    this.plane.add(nose);
    [-1, 1].forEach((s) => {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.12, 0.9), mat(0xf2e8cf));
      wing.position.set(s * 2.1, 0.05, 0.15);
      this.plane.add(wing);
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.12, 10), mat(0x1f2937));
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(s * 0.9, -0.5, 0.6);
      this.plane.add(wheel);
    });
    const tail = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.1, 0.6), mat(0xf2e8cf));
    tail.position.z = -1.3;
    this.plane.add(tail);
    const prop = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.8, 0.08), mat(0x6b7280));
    prop.position.z = 2.05;
    this.plane.add(prop);
    this.plane.position.set(
      this.world === "snow" ? -13.5 : -9,
      0.35,
      this.world === "snow" ? 15.2 : 1.2
    );
    this.plane.rotation.y = -0.5;
    this.scene.add(this.plane);
    this.addSpot("plane", "Load golden bones into the plane", this.plane, 2.6);
  }

  private buildBones() {
    for (let i = 0; i < 3; i += 1) {
      const b = new THREE.Group();
      const shaft = new THREE.Mesh(
        new THREE.CylinderGeometry(0.09, 0.09, 0.5, 8),
        new THREE.MeshStandardMaterial({ color: 0xffd24a, emissive: 0xb8860b, emissiveIntensity: 0.5, metalness: 0.6 })
      );
      shaft.rotation.z = Math.PI / 2;
      b.add(shaft);
      [-0.26, 0.26].forEach((x) => {
        [-0.09, 0.09].forEach((z) => {
          const knob = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), mat(0xffd24a, { metalness: 0.6 }));
          knob.position.set(x, 0, z);
          b.add(knob);
        });
      });
      b.position.set(2 + i * 1.3, 0.5, 6 + (i % 2) * 0.6);
      b.visible = false;
      this.scene.add(b);
      this.bones.push(b);
      this.addSpot(`bone_${i + 1}`, "Pick up a golden bone", b, 1.5);
    }
  }

  private buildBoss() {
    this.boss = new THREE.Group();
    const snowy = this.world === "snow";
    const rock = mat(snowy ? 0xd6ecf6 : 0x6d6a66, { roughness: 1 });
    const body = new THREE.Mesh(new THREE.DodecahedronGeometry(1.5, 0), rock);
    body.scale.set(1.2, 1, 1.1);
    body.position.y = 1.5;
    body.castShadow = true;
    this.boss.add(body);
    const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.9, 0), rock);
    head.position.set(0, 2.6, 0.9);
    this.boss.add(head);
    [-1, 1].forEach((s) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), mat(0xff3b30, { emissive: 0xff3b30, emissiveIntensity: 1 }));
      eye.position.set(s * 0.32, 2.7, 1.65);
      this.boss.add(eye);
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.7, 6), mat(0x4b4845));
      horn.position.set(s * 0.6, 3.4, 0.8);
      this.boss.add(horn);
    });
    this.boss.scale.setScalar(1.4);
    this.boss.position.set(0, 0, ARENA_Z);
    this.boss.visible = false;
    this.scene.add(this.boss);
    this.addSpot("boss", snowy ? "Jump on the Snow Golem!" : "Jump on the Cave Golem!", this.boss, 3.2);

    // A rocky cave mouth at the end of the bridge houses the golem.
    const caveRock = mat(snowy ? 0xa9c3d3 : 0x595653, { roughness: 1 });
    [-1, 1].forEach((s) => {
      for (let i = 0; i < 3; i += 1) {
        const chunk = new THREE.Mesh(new THREE.DodecahedronGeometry(3 - i * 0.35, 0), caveRock);
        chunk.position.set(s * (10 + i * 1.2), 1.8 + i * 0.9, ARENA_Z - 2 + i * 0.9);
        chunk.rotation.set(i * 0.6, i, s * 0.3);
        chunk.castShadow = true;
        this.scene.add(chunk);
      }
      const wall = new THREE.Mesh(new THREE.BoxGeometry(2.2, 9, 7), caveRock);
      wall.position.set(s * 14.5, 5.2, ARENA_Z - 3);
      wall.castShadow = true;
      this.scene.add(wall);
    });
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(31, 2.6, 8), caveRock);
    lintel.position.set(0, 10, ARENA_Z - 3);
    lintel.castShadow = true;
    this.scene.add(lintel);
    const mouth = new THREE.Mesh(
      new THREE.PlaneGeometry(25, 10),
      new THREE.MeshBasicMaterial({ color: snowy ? 0x1d3446 : 0x141414 })
    );
    mouth.position.set(0, 5, ARENA_Z - 7.9);
    this.scene.add(mouth);
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(5.4, 1.2),
      new THREE.MeshBasicMaterial({ color: snowy ? 0x81d4fa : 0xf59e0b })
    );
    sign.position.set(0, 11.4, ARENA_Z - 7.85);
    this.scene.add(sign);

    // Cave-roof stalactites: the golem drops between them from the ceiling.
    const stalMat = mat(snowy ? 0xbcd6e4 : 0x4d4a47, { roughness: 1 });
    for (let i = 0; i < 9; i += 1) {
      const a = (i / 9) * Math.PI * 2;
      const r = ARENA_R - 5;
      const stal = new THREE.Mesh(new THREE.ConeGeometry(1.1, 5 + (i % 3), 6), stalMat);
      stal.position.set(Math.cos(a) * r, 12.5, ARENA_Z + Math.sin(a) * r);
      stal.rotation.z = Math.PI;
      stal.castShadow = true;
      this.scene.add(stal);
    }
  }

  /* -------------------------------------------------------------- controls */

  setInput(x: number, y: number) {
    this.input.x = x;
    this.input.y = y;
  }

  jump(): boolean {
    if (!this.playerOnGround) return false;
    this.playerVelocityY = 8.2;
    this.playerOnGround = false;
    this.dog.setAction("jump", 0.6);
    sound.playBark("high");
    return true;
  }

  /** Nearest interactable within range, or null. */
  nearby(): NearbySpot | null {
    let best: NearbySpot | null = null;
    let bestD = Infinity;
    this.spots.forEach((s) => {
      const o = s.object;
      if (!o.visible) return;
      const d = Math.hypot(o.position.x - this.player.position.x, o.position.z - this.player.position.z);
      if (d < s.radius && d < bestD) {
        best = { id: s.id, label: s.label };
        bestD = d;
      }
    });
    return best;
  }

  showSneaky(visible: boolean) {
    this.sneaky.visible = visible;
  }
  /** Reveal the next unrevealed bone mesh on this island (chain grants). */
  showNextBone() {
    const b = this.bones.find((x) => !x.visible);
    if (b) b.visible = true;
  }
  /** Hide the bone mesh for spot "bone_<index+1>" (per-island numbering). */
  hideBone(index: number) {
    const b = this.bones[index];
    if (b) b.visible = false;
  }
  /**
   * After a refunded plane load, make sure the not-yet-collected bones are
   * pickable again — the loading carry-gag hides one mesh for its flight,
   * and a refund must not leave the island missing bones.
   */
  restoreBoneMeshes(collectedCount: number) {
    let need = Math.max(0, this.bones.length - collectedCount);
    for (const b of this.bones) {
      if (need <= 0) break;
      if (!b.visible) {
        b.visible = true;
        need -= 1;
      }
    }
  }
  setPlaneBones(count: number) {
    this.planeBones = count;
  }
  /**
   * The golem drops out of the cave roof while the camera flies in from the
   * floor of the arena. After it lands it lies stunned for a moment.
   */
  bossEntrance() {
    this.bossActive = true;
    this.bossPhase = 1;
    this.bossHp = 3;
    this.bossTimer = 0;
    this.bossState = "entrance";
    this.bossStateT = 0;
    this.cinematicT = 0;
    this.bossLanded = false;
    this.bossFallVelocity = 0;
    this.bossHitThisStun = false;
    this.boss.position.set(0, 15, ARENA_Z);
    this.boss.rotation.set(0, 0, 0);
    this.boss.scale.setScalar(1.4);
    this.boss.visible = true;
    this.bossDefeatT = 0;
    this.bossExploded = false;
    if (this.cage) {
      this.cage.visible = false;
      this.cageBars.visible = true;
      this.cageBars.position.y = 0;
      this.brotherGroup.visible = true;
      this.brotherGroup.position.set(0, 0, 0);
    }
    this.nextSmash = 0;
    this.smashUntil = 0;
    // Camera starts low, on the arena floor, looking up at the falling golem.
    this.camera.position.set(0, 0.9, ARENA_Z + 30);
    this.camera.lookAt(0, 8, ARENA_Z);
  }

  startBoss() {
    this.bossActive = true;
    this.bossPhase = 1;
    this.bossHp = 3;
    this.bossTimer = 0;
    this.bossState = "flying";
    this.bossStateT = 0;
    this.boss.position.set(0, 5.5, ARENA_Z);
    this.nextSmash = this.clock.getElapsedTime() + 2.5;
  }

  /** Start the spin → explosion → cage-opening finale. */
  bossDefeated() {
    this.bossActive = false;
    this.bossState = "defeated";
    this.bossDefeatT = 0;
    this.bossExploded = false;
    if (this.cage) this.cage.visible = true;
  }

  isJumpingOnBoss(): boolean {
    return (
      this.bossActive &&
      this.bossState === "stunned" &&
      this.player.position.y > 0.3 &&
      Math.hypot(this.player.position.x - this.boss.position.x, this.player.position.z - this.boss.position.z) < 6.2
    );
  }

  /**
   * Called every scan tick: true exactly once when Happy lands on the stunned
   * golem. No button press needed — just jump on it.
   */
  consumeBossHit(): boolean {
    if (!this.bossActive || this.bossState !== "stunned" || this.bossHitThisStun) return false;
    if (this.player.position.y < 0.3) return false;
    const d = Math.hypot(this.player.position.x - this.boss.position.x, this.player.position.z - this.boss.position.z);
    if (d > 6.2) return false;
    this.bossHitThisStun = true;
    return true;
  }

  bossStrike(): boolean {
    return (
      this.bossActive &&
      this.bossState === "stunned" &&
      performance.now() < this.smashUntil &&
      this.player.position.y < 0.7 &&
      Math.hypot(this.player.position.x - this.boss.position.x, this.player.position.z - this.boss.position.z) < 7.5
    );
  }

  /** True once Happy has stepped off the bridge and into the arena. */
  inBossArena(): boolean {
    return Math.hypot(this.player.position.x, this.player.position.z - ARENA_Z) < ARENA_WALK_R - 1;
  }

  /** The golem SLAMS the floor: expanding shockwave, dust and camera shake. */
  private bossSmashAt() {
    this.smashUntil = performance.now() + 480;
    this.shakeUntil = performance.now() + 550;
    const color = this.world === "snow" ? 0xb3e5fc : 0xffb74d;
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.7, 1.1, 44),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(this.boss.position.x, 0.09, this.boss.position.z);
    this.scene.add(ring);
    this.shockwaves.push({ mesh: ring, life: 0.8, max: 0.8 });
    for (let i = 0; i < 14; i += 1) {
      const a = (i / 14) * Math.PI * 2;
      const dust = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.18 + Math.random() * 0.14, 0),
        new THREE.MeshBasicMaterial({ color: this.world === "snow" ? 0xf8fcff : 0xa8a29e, transparent: true, opacity: 0.85 })
      );
      dust.position.set(this.boss.position.x, 0.2, this.boss.position.z);
      dust.userData.vx = Math.cos(a) * (4 + Math.random() * 4);
      dust.userData.vz = Math.sin(a) * (4 + Math.random() * 4);
      dust.userData.vy = 1.8 + Math.random() * 2.4;
      this.scene.add(dust);
      this.shockwaves.push({ mesh: dust, life: 0.9, max: 0.9 });
    }
    sound.playBark("low");
  }

  hitBoss(): number {
    this.bossHp = Math.max(0, this.bossHp - 1);
    if (this.bossHp <= 1) this.bossPhase = 2;
    if (this.bossHp > 0) {
      // Recover quickly after a successful stomp.
      this.bossState = "rising";
      this.bossStateT = 0;
      this.bossHitThisStun = true;
    }
    return this.bossHp;
  }

  /** Spin → shatter into rocks, then the cage bars lift and the brother is free. */
  private spawnRockExplosion() {
    const color = this.world === "snow" ? 0xd6ecf6 : 0x6d6a66;
    for (let i = 0; i < 28; i += 1) {
      const a = (i / 28) * Math.PI * 2;
      const rock = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.35 + Math.random() * 0.55, 0),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95 })
      );
      rock.position.set(this.boss.position.x, 1.2 + Math.random() * 2, this.boss.position.z);
      rock.userData.vx = Math.cos(a) * (5 + Math.random() * 7);
      rock.userData.vz = Math.sin(a) * (5 + Math.random() * 7);
      rock.userData.vy = 3 + Math.random() * 5;
      this.scene.add(rock);
      this.shockwaves.push({ mesh: rock, life: 1.5, max: 1.5 });
    }
    this.shakeUntil = performance.now() + 800;
    sound.playBark("low");
  }

  get bossHealth() { return this.bossHp; }
  get bossStage() { return this.bossPhase; }
  get bossFighting() { return this.bossActive; }

  /** Play the "bones in front of Happy → bite → carry → plane engine" gag. */
  playPlaneLoading(onDone: () => void) {
    if (this.carryingBone) return;
    const bone = this.bones.find((b) => b.visible);
    if (!bone) { onDone(); return; }
    bone.visible = false;
    const carried = bone.clone(true);
    carried.position.set(this.player.position.x, 0.4, this.player.position.z + 0.9);
    this.scene.add(carried);
    this.carryingBone = carried;
    this.carryT = 0;
    window.setTimeout(() => {
      if (this.carryingBone === carried) {
        this.scene.remove(carried);
        this.carryingBone = null;
        this.planeBones += 1;
      }
      onDone();
    }, 2600);
  }

  /* -------------------------------------------------------------- animation */

  private animate = () => {
    if (this.disposed) return;
    this.raf = requestAnimationFrame(this.animate);
    const dt = Math.min(0.05, this.clock.getDelta());
    const t = this.clock.getElapsedTime();

    // Drive the real Dog3D animations (walk cycle, breathing, ears, tail).
    const moving = this.input.x !== 0 || this.input.y !== 0;
    if (moving && this.dog.currentAction !== "run") this.dog.setAction("run", 0);
    if (!moving && this.dog.currentAction !== "idle" && this.dog.currentAction !== "jump") {
      this.dog.setAction("idle", 0);
    }
    this.dog.update(dt, t);

    // Movement — WASD / arrows / joystick, with simple world bounds.
    const speed = 5.2;
    let nx = this.player.position.x + this.input.x * speed * dt;
    let nz = this.player.position.z - this.input.y * speed * dt; // forward = -Z
    if (nz < BRIDGE_END) {
      // Cave arena: the whole disk is walkable — roam all the way around
      // the golem, not just a corridor through the middle.
      const r = Math.hypot(nx, nz - ARENA_Z);
      if (r > ARENA_WALK_R) {
        const k = ARENA_WALK_R / r;
        nx *= k;
        nz = ARENA_Z + (nz - ARENA_Z) * k;
      }
    } else if (nz < BRIDGE_START) {
      // On the bridge: stay between the rails.
      nx = THREE.MathUtils.clamp(nx, -1.4, 1.4);
    } else if (this.world === "snow") {
      // Snow Kingdom start area: the parallelogram plateau, plus the
      // causeway that runs north from it to the ice bridge.
      const tRaw = (SNOW_SOUTH - nz) / (SNOW_SOUTH - SNOW_NORTH);
      const inPara =
        tRaw >= 0 && tRaw <= 1 &&
        nx >= SNOW_WEST_S + SNOW_SHEAR * tRaw && nx <= SNOW_EAST_S + SNOW_SHEAR * tRaw;
      const roadHalf = nz < -30 ? 1.7 : SNOW_ROAD_HALF;
      const inRoad = nz >= BRIDGE_START && nz <= SNOW_NORTH + 2 && Math.abs(nx) <= roadHalf;
      if (!inPara && !inRoad) {
        if (Math.abs(nx) <= SNOW_ROAD_HALF + 2.5 && nz > BRIDGE_START + 1.5) {
          // Sliding along the causeway: keep z, hug the road edge.
          nx = THREE.MathUtils.clamp(nx, -roadHalf, roadHalf);
        } else {
          const t = THREE.MathUtils.clamp(tRaw, 0, 1);
          nz = SNOW_SOUTH - (SNOW_SOUTH - SNOW_NORTH) * t;
          nx = THREE.MathUtils.clamp(nx, SNOW_WEST_S + SNOW_SHEAR * t, SNOW_EAST_S + SNOW_SHEAR * t);
        }
      }
    } else {
      const r = Math.hypot(nx, nz);
      if (r > ISLAND_WALK_R) {
        const k = ISLAND_WALK_R / r;
        nx *= k;
        nz *= k;
      }
    }
    this.player.position.x = nx;
    this.player.position.z = nz;
    if (this.input.x || this.input.y) {
      // Smoothly turn toward the movement direction instead of snapping.
      const targetRot = Math.atan2(this.input.x, -this.input.y);
      let diff = targetRot - this.player.rotation.y;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      this.player.rotation.y += diff * Math.min(1, dt * 8);
    }
    // Jump + gravity.
    if (!this.playerOnGround) {
      this.playerVelocityY -= 14 * dt;
      this.player.position.y += this.playerVelocityY * dt;
      if (this.player.position.y <= 0) {
        this.player.position.y = 0;
        this.playerOnGround = true;
        this.playerVelocityY = 0;
      }
    }

    // Gentle idle bob for the player.
    if (this.playerOnGround) this.player.position.y = Math.sin(t * 4) * 0.02;

    // Wandering NPCs.
    this.npcs.forEach((n) => {
      n.object.position.x = n.base.x + Math.sin(t * 0.5 + n.phase) * 1.2;
      n.object.position.z = n.base.z + Math.cos(t * 0.4 + n.phase) * 0.9;
      n.object.rotation.y = Math.sin(t * 0.5 + n.phase) * 0.6 + Math.PI;
      n.dog.update(dt, t + n.phase);
    });
    this.allDogs.filter((d) => !this.npcs.some((n) => n.dog === d) && d !== this.dog && d !== this.sneakyDog)
      .forEach((d) => d.update(dt, t));
    if (this.sneaky.visible) {
      this.sneaky.position.x = this.sneakyBase.x + Math.sin(t * 1.3) * 3.2;
      this.sneaky.position.z = this.sneakyBase.z + Math.cos(t * 0.9) * 2.2;
      this.sneaky.rotation.y = Math.sin(t * 1.3) * 1.5;
      this.sneakyDog?.update(dt, t);
    }
    this.bones.forEach((b, i) => {
      if (b.visible) {
        b.position.y = 0.55 + Math.sin(t * 2.5 + i) * 0.12;
        b.rotation.y = t * 1.4 + i;
      }
    });
    // Drifting snowfall over the Snow Village.
    if (this.snowfall && this.snowfallSpeeds) {
      const pos = this.snowfall.geometry.getAttribute("position") as THREE.BufferAttribute;
      for (let i = 0; i < this.snowfallSpeeds.length; i += 1) {
        let y = pos.getY(i) - this.snowfallSpeeds[i] * dt;
        let x = pos.getX(i) + Math.sin(t * 0.7 + i) * dt * 0.22;
        if (y < 0.05) {
          y = 15 + Math.random() * 3;
          x = -40 + Math.random() * 80;
          pos.setZ(i, -70 + Math.random() * 104);
        }
        pos.setX(i, x);
        pos.setY(i, y);
      }
      pos.needsUpdate = true;
    }
    // Propeller spin.
    const prop = this.plane.children.find(
      (c) => (c as THREE.Mesh).geometry instanceof THREE.BoxGeometry && c.position.z > 2
    );
    if (prop) prop.rotation.z = t * 6;

    // Boss behaviour: cinematic drop, free flight, player-seeking dives,
    // stunned-on-the-floor windows and the defeat finale.
    if (this.bossActive || this.bossState === "defeated") {
      this.bossTimer += dt;
      const playerX = this.player.position.x;
      const playerZ = this.player.position.z;

      if (this.bossState === "entrance") {
        this.cinematicT += dt;
        if (this.cinematicT > 0.7 && !this.bossLanded) {
          this.bossFallVelocity -= 26 * dt;
          this.boss.position.y = Math.max(0, this.boss.position.y + this.bossFallVelocity * dt);
          this.boss.rotation.z = Math.sin(t * 10) * 0.1;
          this.boss.rotation.y += dt * 1.2;
          if (this.boss.position.y <= 0) {
            this.boss.position.y = 0;
            this.bossLanded = true;
            this.boss.rotation.z = 0;
            this.boss.scale.set(1.7, 0.8, 1.7);
            this.bossSmashAt();
          }
        }
        // Hold the cinematic until the camera has flown all the way in.
        if (this.cinematicT > 3.2) {
          this.bossState = "stunned";
          this.bossStunUntil = t + 2.6;
          this.bossHitThisStun = false;
          this.boss.scale.set(1.7, 0.8, 1.7);
        }
      } else if (this.bossState === "defeated") {
        this.bossDefeatT += dt;
        if (this.bossDefeatT < 1.2) {
          this.boss.rotation.y += dt * 16;
          this.boss.rotation.z = Math.sin(this.bossDefeatT * 11) * 0.2;
          this.boss.scale.setScalar(1.4 + this.bossDefeatT * 0.4);
        } else if (!this.bossExploded) {
          this.bossExploded = true;
          this.boss.visible = false;
          this.spawnRockExplosion();
          this.cage.visible = true;
        } else {
          if (this.bossDefeatT > 2.3) {
            this.cageBars.position.y = Math.min(4.4, this.cageBars.position.y + dt * 4);
            if (this.cageBars.position.y >= 4.2) this.cageBars.visible = false;
          }
          if (this.bossDefeatT > 2.8 && this.brotherGroup.visible) {
            // Say thanks, then dash back down the bridge to his brother's place.
            const target = new THREE.Vector3(0.8, 0, 30);
            const dirX = target.x - this.brotherGroup.position.x;
            const dirZ = target.z - this.brotherGroup.position.z;
            const targetRot = Math.atan2(dirX, dirZ);
            let diff = targetRot - this.brotherGroup.rotation.y;
            diff = Math.atan2(Math.sin(diff), Math.cos(diff));
            this.brotherGroup.rotation.y += diff * Math.min(1, dt * 6);
            this.brotherGroup.position.lerp(target, Math.min(1, dt * 0.9));
            this.brotherDog?.setAction("run", 0);
            if (this.brotherGroup.position.z > 24) {
              this.brotherGroup.visible = false;
              this.brotherDog?.setAction("idle", 0);
            }
          }
          this.brotherDog?.update(dt, t);
        }
      } else if (this.bossState === "stunned") {
        this.boss.position.y = 0;
        this.boss.rotation.x = 0;
        this.boss.rotation.y += dt * 0.8;
        this.boss.scale.set(1.7, 0.8, 1.7);
        if (t >= this.bossStunUntil) {
          this.bossState = "rising";
          this.bossStateT = 0;
          this.bossHitThisStun = true;
        }
      } else if (this.bossState === "rising") {
        this.bossStateT += dt;
        this.boss.position.y = Math.min(6, this.boss.position.y + dt * 5);
        this.boss.scale.setScalar(1.4);
        this.boss.rotation.x = 0;
        this.boss.rotation.y += dt * 3;
        if (this.bossStateT > 1.0) {
          this.bossState = "flying";
          this.bossStateT = 0;
          this.bossTarget.set(this.boss.position.x, 5.5, this.boss.position.z);
          this.nextSmash = t + 2.4 + Math.random() * 2.2;
        }
      } else if (this.bossState === "diving") {
        this.bossStateT += dt;
        const dx = this.bossTarget.x - this.boss.position.x;
        const dz = this.bossTarget.z - this.boss.position.z;
        this.boss.position.x += dx * Math.min(1, dt * 2.4);
        this.boss.position.z += dz * Math.min(1, dt * 2.4);
        this.boss.position.y = Math.max(0, this.boss.position.y - dt * 9);
        this.boss.rotation.x = 0.65;
        this.boss.rotation.y += dt * 3.5;
        if (this.boss.position.y <= 0.03) {
          this.boss.position.y = 0;
          this.boss.rotation.x = 0;
          this.boss.scale.set(1.7, 0.8, 1.7);
          this.bossState = "stunned";
          this.bossStunUntil = t + (this.bossPhase === 1 ? 3.4 : 2.8);
          this.bossHitThisStun = false;
          this.bossSmashAt();
          this.nextSmash = t + 4.2;
        }
      } else if (this.bossState === "flying") {
        this.bossStateT += dt;
        if (this.bossStateT > 1.2) {
          this.bossStateT = 0;
          const maxR = ARENA_WALK_R - 5;
          const ax = THREE.MathUtils.clamp(playerX + (Math.random() - 0.5) * 24, -maxR, maxR);
          const maxZ = Math.sqrt(Math.max(0, maxR * maxR - ax * ax));
          const az = ARENA_Z + THREE.MathUtils.clamp(
            playerZ - ARENA_Z + (Math.random() - 0.5) * 20,
            -maxZ,
            maxZ
          );
          this.bossTarget.set(ax, 4.5 + Math.random() * 3.5, az);
        }
        this.boss.position.lerp(this.bossTarget, Math.min(1, dt * (this.bossPhase === 2 ? 1.6 : 1.0)));
        this.boss.rotation.y += dt * (this.bossPhase === 2 ? 3.2 : 1.6);
        this.boss.rotation.x = Math.sin(t * 1.4) * 0.15;
        this.boss.scale.setScalar(1.4);
        if (t >= this.nextSmash) {
          this.bossState = "diving";
          this.bossStateT = 0;
          const maxR = ARENA_WALK_R - 4;
          const ax = THREE.MathUtils.clamp(playerX, -maxR, maxR);
          const maxZ = Math.sqrt(Math.max(0, maxR * maxR - ax * ax));
          const az = ARENA_Z + THREE.MathUtils.clamp(playerZ - ARENA_Z, -maxZ, maxZ);
          this.bossTarget.set(ax, 0, az);
        }
      }
    }

    // Expanding shockwave rings + flying dust from each floor smash.
    for (let i = this.shockwaves.length - 1; i >= 0; i -= 1) {
      const s = this.shockwaves[i];
      s.life -= dt;
      const p = 1 - s.life / s.max;
      const m = s.mesh.material as THREE.MeshBasicMaterial;
      if (s.mesh.geometry instanceof THREE.RingGeometry) {
        s.mesh.scale.setScalar(1 + p * 14);
        m.opacity = 0.85 * (1 - p);
      } else {
        s.mesh.position.x += (s.mesh.userData.vx as number) * dt;
        s.mesh.position.z += (s.mesh.userData.vz as number) * dt;
        s.mesh.position.y += (s.mesh.userData.vy as number) * dt;
        (s.mesh.userData.vy as number) -= 8 * dt;
        m.opacity = 0.8 * (1 - p);
      }
      if (s.life <= 0) {
        this.scene.remove(s.mesh);
        s.mesh.geometry.dispose();
        m.dispose();
        this.shockwaves.splice(i, 1);
      }
    }

    // Bone-carrying gag: rise to the mouth, then fly into the engine.
    if (this.carryingBone) {
      this.carryT += dt;
      const p = Math.min(1, this.carryT / 2.6);
      const from = new THREE.Vector3(this.player.position.x, 0.4, this.player.position.z + 0.9);
      const to = new THREE.Vector3(this.plane.position.x, 0.6, this.plane.position.z + 1.4);
      this.carryingBone.position.lerpVectors(from, to, p < 0.45 ? p / 0.45 : 1);
      this.carryingBone.position.y += Math.sin(p * Math.PI) * 1.1;
      this.carryingBone.rotation.y += dt * 4;
    }

    // Camera: cinematic fly-in during the golem's entrance, then follow Happy.
    if (this.bossState === "entrance") {
      const k = Math.min(1, this.cinematicT / 2.9);
      const ease = 1 - Math.pow(1 - k, 3);
      const from = new THREE.Vector3(0, 0.9, ARENA_Z + 30);
      const to = new THREE.Vector3(
        this.player.position.x,
        this.player.position.y + 7.5,
        this.player.position.z + 12
      );
      this.camera.position.lerpVectors(from, to, ease);
      const lookY = this.bossLanded ? 2.2 : Math.max(2.4, this.boss.position.y);
      this.camera.lookAt(0, lookY, ARENA_Z);
    } else {
      // Camera follows Happy with a fixed isometric offset.
      const camTarget = new THREE.Vector3(
        this.player.position.x,
        this.player.position.y + 7.5,
        this.player.position.z + 12
      );
      if (performance.now() < this.shakeUntil) {
        const k = (this.shakeUntil - performance.now()) / 550;
        camTarget.x += Math.sin(t * 60) * 0.45 * k;
        camTarget.y += Math.cos(t * 75) * 0.3 * k;
      }
      this.camera.position.lerp(camTarget, 0.08);
      this.camera.lookAt(this.player.position.x, 1.2, this.player.position.z - 4);
    }
    this.renderer.render(this.scene, this.camera);
  };

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    this.resizeObs?.disconnect();
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose?.();
      const mm = m.material as THREE.Material | THREE.Material[] | undefined;
      if (Array.isArray(mm)) mm.forEach((x) => x.dispose());
      else mm?.dispose?.();
    });
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.mount) {
      this.mount.removeChild(this.renderer.domElement);
    }
  }
}
