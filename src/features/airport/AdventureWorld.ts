import * as THREE from "three";
import { Dog3D } from "../dog3d/DogModel";
import type { DogBreed } from "../../types/pet";
import { RACE_TRACKS, type AdventurePhase, type CarDesign } from "./types";

/* -------------------------------------------------------------------------- */
/*  Small helpers                                                             */
/* -------------------------------------------------------------------------- */

function mat(color: number, opts: THREE.MeshStandardMaterialParameters = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.8, metalness: 0.05, ...opts });
}

function box(
  w: number,
  h: number,
  d: number,
  color: number,
  x = 0,
  y = 0,
  z = 0,
  opts: THREE.MeshStandardMaterialParameters = {}
) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, opts));
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function cyl(
  rt: number,
  rb: number,
  h: number,
  color: number,
  x = 0,
  y = 0,
  z = 0,
  seg = 16
) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat(color));
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

/** Draw text onto a canvas and use it as a flat sign texture. */
function makeSign(text: string, color: string, width = 512, height = 160): THREE.Mesh {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "rgba(8, 14, 30, 0.88)";
  ctx.beginPath();
  ctx.roundRect(4, 4, width - 8, height - 8, 24);
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 8;
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.font = "bold 54px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const words = text.split(" ");
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > width - 48 && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  const lh = Math.min(64, (height - 30) / lines.length);
  lines.forEach((l, i) => {
    ctx.fillText(l, width / 2, height / 2 + (i - (lines.length - 1) / 2) * lh);
  });
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(width / 90, height / 90),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide })
  );
  return mesh;
}

function makeCar(design: CarDesign): THREE.Group {
  const g = new THREE.Group();
  const bodyColor = new THREE.Color(design.body).getHex();
  const accentColor = new THREE.Color(design.accent).getHex();
  const body = box(2.1, 0.62, 4.2, bodyColor, 0, 0.62, 0, {
    roughness: 0.32,
    metalness: 0.45,
    emissive: bodyColor,
    emissiveIntensity: 0.12,
  });
  g.add(body);
  const cabin = box(1.75, 0.62, 2.0, accentColor, 0, 1.16, -0.15, { roughness: 0.2, metalness: 0.3 });
  g.add(cabin);
  // windshield
  g.add(
    new THREE.Mesh(
      new THREE.BoxGeometry(1.62, 0.5, 0.08),
      new THREE.MeshStandardMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.55, roughness: 0.1 })
    ).translateY(1.18).translateZ(-1.18)
  );
  const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.3, 18);
  const wheelMat = mat(0x101018, { roughness: 0.95 });
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const wheel = new THREE.Mesh(wheelGeo, wheelMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(sx * 1.02, 0.42, sz * 1.35);
      g.add(wheel);
    }
  }
  // headlights + tail lights
  for (const sx of [-1, 1]) {
    g.add(
      new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.2, 0.08),
        new THREE.MeshBasicMaterial({ color: 0xfff3c4 })
      ).translateX(sx * 0.66).translateY(0.72).translateZ(-2.13)
    );
    g.add(
      new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.2, 0.08),
        new THREE.MeshBasicMaterial({ color: 0xff3b3b })
      ).translateX(sx * 0.66).translateY(0.72).translateZ(2.13)
    );
  }
  // Painted spray decals on the roof (simple disks)
  design.marks.slice(0, 60).forEach((m) => {
    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(Math.max(0.05, m.r / 180), 12),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(m.color), transparent: true, opacity: 0.92 })
    );
    disc.rotation.x = -Math.PI / 2;
    disc.position.set((m.x - 0.5) * 1.9, 1.49, (m.y - 0.5) * 3.4);
    g.add(disc);
  });
  return g;
}

function makePlane(color = 0xf8fafc, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const fuse = new THREE.Mesh(new THREE.CapsuleGeometry(0.62, 3.6, 6, 12), mat(color, { roughness: 0.4, metalness: 0.3 }));
  fuse.rotation.x = Math.PI / 2;
  g.add(fuse);
  const wing = box(7.4, 0.16, 1.3, color, 0, 0, 0.2, { roughness: 0.4, metalness: 0.3 });
  g.add(wing);
  const tailWing = box(2.8, 0.14, 0.9, color, 0, 0.55, 1.9, { roughness: 0.4, metalness: 0.3 });
  g.add(tailWing);
  const fin = box(0.14, 1.3, 1.1, 0x2563eb, 0, 0.8, 1.95);
  g.add(fin);
  const stripe = box(0.66, 0.08, 3.2, 0x2563eb, 0, 0.58, 0);
  g.add(stripe);
  g.scale.setScalar(scale);
  return g;
}

/** A passenger plane with a see-through cabin so Happy can be spotted inside. */
function makePassengerPlane(): THREE.Group {
  const g = new THREE.Group();
  const white = mat(0xf8fafc, { roughness: 0.35, metalness: 0.25 });
  const hull = new THREE.Mesh(new THREE.CapsuleGeometry(0.62, 3.6, 6, 14), white);
  hull.rotation.x = Math.PI / 2;
  g.add(hull);
  // glass cabin band — Happy sits inside this
  const glass = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.67, 2.7, 6, 14),
    new THREE.MeshStandardMaterial({
      color: 0xbfe6ff,
      transparent: true,
      opacity: 0.34,
      roughness: 0.08,
      metalness: 0.1,
      depthWrite: false,
    })
  );
  glass.rotation.x = Math.PI / 2;
  g.add(glass);
  // window frames along both sides
  for (const side of [-1, 1]) {
    for (let i = -3; i <= 3; i++) {
      const win = new THREE.Mesh(
        new THREE.CircleGeometry(0.1, 10),
        new THREE.MeshBasicMaterial({ color: 0x1e3a8a })
      );
      win.position.set(side * 0.66, 0.08, i * 0.42);
      win.rotation.y = side * Math.PI / 2;
      g.add(win);
    }
  }
  g.add(box(8.2, 0.18, 1.4, 0xf8fafc, 0, -0.12, 0.15, { roughness: 0.35, metalness: 0.3 }));
  g.add(box(3.0, 0.16, 1.0, 0xf8fafc, 0, 0.55, 2.0, { roughness: 0.35, metalness: 0.3 }));
  g.add(box(0.16, 1.4, 1.2, 0x2563eb, 0, 0.95, 2.05));
  g.add(box(0.5, 0.1, 3.4, 0x2563eb, 0, 0.5, 0));
  return g;
}

/** A little racing kart with Happy's head poking out of the cockpit. */
function makeHappyKart(design: CarDesign, breed: DogBreed): { group: THREE.Group; dog: Dog3D } {
  const g = new THREE.Group();
  const body = new THREE.Color(design.body).getHex();
  const accent = new THREE.Color(design.accent).getHex();
  g.add(box(2.0, 0.36, 3.2, body, 0, 0.45, 0, { roughness: 0.3, metalness: 0.45 }));
  g.add(box(1.5, 0.5, 0.9, body, 0, 0.62, -1.45, { roughness: 0.3, metalness: 0.45 }));
  g.add(box(1.9, 0.14, 0.5, accent, 0, 1.05, 1.5)); // spoiler
  g.add(box(0.14, 0.55, 0.14, 0x94a3b8, -0.7, 0.85, 1.5));
  g.add(box(0.14, 0.55, 0.14, 0x94a3b8, 0.7, 0.85, 1.5));
  const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.36, 16), mat(0x0a0a12, { roughness: 0.95 }));
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const w = tire.clone();
      w.rotation.z = Math.PI / 2;
      w.position.set(sx * 1.05, 0.44, sz * 1.05);
      g.add(w);
    }
  }
  // steering wheel
  const sw = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.06, 8, 16), mat(0x111827));
  sw.position.set(0, 0.85, -0.75);
  sw.rotation.x = 0.5;
  g.add(sw);
  // race number plate
  const plate = makeSign("#1  HAPPY", "#facc15", 256, 96);
  plate.position.set(0, 0.68, 1.63);
  plate.scale.setScalar(0.35);
  g.add(plate);

  // Happy's head poking up from the cockpit
  const dog = new Dog3D(breed, design.accent);
  dog.group.scale.setScalar(0.52);
  dog.group.position.set(0, 0.42, 0.25);
  dog.group.rotation.y = Math.PI;
  dog.setAction("sit");
  g.add(dog.group);
  return { group: g, dog };
}

/** A canvas-drawn checkered-flag + paw racing logo. */
function makeRacingLogo(): THREE.Mesh {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 384;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "rgba(8, 18, 32, 0.9)";
  ctx.beginPath();
  ctx.roundRect(0, 0, 1024, 384, 36);
  ctx.fill();
  ctx.strokeStyle = "#facc15";
  ctx.lineWidth = 10;
  ctx.stroke();
  // checkered flag
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 5; c++) {
      ctx.fillStyle = (r + c) % 2 ? "#111827" : "#ffffff";
      ctx.fillRect(48 + c * 34, 96 + r * 34, 34, 34);
    }
  }
  ctx.fillStyle = "#facc15";
  ctx.font = "bold 88px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("HAPPY'S", 250, 170);
  ctx.fillStyle = "#22d3ee";
  ctx.fillText("RACING CAR", 250, 268);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 30px system-ui, sans-serif";
  ctx.fillText("ISLAND  •  START YOUR ENGINES", 252, 322);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(
    new THREE.PlaneGeometry(16, 6),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide })
  );
}

function makePalm(): THREE.Group {
  const g = new THREE.Group();
  const trunk = cyl(0.16, 0.26, 3.4, 0x8b5a2b, 0, 1.7, 0, 10);
  trunk.rotation.z = 0.06;
  g.add(trunk);
  const leafMat = mat(0x2f9e44, { roughness: 1 });
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.42, 2.6, 5), leafMat);
    leaf.position.set(Math.cos(a) * 0.9, 3.7, Math.sin(a) * 0.9);
    leaf.rotation.z = Math.cos(a) * 1.05;
    leaf.rotation.x = -Math.sin(a) * 1.05;
    leaf.castShadow = true;
    g.add(leaf);
  }
  return g;
}

function skyDome(top: string, bottom: string): THREE.Mesh {
  const canvas = document.createElement("canvas");
  canvas.width = 16;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, top);
  grad.addColorStop(1, bottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 16, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(260, 24, 16),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false })
  );
  return dome;
}

/* -------------------------------------------------------------------------- */
/*  World                                                                      */
/* -------------------------------------------------------------------------- */

export interface AdventureWorldOpts {
  breed: DogBreed;
  design: CarDesign;
  onNearChange?: (id: string | null) => void;
  onInteract?: (id: string) => void;
}

export class AdventureWorld {
  public nearId: string | null = null;

  private container: HTMLElement;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(60, 1, 0.1, 800);
  private renderer: THREE.WebGLRenderer;
  private clock = new THREE.Clock();
  private raf = 0;
  private disposed = false;

  private dog: Dog3D;
  private attendant: Dog3D;
  private kartDog: Dog3D | null = null;
  private happyKart: THREE.Group | null = null;

  private garageSet = new THREE.Group();
  private cockpitSet = new THREE.Group();
  private tunnelSet = new THREE.Group();
  private flightSet = new THREE.Group();
  private islandSet = new THREE.Group();

  private garageCar: THREE.Group;
  private islandCar: THREE.Group;
  private cockpitPlanes: { group: THREE.Group; speed: number }[] = [];
  private flightPlane = new THREE.Group();
  private islandPalms: THREE.Group[] = [];

  private phase: AdventurePhase = "garage";
  private phaseTime = 0;
  private camPos = new THREE.Vector3(10, 4, 13);
  private camLook = new THREE.Vector3(0, 1.2, 0);
  private scratchLook = new THREE.Vector3();

  // island movement
  private keys: Record<string, boolean> = {};
  private joystick = { x: 0, y: 0 };
  private dogIslandPos = new THREE.Vector2(0, 2);
  private opts: AdventureWorldOpts;

  // interactables on the island
  private interactables: { id: string; pos: THREE.Vector2 }[] = [
    ...RACE_TRACKS.map((t) => ({
      id: `track:${t.id}`,
      pos: new THREE.Vector2(t.position[0], t.position[2]),
    })),
    { id: "garage", pos: new THREE.Vector2(0, 16) },
  ];

  constructor(container: HTMLElement, opts: AdventureWorldOpts) {
    this.container = container;
    this.opts = opts;

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(this.renderer.domElement);
    this.renderer.domElement.style.width = "100%";
    this.renderer.domElement.style.height = "100%";
    this.renderer.domElement.style.display = "block";

    this.scene.add(new THREE.HemisphereLight(0xdff1ff, 0x4a3b28, 1.1));
    const sun = new THREE.DirectionalLight(0xfff4d6, 1.7);
    sun.position.set(40, 70, 30);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -70;
    sun.shadow.camera.right = 70;
    sun.shadow.camera.top = 70;
    sun.shadow.camera.bottom = -70;
    this.scene.add(sun);

    // Happy + the flight-attendant dog share the same charming model.
    this.dog = new Dog3D(opts.breed);
    this.dog.group.scale.setScalar(0.95);
    this.dog.group.position.set(0, 0, 2);
    this.attendant = new Dog3D("golden", "#1d4ed8");
    this.attendant.group.scale.setScalar(0.92);
    this.dressAttendant();

    this.garageCar = makeCar(opts.design);
    this.islandCar = makeCar(opts.design);

    this.buildGarage();
    this.buildCockpit();
    this.buildTunnel();
    this.buildFlight();
    this.buildIsland();

    this.scene.add(this.garageSet, this.cockpitSet, this.tunnelSet, this.flightSet, this.islandSet);

    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("keyup", this.onKeyUp);
    window.addEventListener("resize", this.resize);
    this.resize();
    this.setPhase("garage");
    this.loop();
  }

  /* ------------------------------------------------------------------------ */
  /*  Character dressing                                                       */
  /* ------------------------------------------------------------------------ */

  private dressAttendant() {
    const g = this.attendant.group;
    // little blue flight-attendant vest
    const vest = box(0.92, 0.62, 1.15, 0x1d4ed8, 0, 0.95, 0, { roughness: 0.6 });
    g.add(vest);
    // cap with a badge
    const cap = cyl(0.42, 0.44, 0.28, 0x1e3a8a, 0, 1.78, 0, 18);
    g.add(cap);
    const brim = box(0.7, 0.06, 0.42, 0x1e3a8a, 0, 1.64, -0.34);
    g.add(brim);
    const badge = box(0.18, 0.14, 0.06, 0xfacc15, 0, 1.78, -0.44);
    g.add(badge);
    // neckerchief
    const scarf = box(0.5, 0.18, 0.5, 0xdc2626, 0, 1.36, -0.32);
    g.add(scarf);
  }

  /* ------------------------------------------------------------------------ */
  /*  Set builders                                                             */
  /* ------------------------------------------------------------------------ */

  private buildGarage() {
    const g = this.garageSet;
    g.add(skyDome("#7fb2ff", "#ffe9c4"));
    // concrete basement
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 34), mat(0x6b7280, { roughness: 1 }));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    g.add(floor);
    // low ceiling "under the shop"
    const ceiling = box(40, 0.5, 34, 0x4b5563, 0, 5.2, 0);
    g.add(ceiling);
    for (let i = -1; i <= 1; i++) {
      g.add(box(0.7, 5.2, 0.7, 0x374151, i * 11, 2.6, -9));
      g.add(box(0.7, 5.2, i * 11, 0x374151, i * 11, 2.6, 9));
    }
    // shop sign hanging above the parking bay
    const sign = makeSign("AIRPORT PARK & SHOP", "#facc15");
    sign.position.set(0, 4.1, -13.4);
    sign.scale.setScalar(1.15);
    g.add(sign);
    // yellow parking bay lines
    for (const sx of [-1, 1]) {
      g.add(box(0.18, 0.02, 6.5, 0xfacc15, sx * 1.8, 0.02, 0));
    }
    this.garageCar.position.set(0, 0, 0);
    this.garageCar.rotation.y = Math.PI;
    g.add(this.garageCar);
    g.add(this.dog.group);

    // Stairs leading up, then an elevator car — directly IN FRONT of the
    // car (at -z), so Happy can walk forward the way he's already facing
    // instead of sidestepping across the garage.
    for (let i = 0; i < 6; i++) {
      g.add(box(3.2, 0.28, 0.8, 0x9ca3af, 0, 0.14 + i * 0.28, -8 - i * 0.8));
    }
    const frame = new THREE.Group();
    frame.add(box(3.6, 0.2, 3.6, 0xd1d5db, 0, 0, 0));
    frame.add(box(0.16, 3.4, 3.6, 0x9ca3af, -1.8, 1.7, 0));
    frame.add(box(0.16, 3.4, 3.6, 0x9ca3af, 1.8, 1.7, 0));
    frame.add(box(3.6, 3.4, 0.16, 0x9ca3af, 0, 1.7, -1.8));
    frame.position.set(0, 0, -13.6);
    g.add(frame);
  }

  private buildCockpit() {
    const g = this.cockpitSet;
    g.add(skyDome("#4aa3ff", "#cfeaff"));
    // ocean + a sandy beach far below
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), mat(0x2a7fc1, { roughness: 0.35, metalness: 0.15 }));
    sea.rotation.x = -Math.PI / 2;
    sea.position.y = -14;
    g.add(sea);
    const beach = new THREE.Mesh(new THREE.PlaneGeometry(400, 24), mat(0xf1d9a3, { roughness: 1 }));
    beach.rotation.x = -Math.PI / 2;
    beach.position.set(0, -13.9, -46);
    g.add(beach);

    // the enormous stretching cockpit window
    g.add(box(0.45, 5.6, 0.5, 0xe2e8f0, -9, 3.4, -6));
    g.add(box(0.45, 5.6, 0.5, 0xe2e8f0, 9, 3.4, -6));
    g.add(box(18.5, 0.45, 0.5, 0xe2e8f0, 0, 6.2, -6));
    g.add(box(18.5, 0.45, 0.5, 0xe2e8f0, 0, 0.6, -6));
    g.add(box(0.22, 5.6, 0.3, 0xcbd5e1, 0, 3.4, -6));
    for (const sx of [-1, 1]) {
      g.add(box(0.22, 5.6, 0.3, 0xcbd5e1, sx * 4.5, 3.4, -6));
    }

    // cabin walls + ceiling so the cockpit reads as a real room, not open sky
    g.add(box(0.5, 7, 14, 0xe2e8f0, -10, 3.5, 1));
    g.add(box(0.5, 7, 14, 0xe2e8f0, 10, 3.5, 1));
    g.add(box(20.5, 7, 0.5, 0xcbd5e1, 0, 3.5, 8));
    g.add(box(20.5, 0.4, 14, 0xf1f5f9, 0, 7, 1));
    // cabin floor, dashboard and Happy's seat
    const cabin = box(20, 0.4, 12, 0x334155, 0, 0, 2);
    g.add(cabin);
    g.add(box(19, 1.0, 1.6, 0x1e293b, 0, 0.7, -4.6));
    for (let i = 0; i < 8; i++) {
      g.add(
        box(
          0.9,
          0.5,
          0.12,
          i % 2 ? 0x38bdf8 : 0xf472b6,
          -7 + i * 2,
          1.2,
          -5.4,
          { emissive: i % 2 ? 0x38bdf8 : 0xf472b6, emissiveIntensity: 0.5 }
        )
      );
    }
    // Happy's seat — a low base with a back so he stays visible from behind
    g.add(box(2.2, 0.45, 2.0, 0x7c3aed, 0, 0.55, 3.2));
    g.add(box(2.2, 2.0, 0.35, 0x6d28d9, 0, 1.55, 4.1));
    g.add(box(0.4, 0.5, 2.0, 0x6d28d9, -1.1, 1.0, 3.2));
    g.add(box(0.4, 0.5, 2.0, 0x6d28d9, 1.1, 1.0, 3.2));

    // planes outside the window
    for (let i = 0; i < 4; i++) {
      const p = makePlane(i % 2 ? 0xffffff : 0xfde68a, 0.85);
      p.position.set(-30 + i * 20, 6 + (i % 3) * 4, -60 - i * 8);
      g.add(p);
      this.cockpitPlanes.push({ group: p, speed: 1.4 + i * 0.35 });
    }

    // flight-attendant dog behind a little counter
    this.attendant.group.position.set(5.5, 0.2, -0.5);
    this.attendant.group.rotation.y = -0.5;
    g.add(this.attendant.group);
    g.add(box(3.4, 1.3, 1.2, 0x1e40af, 5.5, 0.65, -2.2));

    // Happy sits in the cabin looking out
    this.dog.group.position.set(0, 0.35, 2.6);
    this.dog.group.rotation.y = Math.PI;
  }

  private buildTunnel() {
    const g = this.tunnelSet;
    g.add(skyDome("#101a30", "#24344f"));
    // floor with a glowing centre guide-strip
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(9, 100), mat(0x1f2937, { roughness: 0.9 }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, -40);
    g.add(floor);
    for (const side of [-1, 1]) {
      g.add(box(0.35, 0.06, 100, 0x22d3ee, side * 2.4, 0.05, -40, {
        emissive: 0x22d3ee, emissiveIntensity: 1.4,
      }));
    }
    const ringColors = [0x22d3ee, 0xa78bfa, 0xfacc15, 0xf472b6];
    for (let i = 0; i < 28; i++) {
      const c = ringColors[i % ringColors.length];
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(3, 0.26, 8, 22),
        mat(c, { emissive: c, emissiveIntensity: 1.1, roughness: 0.4 })
      );
      ring.position.set(0, 3, -i * 3);
      g.add(ring);
      // wall panels between the glowing ribs
      const shell = new THREE.Mesh(
        new THREE.CylinderGeometry(3, 3, 2.9, 20, 1, true),
        mat(0x334155, { side: THREE.DoubleSide, roughness: 0.85 })
      );
      shell.rotation.x = Math.PI / 2;
      shell.position.set(0, 3, -i * 3 - 1.5);
      g.add(shell);
      if (i % 3 === 0) {
        const lamp = new THREE.PointLight(c, 1.4, 16);
        lamp.position.set(0, 3.4, -i * 3);
        g.add(lamp);
      }
    }
    // bright exit at the far end with a waiting plane silhouette
    const exitGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(6, 6),
      new THREE.MeshBasicMaterial({ color: 0xdff1ff, transparent: true, opacity: 0.85 })
    );
    exitGlow.position.set(0, 3, -81);
    g.add(exitGlow);
    const plane = makePlane(0xffffff, 1.6);
    plane.position.set(0, 3, -78);
    g.add(plane);
    this.dog.group.position.set(0, 0, 0);
  }

  private buildFlight() {
    const g = this.flightSet;
    g.add(skyDome("#5bb8ff", "#ffe8bd"));
    // clouds
    const cloudMat = mat(0xffffff, { roughness: 1, transparent: true, opacity: 0.92 });
    for (let i = 0; i < 26; i++) {
      const cloud = new THREE.Mesh(new THREE.SphereGeometry(3 + Math.random() * 4, 8, 6), cloudMat);
      cloud.position.set((Math.random() - 0.5) * 220, 10 + Math.random() * 40, -Math.random() * 260);
      cloud.scale.y = 0.4;
      g.add(cloud);
    }
    // sea + island below
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), mat(0x2a7fc1, { roughness: 0.5 }));
    sea.rotation.x = -Math.PI / 2;
    sea.position.y = -40;
    g.add(sea);
    const island = cyl(46, 48, 6, 0x4d9e4d, 0, -37, -160, 32);
    g.add(island);
    g.add(cyl(47, 48, 1.2, 0xf1d9a3, 0, -33.5, -160, 32));

    // the big passenger plane — glass cabin so Happy is visible from the side
    this.flightPlane = makePassengerPlane();
    this.flightPlane.scale.setScalar(5.5);
    this.flightPlane.position.set(0, 14, 0);
    g.add(this.flightPlane);
    // a cosy seat for Happy
    this.flightPlane.add(box(0.5, 0.28, 0.5, 0x7c3aed, 0, -0.18, 0));
    this.dog.group.position.set(0, -0.5, 0);
    this.dog.group.scale.setScalar(0.26);
    this.dog.group.rotation.y = Math.PI / 2;
    this.flightPlane.add(this.dog.group);
  }

  private buildIsland() {
    const g = this.islandSet;
    g.add(skyDome("#63b3ff", "#dff1ff"));
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), mat(0x2477b8, { roughness: 0.45, metalness: 0.1 }));
    sea.rotation.x = -Math.PI / 2;
    sea.position.y = -0.4;
    g.add(sea);
    // main island: green grass with a sandy ring around the edge
    const ground = cyl(53, 55, 2.4, 0x53a653, 0, -1.2, 0, 48);
    g.add(ground);
    const beach = new THREE.Mesh(
      new THREE.RingGeometry(50, 59, 48),
      mat(0xf3dda5, { roughness: 1, side: THREE.DoubleSide })
    );
    beach.rotation.x = -Math.PI / 2;
    beach.position.y = 0.02;
    g.add(beach);
    // ---- A round island split into FOUR EQUAL themed districts ----
    // A circular ring road links them, with a short path into each quarter.
    const roadMat = mat(0x475569, { roughness: 1 });
    const ringRoad = new THREE.Mesh(new THREE.RingGeometry(13, 19, 64), roadMat);
    ringRoad.rotation.x = -Math.PI / 2;
    ringRoad.position.y = 0.03;
    ringRoad.receiveShadow = true;
    g.add(ringRoad);
    const centrePad = new THREE.Mesh(new THREE.CircleGeometry(13, 48), mat(0xd9e2ec, { roughness: 1 }));
    centrePad.rotation.x = -Math.PI / 2;
    centrePad.position.y = 0.04;
    g.add(centrePad);

    // Reusable window texture for the little downtown buildings.
    const winCanvas = document.createElement("canvas");
    winCanvas.width = 64;
    winCanvas.height = 128;
    const wc = winCanvas.getContext("2d")!;
    wc.fillStyle = "#3d4856";
    wc.fillRect(0, 0, 64, 128);
    for (let y = 8; y < 122; y += 14) {
      for (let x = 6; x < 60; x += 12) {
        wc.fillStyle = Math.random() > 0.45 ? "#ffe9a8" : "#1d2733";
        wc.fillRect(x, y, 7, 9);
      }
    }
    const winTex = new THREE.CanvasTexture(winCanvas);
    winTex.wrapS = THREE.RepeatWrapping;
    winTex.wrapT = THREE.RepeatWrapping;

    const districtColors: Record<string, { ground: number; plaza: number }> = {
      tropical: { ground: 0xe7d6a3, plaza: 0xf6e7bd },
      futuristic: { ground: 0x3d5b6b, plaza: 0x54788a },
      city: { ground: 0x8b95a1, plaza: 0xb2bcc7 },
      neon: { ground: 0x2a1742, plaza: 0x422761 },
    };

    RACE_TRACKS.forEach((t, idx) => {
      const theme = t.theme ?? "tropical";
      const colors = districtColors[theme] ?? districtColors.tropical;
      // Quarter angles: -135°, -45°, +45°, +135°.
      const a = -Math.PI * 0.75 + idx * Math.PI * 0.5;

      // One equal pie slice of ground for this district.
      const wedge = new THREE.Mesh(
        new THREE.CircleGeometry(51, 18, -(a + Math.PI / 4), Math.PI / 2),
        mat(colors.ground, { roughness: 1, side: THREE.DoubleSide })
      );
      wedge.rotation.x = -Math.PI / 2;
      wedge.position.y = 0.012;
      wedge.receiveShadow = true;
      g.add(wedge);

      // Path from the ring road out to this district's plaza.
      const spoke = box(5, 0.03, 12, 0x475569, Math.cos(a) * 24.5, 0.035, Math.sin(a) * 24.5);
      spoke.rotation.y = Math.atan2(Math.cos(a), Math.sin(a));
      g.add(spoke);

      // Boundary line between this quarter and the next.
      const b = a + Math.PI / 4;
      const edge = box(0.4, 0.1, 50, 0xe2e8f0, Math.cos(b) * 25, 0.07, Math.sin(b) * 25);
      edge.rotation.y = Math.atan2(Math.cos(b), Math.sin(b));
      g.add(edge);

      const cx = Math.cos(a) * 30;
      const cz = Math.sin(a) * 30;

      // A little open space / plaza with the starting arch in the middle.
      const plaza = new THREE.Mesh(new THREE.CircleGeometry(10, 28), mat(colors.plaza, { roughness: 1 }));
      plaza.rotation.x = -Math.PI / 2;
      plaza.position.set(cx, 0.05, cz);
      plaza.receiveShadow = true;
      g.add(plaza);

      const zone = new THREE.Group();
      zone.position.set(cx, 0.05, cz);
      zone.rotation.y = Math.atan2(Math.cos(a), Math.sin(a)); // walk through from the centre
      const arch = new THREE.Group();
      arch.add(box(0.5, 4.2, 0.5, t.color, -2.6, 2.1, 0));
      arch.add(box(0.5, 4.2, 0.5, t.color, 2.6, 2.1, 0));
      arch.add(box(5.8, 1.0, 0.6, t.color, 0, 4.5, 0));
      const banner = makeSign(t.name.toUpperCase(), t.hex);
      banner.position.set(0, 4.5, 0.34);
      banner.scale.setScalar(0.62);
      arch.add(banner);
      zone.add(arch);
      for (let i = 0; i < 10; i++) {
        zone.add(box(0.6, 0.06, 1.4, i % 2 ? 0xffffff : 0x111827, -2.7 + i * 0.6, 0.02, 2));
      }
      g.add(zone);

      // ---- Themed scenery scattered inside this quarter ----
      for (let k = 0; k < 12; k++) {
        const pa = a + (Math.random() - 0.5) * 1.2;
        const pr = 33 + Math.random() * 14;
        const px = Math.cos(pa) * pr;
        const pz = Math.sin(pa) * pr;

        if (theme === "tropical") {
          const palm = makePalm();
          palm.position.set(px, 0, pz);
          palm.scale.setScalar(0.75 + Math.random() * 0.45);
          g.add(palm);
          this.islandPalms.push(palm);
          if (k % 4 === 0) {
            const umbrella = new THREE.Mesh(
              new THREE.ConeGeometry(2.2, 1.4, 8),
              mat(k % 8 === 0 ? 0xef4444 : 0xfacc15, { side: THREE.DoubleSide })
            );
            umbrella.position.set(px + 3, 3.2, pz + 2);
            g.add(umbrella, cyl(0.12, 0.12, 3.2, 0xd6d3d1, px + 3, 1.6, pz + 2));
          }
        } else if (theme === "futuristic") {
          const h = 8 + Math.random() * 12;
          g.add(cyl(1.8, 2.8, h, 0x334155, px, h / 2, pz, 6));
          const ring = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.18, 8, 20), mat(0x67e8f9, { emissive: 0x0e7490, emissiveIntensity: 0.25 }));
          ring.rotation.x = Math.PI / 2;
          ring.position.set(px, h - 1, pz);
          g.add(ring);
          if (k % 3 === 0) {
            const drone = new THREE.Mesh(new THREE.OctahedronGeometry(0.9, 0), mat(0x94a3b8, { metalness: 0.7 }));
            drone.position.set(px, h + 4, pz);
            g.add(drone);
          }
        } else if (theme === "city") {
          const w = 4 + Math.random() * 3;
          const h = 9 + Math.random() * 13;
          const tex = winTex.clone();
          tex.needsUpdate = true;
          tex.repeat.set(w / 3, h / 3);
          const building = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), mat(0xffffff, { map: tex }));
          building.position.set(px, h / 2, pz);
          building.castShadow = true;
          g.add(building);
          if (k % 3 === 0) {
            g.add(cyl(0.1, 0.14, 4, 0x64748b, px + 3, 2, pz));
            g.add(box(0.8, 0.2, 0.4, 0xfff3d0, px + 3, 4.1, pz));
          }
        } else {
          // Neon district: dark plinths with glowing crystals.
          g.add(box(3, 2.5, 3, 0x1d1233, px, 1.25, pz));
          const crystal = new THREE.Mesh(
            new THREE.OctahedronGeometry(1.4 + Math.random(), 0),
            mat(t.color, { emissive: t.color, emissiveIntensity: 0.7, metalness: 0.4 })
          );
          crystal.position.set(px, 4 + Math.random() * 2, pz);
          g.add(crystal);
        }
      }
    });

    // car-selection garage with its sign
    const garage = new THREE.Group();
    garage.add(box(9, 4.2, 7, 0xe2e8f0, 0, 2.1, 0));
    garage.add(box(9.4, 0.5, 7.4, 0xdc2626, 0, 4.4, 0));
    garage.add(box(4.2, 3.2, 0.3, 0x334155, 0, 1.6, -3.5));
    const gSign = makeSign("PRESS TO OPEN CAR MENU", "#facc15");
    gSign.position.set(0, 3.4, -3.7);
    gSign.scale.setScalar(1.05);
    garage.add(gSign);
    garage.position.set(0, 0, 20);
    g.add(garage);

    this.islandCar.position.set(4.5, 0, 8);
    this.islandCar.rotation.y = -0.4;
    g.add(this.islandCar);

    // A proper little race kart with Happy's head poking out
    const kart = makeHappyKart(this.opts.design, this.opts.breed);
    kart.group.position.set(-7, 0, 9);
    kart.group.rotation.y = 0.6;
    g.add(kart.group);
    this.kartDog = kart.dog;
    this.happyKart = kart.group;

    // The themed island logo, visible as you land
    const logo = makeRacingLogo();
    logo.position.set(0, 5.2, -43);
    g.add(logo);

    // Happy on the island
    this.dog.group.scale.setScalar(0.95);
    this.dog.group.position.set(this.dogIslandPos.x, 0, this.dogIslandPos.y);
    g.add(this.dog.group);
  }

  /* ------------------------------------------------------------------------ */
  /*  Phase / input API                                                        */
  /* ------------------------------------------------------------------------ */

  setPhase(phase: AdventurePhase) {
    this.phase = phase;
    this.phaseTime = 0;
    this.garageSet.visible = phase === "garage" || phase === "walkUp";
    this.cockpitSet.visible = phase === "cockpit";
    this.tunnelSet.visible = phase === "tunnel";
    this.flightSet.visible = phase === "flight" || phase === "title";
    this.islandSet.visible = phase === "island" || phase === "race" || phase === "garageMenu";

    // Re-parent Happy to the correct set.
    if (phase === "flight" || phase === "title") {
      if (this.dog.group.parent !== this.flightPlane) this.flightPlane.add(this.dog.group);
      this.dog.group.scale.setScalar(0.34);
      this.dog.group.position.set(0, -0.05, 0);
      this.dog.group.rotation.y = Math.PI / 2;
    } else if (phase === "cockpit") {
      if (this.dog.group.parent !== this.cockpitSet) this.cockpitSet.add(this.dog.group);
      this.dog.group.scale.setScalar(0.95);
      this.dog.group.position.set(0, 0.35, 2.6);
      this.dog.group.rotation.y = Math.PI;
    } else if (phase === "tunnel") {
      if (this.dog.group.parent !== this.tunnelSet) this.tunnelSet.add(this.dog.group);
      this.dog.group.scale.setScalar(0.95);
      this.dog.group.position.set(0, 0, 0);
    } else if (phase === "island" || phase === "race" || phase === "garageMenu") {
      if (this.dog.group.parent !== this.islandSet) this.islandSet.add(this.dog.group);
      this.dog.group.scale.setScalar(0.95);
      this.dog.group.position.set(this.dogIslandPos.x, 0, this.dogIslandPos.y);
    } else {
      if (this.dog.group.parent !== this.garageSet) this.garageSet.add(this.dog.group);
      this.dog.group.scale.setScalar(0.95);
      this.dog.group.position.set(0, 0, 2);
    }

    if (phase === "garage") {
      this.camPos.set(9, 3.6, 12);
      this.camLook.set(0, 1.4, 0);
    } else if (phase === "walkUp") {
      this.camPos.set(5, 4.5, -1);
      this.camLook.set(0, 2, -10);
    } else if (phase === "cockpit") {
      this.camPos.set(0, 3.1, 7.5);
      this.camLook.set(0, 3.2, -20);
    } else if (phase === "tunnel") {
      this.camPos.set(0, 3.4, 7);
      this.camLook.set(0, 2.4, -14);
    } else if (phase === "flight") {
      this.camPos.set(0, 15.6, 9);
      this.camLook.set(0, 14.4, -8);
    } else if (phase === "title") {
      this.camPos.set(0, 34, 46);
      this.camLook.set(0, 4, -20);
    } else if (phase === "island" || phase === "race" || phase === "garageMenu") {
      this.camPos.set(this.dogIslandPos.x, 7, this.dogIslandPos.y + 11);
      this.camLook.set(this.dogIslandPos.x, 1.4, this.dogIslandPos.y);
    }
  }

  setCarDesign(design: CarDesign) {
    for (const [parent, key] of [
      [this.garageSet, "garageCar"],
      [this.islandSet, "islandCar"],
    ] as const) {
      const old = this[key];
      parent.remove(old);
      old.traverse((c) => {
        if (c instanceof THREE.Mesh) {
          c.geometry.dispose();
          if (Array.isArray(c.material)) c.material.forEach((m) => m.dispose());
          else c.material.dispose();
        }
      });
      const fresh = makeCar(design);
      if (key === "garageCar") {
        fresh.position.set(0, 0, 0);
        fresh.rotation.y = Math.PI;
        this.garageCar = fresh;
      } else {
        fresh.position.set(4.5, 0, 8);
        fresh.rotation.y = -0.4;
        this.islandCar = fresh;
      }
      parent.add(fresh);
    }
    // refresh the little kart too
    if (this.happyKart) {
      this.islandSet.remove(this.happyKart);
      const kart = makeHappyKart(design, this.opts.breed);
      kart.group.position.copy(this.happyKart.position);
      kart.group.rotation.copy(this.happyKart.rotation);
      this.islandSet.add(kart.group);
      this.happyKart = kart.group;
      this.kartDog = kart.dog;
    }
  }

  setJoystick(x: number, y: number) {
    this.joystick.x = x;
    this.joystick.y = y;
  }

  interact() {
    if (this.nearId && this.opts.onInteract) this.opts.onInteract(this.nearId);
  }

  private onKeyDown = (e: KeyboardEvent) => {
    this.keys[e.key.toLowerCase()] = true;
    if (e.key.toLowerCase() === "e" || e.key === "Enter") this.interact();
    if ([" ", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(e.key.toLowerCase())) e.preventDefault();
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys[e.key.toLowerCase()] = false;
  };

  private resize = () => {
    const w = this.container.clientWidth || 1;
    const h = this.container.clientHeight || 1;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  };

  /* ------------------------------------------------------------------------ */
  /*  Frame loop                                                               */
  /* ------------------------------------------------------------------------ */

  private loop = () => {
    if (this.disposed) return;
    this.raf = requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, this.clock.getDelta());
    const t = this.clock.elapsedTime;
    this.phaseTime += dt;

    this.dog.update(dt, t);
    this.attendant.update(dt, t);
    this.kartDog?.update(dt, t);

    // ---- per-phase animation ----
    if (this.phase === "garage") {
      // Happy hops onto the car, pauses, then hops down and walks FORWARD —
      // the way he is already facing — toward the stairs and elevator.
      const p = this.phaseTime;
      if (p < 1.1) {
        const k = p / 1.1;
        this.dog.setAction("jump");
        this.dog.group.position.set(0, Math.sin(k * Math.PI) * 2.3, 1.8 - k * 1.8);
        this.dog.group.rotation.y = Math.PI;
      } else if (p < 2.0) {
        this.dog.setAction("idle");
        this.dog.group.position.set(0, 1.65, 0);
        this.dog.group.rotation.y = Math.PI;
      } else if (p < 2.9) {
        const k = (p - 2.0) / 0.9;
        this.dog.setAction("run");
        this.dog.group.position.set(0, Math.max(0, 1.65 * (1 - k) + Math.sin(k * Math.PI) * 0.7), -k * 3.2);
        this.dog.group.rotation.y = Math.PI;
      } else {
        const k = Math.min(1, (p - 2.9) / 1.5);
        this.dog.setAction("run");
        this.dog.group.position.set(0, 0, -3.2 - k * 4.2);
        this.dog.group.rotation.y = Math.PI;
      }
      // Follow him from a slight angle so the forward walk reads on screen.
      this.camLook.lerp(
        new THREE.Vector3(0, this.dog.group.position.y + 1.3, this.dog.group.position.z - 3),
        Math.min(1, dt * 3)
      );
      this.camPos.lerp(
        new THREE.Vector3(5.5, 4.0, this.dog.group.position.z + 9),
        Math.min(1, dt * 2.5)
      );
    } else if (this.phase === "walkUp") {
      this.dog.setAction("run");
      const p = Math.min(1, this.phaseTime / 4.2);
      this.dog.group.position.set(0, (p > 0.6 ? (p - 0.6) * 6 : 0), -7.4 - p * 6);
      this.dog.group.rotation.y = Math.PI;
      this.camLook.set(0, this.dog.group.position.y + 1.4, this.dog.group.position.z - 4);
      this.camPos.set(5, this.dog.group.position.y + 4, this.dog.group.position.z + 7);
    } else if (this.phase === "cockpit") {
      this.dog.setAction("sit");
      this.cockpitPlanes.forEach((p, i) => {
        p.group.position.x += p.speed * dt;
        if (p.group.position.x > 40) p.group.position.x = -40;
        p.group.rotation.z = Math.sin(t + i) * 0.08;
      });
    } else if (this.phase === "tunnel") {
      this.dog.setAction("run");
      const p = Math.min(1, this.phaseTime / 4.5);
      this.dog.group.position.set(0, 0, -p * 70);
      this.dog.group.rotation.y = Math.PI;
      // a slightly offset view so you can watch Happy walking, not just a black tube
      this.camPos.set(4.6, 4.2, this.dog.group.position.z + 8);
      this.camLook.set(0, 2.4, this.dog.group.position.z - 12);
    } else if (this.phase === "flight" || this.phase === "title") {
      this.dog.setAction("sit");
      const p = Math.min(1, this.phaseTime / 9);
      this.flightPlane.position.set(0, 14 - p * 8, -p * 120);
      this.flightPlane.rotation.x = -p * 0.12;
      this.flightPlane.rotation.z = Math.sin(t * 0.7) * 0.04;
      const pp = this.flightPlane.position;
      if (this.phase === "flight") {
        // SIDE VIEW — watch the plane fly by with Happy in the window seat
        this.camPos.lerp(new THREE.Vector3(pp.x + 34, pp.y + 7, pp.z + 10), Math.min(1, dt * 2));
        this.camLook.lerp(new THREE.Vector3(pp.x, pp.y + 0.4, pp.z), Math.min(1, dt * 3));
      } else {
        // zoom out for the landing reveal
        this.camPos.lerp(new THREE.Vector3(pp.x + 46, pp.y + 20, pp.z + 52), Math.min(1, dt * 2));
        this.camLook.lerp(new THREE.Vector3(0, 3, -100), Math.min(1, dt * 2));
      }
    } else if (this.phase === "island") {
      // WASD / arrows / joystick movement
      let ix = this.joystick.x;
      let iz = this.joystick.y;
      if (this.keys["a"] || this.keys["arrowleft"]) ix -= 1;
      if (this.keys["d"] || this.keys["arrowright"]) ix += 1;
      if (this.keys["w"] || this.keys["arrowup"]) iz -= 1;
      if (this.keys["s"] || this.keys["arrowdown"]) iz += 1;
      const len = Math.hypot(ix, iz);
      if (len > 1) {
        ix /= len;
        iz /= len;
      }
      const speed = 9;
      this.dogIslandPos.x = THREE.MathUtils.clamp(this.dogIslandPos.x + ix * speed * dt, -50, 50);
      this.dogIslandPos.y = THREE.MathUtils.clamp(this.dogIslandPos.y + iz * speed * dt, -50, 50);
      // keep the dog on the island disc
      if (this.dogIslandPos.length() > 50) this.dogIslandPos.setLength(50);
      this.dog.group.position.set(this.dogIslandPos.x, 0, this.dogIslandPos.y);
      if (len > 0.05) {
        this.dog.setAction("run");
        this.dog.group.rotation.y = Math.atan2(ix, iz);
      } else {
        this.dog.setAction("idle");
      }
      this.camPos.lerp(
        new THREE.Vector3(this.dogIslandPos.x, 7.5, this.dogIslandPos.y + 11),
        Math.min(1, dt * 3)
      );
      this.camLook.lerp(
        new THREE.Vector3(this.dogIslandPos.x, 1.4, this.dogIslandPos.y),
        Math.min(1, dt * 4)
      );
      // nearest interactable
      let near: string | null = null;
      let best = 6.5;
      for (const it of this.interactables) {
        const d = it.pos.distanceTo(this.dogIslandPos);
        if (d < best) {
          best = d;
          near = it.id;
        }
      }
      if (near !== this.nearId) {
        this.nearId = near;
        this.opts.onNearChange?.(near);
      }
    } else {
      this.dog.setAction("idle");
      // stationary cameras for race / garage menus
      this.camPos.lerp(new THREE.Vector3(this.dogIslandPos.x, 7.5, this.dogIslandPos.y + 11), dt * 2);
      this.camLook.lerp(new THREE.Vector3(this.dogIslandPos.x, 1.4, this.dogIslandPos.y), dt * 2);
    }

    this.scratchLook.copy(this.camLook);
    this.camera.position.lerp(this.camPos, Math.min(1, dt * 2.6));
    this.camera.lookAt(this.scratchLook);
    this.renderer.render(this.scene, this.camera);
  };

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    window.removeEventListener("keydown", this.onKeyDown);
    window.removeEventListener("keyup", this.onKeyUp);
    window.removeEventListener("resize", this.resize);
    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}

/* Keep the island interactable list handy for the React layer. */
export function islandInteractables() {
  return RACE_TRACKS.map((t) => t.id);
}
