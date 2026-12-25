import * as THREE from "three";
import { Dog3D } from "../dog3d/DogModel";
import type { DogAction, DogBreed } from "../../types/pet";

export type HostSide = "left" | "right";
export type SpeakerSide = HostSide | "both" | null;

/**
 * Happy TV — the broadcast studio. A real 3D set: logo wall, glowing LED
 * strips, an anchor desk and TWO host dogs (the same model, side by side).
 * One host "talks" at a time via the `talk` action; the React overlay drives
 * the script and calls `perform()` to fire a unique celebration animation
 * for every poll answer the trainer picks.
 */
export class TVStudioScene3D {
  private container: HTMLElement;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  private clock = new THREE.Clock();
  private animFrame = 0;
  private destroyed = false;

  private hosts: Record<HostSide, Dog3D>;
  private speaker: SpeakerSide = null;

  // Broadcast dressing we animate every frame
  private ledMats: THREE.MeshBasicMaterial[] = [];
  private tallyLights: THREE.MeshStandardMaterial[] = [];
  private keySpots: Record<HostSide, THREE.SpotLight>;
  private accentA?: THREE.PointLight;
  private accentB?: THREE.PointLight;
  private exposureBase = 1.18;
  private flashBoost = 0;

  constructor(container: HTMLElement, breed: DogBreed = "golden", collarColor = "#e11d48") {
    this.container = container;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x05070f);
    this.scene.fog = new THREE.FogExp2(0x05070f, 0.028);

    this.camera = new THREE.PerspectiveCamera(
      42,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.1,
      80
    );
    this.camera.position.set(0, 2.15, 6.1);
    this.camera.lookAt(0, 1.3, 0);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = this.exposureBase;
    container.appendChild(this.renderer.domElement);

    this.buildSet();
    this.buildLights();

    // ---- The two co-hosts: the SAME dog model, side by side ----
    // Biscuit (left) wears the trainer's collar colour; Waffles (right) gets
    // a studio teal collar so the pair reads as two distinct anchors.
    const biscuit = new Dog3D(breed, collarColor || "#e11d48");
    biscuit.group.position.set(-1.32, 0, -0.15);
    biscuit.group.rotation.y = 0.3;
    biscuit.setAccessory("tophat");
    biscuit.setAction("sit", 0);
    this.scene.add(biscuit.group);

    const waffles = new Dog3D(breed, "#0e7490");
    waffles.group.position.set(1.32, 0, -0.15);
    waffles.group.rotation.y = -0.3;
    waffles.setAccessory("bowtie");
    waffles.setAction("sit", 0);
    this.scene.add(waffles.group);

    this.hosts = { left: biscuit, right: waffles };

    this.handleResize = this.handleResize.bind(this);
    window.addEventListener("resize", this.handleResize);
    this.loop();
  }

  // -----------------------------------------------------------------------
  // The set
  // -----------------------------------------------------------------------

  private buildSet() {
    // Glossy stage floor
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(9, 48),
      new THREE.MeshStandardMaterial({ color: 0x0d1524, roughness: 0.35, metalness: 0.55 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.scene.add(floor);

    // Warm circular rug under the anchor desk
    const rug = new THREE.Mesh(
      new THREE.CylinderGeometry(3.1, 3.16, 0.03, 44),
      new THREE.MeshStandardMaterial({ color: 0x1b2a4a, roughness: 0.9 })
    );
    rug.position.set(0, 0.015, 0.4);
    rug.receiveShadow = true;
    this.scene.add(rug);

    // Back wall
    const wall = new THREE.Mesh(
      new THREE.BoxGeometry(18, 8, 0.3),
      new THREE.MeshStandardMaterial({ color: 0x0a1120, roughness: 0.95 })
    );
    wall.position.set(0, 4, -4.4);
    wall.receiveShadow = true;
    this.scene.add(wall);

    // ---- The logo wall: HAPPY TV / THE UPDATE SHOW ----
    const logo = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 3.4), this.makeLogoTexture());
    logo.position.set(0, 3.4, -4.2);
    this.scene.add(logo);

    // LED strips framing the logo — colours cycle in the loop
    const strip = (w: number, h: number, x: number, y: number) => {
      const mat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
      const bar = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.08), mat);
      bar.position.set(x, y, -4.15);
      this.scene.add(bar);
      this.ledMats.push(mat);
    };
    strip(7.8, 0.09, 0, 5.18);
    strip(7.8, 0.09, 0, 1.62);
    strip(0.09, 3.65, -3.86, 3.4);
    strip(0.09, 3.65, 3.86, 3.4);

    // Side light towers with cycling panels
    [-6.4, 6.4].forEach((x) => {
      const tower = new THREE.Mesh(
        new THREE.BoxGeometry(0.5, 5.6, 0.5),
        new THREE.MeshStandardMaterial({ color: 0x111c30, roughness: 0.7 })
      );
      tower.position.set(x, 2.8, -3.4);
      this.scene.add(tower);
      for (let i = 0; i < 4; i += 1) {
        const mat = new THREE.MeshBasicMaterial({ color: 0xf472b6 });
        const panel = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.7, 0.06), mat);
        panel.position.set(x, 1.2 + i * 1.15, -3.12);
        this.scene.add(panel);
        this.ledMats.push(mat);
      }
    });

    // ---- The anchor desk ----
    const desk = new THREE.Group();
    const deskBody = new THREE.Mesh(
      new THREE.BoxGeometry(4.9, 0.92, 0.7),
      new THREE.MeshStandardMaterial({ color: 0x16233d, roughness: 0.6 })
    );
    deskBody.position.set(0, 0.46, 1.05);
    deskBody.castShadow = true;
    deskBody.receiveShadow = true;
    desk.add(deskBody);

    const deskTop = new THREE.Mesh(
      new THREE.BoxGeometry(5.15, 0.09, 0.92),
      new THREE.MeshStandardMaterial({ color: 0x24365c, roughness: 0.35, metalness: 0.4 })
    );
    deskTop.position.set(0, 0.965, 1.05);
    deskTop.castShadow = true;
    deskTop.receiveShadow = true;
    desk.add(deskTop);

    // Desk front banner
    const banner = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 0.72), this.makeBannerTexture());
    banner.position.set(0, 0.48, 1.41);
    desk.add(banner);

    // Little broadcast mics on the desk
    [-1.05, 1.05].forEach((x) => {
      const mic = new THREE.Group();
      const stick = new THREE.Mesh(
        new THREE.CylinderGeometry(0.02, 0.03, 0.42, 8),
        new THREE.MeshStandardMaterial({ color: 0x0b0f18, roughness: 0.4, metalness: 0.6 })
      );
      stick.position.y = 0.21;
      mic.add(stick);
      const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.07, 12, 10),
        new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.5 })
      );
      head.position.y = 0.44;
      mic.add(head);
      mic.position.set(x, 1.0, 1.05);
      mic.rotation.x = -0.25;
      desk.add(mic);
    });
    this.scene.add(desk);

    // ---- Stools for the hosts ----
    [-1.32, 1.32].forEach((x) => {
      const stool = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.5, 0.5, 18),
        new THREE.MeshStandardMaterial({ color: 0x2a1a3f, roughness: 0.8 })
      );
      stool.position.set(x, 0.25, -0.15);
      stool.castShadow = true;
      stool.receiveShadow = true;
      this.scene.add(stool);
    });

    // ---- Two studio cameras flanking the shot, tally lights blinking ----
    [-3.9, 3.9].forEach((x) => {
      const cam = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(0.62, 0.5, 0.9),
        new THREE.MeshStandardMaterial({ color: 0x10151f, roughness: 0.5, metalness: 0.4 })
      );
      body.position.y = 1.5;
      cam.add(body);
      const lens = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.2, 0.5, 14),
        new THREE.MeshStandardMaterial({ color: 0x05070c, roughness: 0.25, metalness: 0.7 })
      );
      lens.rotation.x = Math.PI / 2;
      lens.position.set(0, 1.5, 0.62);
      cam.add(lens);
      const tripod = new THREE.Mesh(
        new THREE.CylinderGeometry(0.05, 0.16, 1.3, 10),
        new THREE.MeshStandardMaterial({ color: 0x0b0f18, roughness: 0.6, metalness: 0.5 })
      );
      tripod.position.y = 0.65;
      cam.add(tripod);
      // Tally light — the red "you are on air" bulb
      const tallyMat = new THREE.MeshStandardMaterial({
        color: 0xff2d2d,
        emissive: 0xff2d2d,
        emissiveIntensity: 1.4,
      });
      const tally = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), tallyMat);
      tally.position.set(0, 1.82, 0.2);
      cam.add(tally);
      this.tallyLights.push(tallyMat);

      cam.position.set(x, 0, 3.1);
      cam.rotation.y = x < 0 ? 0.55 : -0.55;
      this.scene.add(cam);
    });
  }

  private makeLogoTexture(): THREE.MeshBasicMaterial {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 512;
    const f = c.getContext("2d")!;
    const grad = f.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, "#0b1e3a");
    grad.addColorStop(1, "#123b63");
    f.fillStyle = grad;
    f.fillRect(0, 0, 1024, 512);

    // Paw watermark
    f.fillStyle = "rgba(148, 197, 255, 0.10)";
    f.beginPath();
    f.ellipse(512, 330, 120, 96, 0, 0, Math.PI * 2);
    f.fill();
    for (let i = 0; i < 4; i += 1) {
      f.beginPath();
      f.ellipse(400 + i * 76, 208, 34, 44, -0.2 + i * 0.13, 0, Math.PI * 2);
      f.fill();
    }

    f.textAlign = "center";
    f.fillStyle = "#facc15";
    f.font = "900 118px system-ui, sans-serif";
    f.fillText("HAPPY TV", 512, 170);
    f.fillStyle = "#f8fafc";
    f.font = "800 52px system-ui, sans-serif";
    f.fillText("THE UPDATE SHOW", 512, 250);

    // Red LIVE chip baked into the set dressing
    f.fillStyle = "#dc2626";
    this.roundRect(f, 402, 300, 220, 64, 32);
    f.fill();
    f.fillStyle = "#ffffff";
    f.beginPath();
    f.arc(444, 332, 12, 0, Math.PI * 2);
    f.fill();
    f.font = "900 40px system-ui, sans-serif";
    f.fillText("LIVE", 530, 346);

    f.fillStyle = "#93c5fd";
    f.font = "700 34px system-ui, sans-serif";
    f.fillText("STUDIO 1 · HAPPY CITY", 512, 432);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshBasicMaterial({ map: tex });
  }

  private makeBannerTexture(): THREE.MeshBasicMaterial {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 164;
    const f = c.getContext("2d")!;
    f.fillStyle = "#0e7490";
    f.fillRect(0, 0, 1024, 164);
    f.fillStyle = "#facc15";
    f.fillRect(0, 0, 1024, 10);
    f.fillRect(0, 154, 1024, 10);
    f.textAlign = "center";
    f.fillStyle = "#f8fafc";
    // Auto-fit: shrink until the line comfortably fits the 1024px canvas.
    const slogan = "🐾 HAPPY TV · BISCUIT & WAFFLES";
    let size = 58;
    f.font = `900 ${size}px system-ui, sans-serif`;
    while (f.measureText(slogan).width > 950 && size > 24) {
      size -= 2;
      f.font = `900 ${size}px system-ui, sans-serif`;
    }
    f.fillText(slogan, 512, 102);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshBasicMaterial({ map: tex });
  }

  private roundRect(
    f: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number
  ) {
    f.beginPath();
    f.moveTo(x + r, y);
    f.arcTo(x + w, y, x + w, y + h, r);
    f.arcTo(x + w, y + h, x, y + h, r);
    f.arcTo(x, y + h, x, y, r);
    f.arcTo(x, y, x + w, y, r);
    f.closePath();
  }

  private buildLights() {
    this.scene.add(new THREE.AmbientLight(0x8aa3c7, 0.9));
    const hemi = new THREE.HemisphereLight(0xbdd7ff, 0x1a1030, 0.7);
    this.scene.add(hemi);

    // One key spotlight per host — the speaking host's light rides up.
    const makeSpot = (x: number) => {
      const spot = new THREE.SpotLight(0xfff2d9, 26, 30, Math.PI / 5.5, 0.45, 1.4);
      spot.position.set(x, 6.2, 3.6);
      spot.castShadow = true;
      spot.shadow.mapSize.set(1024, 1024);
      const target = new THREE.Object3D();
      target.position.set(x * 0.22, 1.1, -0.15);
      this.scene.add(target);
      spot.target = target;
      this.scene.add(spot);
      return spot;
    };
    this.keySpots = { left: makeSpot(-2.2), right: makeSpot(2.2) };

    // Rim light from behind for that broadcast separation
    const rim = new THREE.DirectionalLight(0x7fb2ff, 1.1);
    rim.position.set(0, 4.5, -5);
    this.scene.add(rim);

    // Coloured accents that slowly drift through the studio
    this.accentA = new THREE.PointLight(0xf472b6, 10, 18, 1.6);
    this.accentA.position.set(-4.6, 2.6, -2.2);
    this.scene.add(this.accentA);
    this.accentB = new THREE.PointLight(0x38bdf8, 10, 18, 1.6);
    this.accentB.position.set(4.6, 2.6, -2.2);
    this.scene.add(this.accentB);

    // Soft front fill so both faces always read on camera
    const fill = new THREE.PointLight(0xdce9ff, 5.5, 12, 1.5);
    fill.position.set(0, 2.2, 4.6);
    this.scene.add(fill);
  }

  // -----------------------------------------------------------------------
  // Public API — driven by the React broadcast UI
  // -----------------------------------------------------------------------

  /** Point the "talking" spotlight + talk animation at one host, both, or none. */
  setSpeaker(side: SpeakerSide) {
    this.speaker = side;
    (Object.keys(this.hosts) as HostSide[]).forEach((key) => {
      const speaking = side === key || side === "both";
      this.hosts[key].setAction(speaking ? "talk" : "sit", 0);
    });
  }

  /** Fire a one-shot animation on one host (or both). Returns to sit when done. */
  perform(side: HostSide | "both", action: DogAction, durationSeconds: number) {
    const targets = side === "both" ? (["left", "right"] as HostSide[]) : [side];
    for (const key of targets) {
      this.hosts[key].setAction(action, durationSeconds);
    }
    // After the trick finishes the anchor returns to the desk pose.
    window.setTimeout(() => {
      if (this.destroyed) return;
      (targets as HostSide[]).forEach((key) => {
        const dog = this.hosts[key];
        const backToDesk = this.speaker === key || this.speaker === "both";
        dog.setAction(backToDesk ? "talk" : "sit", 0);
      });
    }, Math.max(0.4, durationSeconds) * 1000 + 60);
  }

  /** A bright camera flash, like the press pit going off. */
  flash() {
    this.flashBoost = 1.35;
  }

  // -----------------------------------------------------------------------
  // Loop
  // -----------------------------------------------------------------------

  private loop = () => {
    if (this.destroyed) return;
    this.animFrame = requestAnimationFrame(this.loop);
    const delta = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.getElapsedTime();

    this.hosts.left.update(delta, elapsed);
    this.hosts.right.update(delta, elapsed);

    // LED strips cycle through the studio palette
    const palette = [0x38bdf8, 0xf472b6, 0xfacc15, 0x4ade80];
    this.ledMats.forEach((mat, i) => {
      const phase = (elapsed * 0.35 + i * 0.18) % palette.length;
      const a = Math.floor(phase);
      const b = (a + 1) % palette.length;
      const mix = phase - a;
      const ca = new THREE.Color(palette[a]);
      const cb = new THREE.Color(palette[b]);
      mat.color.copy(ca.lerp(cb, mix));
    });

    // Tally lights pulse faster while their camera's host is on air
    const pulse = 1.1 + Math.sin(elapsed * (this.speaker ? 7 : 2.4)) * 0.9;
    this.tallyLights.forEach((mat) => {
      mat.emissiveIntensity = Math.max(0.25, pulse);
    });

    // Speaking host gets the brighter key light
    (Object.keys(this.keySpots) as HostSide[]).forEach((key) => {
      const spot = this.keySpots[key];
      const goal = this.speaker === key || this.speaker === "both" ? 40 : 20;
      spot.intensity += (goal - spot.intensity) * Math.min(1, delta * 5);
    });

    // Accents drift
    if (this.accentA && this.accentB) {
      this.accentA.intensity = 8 + Math.sin(elapsed * 1.3) * 3;
      this.accentB.intensity = 8 + Math.cos(elapsed * 1.1) * 3;
    }

    // Broadcast camera: gentle operator sway
    this.camera.position.x = Math.sin(elapsed * 0.32) * 0.14;
    this.camera.position.y = 2.15 + Math.sin(elapsed * 0.5) * 0.035;
    this.camera.lookAt(0, 1.32, 0);

    // Flash decay
    if (this.flashBoost > 0) {
      this.flashBoost = Math.max(0, this.flashBoost - delta * 2.6);
      this.renderer.toneMappingExposure = this.exposureBase + this.flashBoost;
    } else {
      this.renderer.toneMappingExposure = this.exposureBase;
    }

    this.renderer.render(this.scene, this.camera);
  };

  private handleResize = () => {
    const w = this.container.clientWidth;
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  destroy() {
    this.destroyed = true;
    cancelAnimationFrame(this.animFrame);
    window.removeEventListener("resize", this.handleResize);
    this.scene.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.geometry?.dispose();
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const m of mats) m?.dispose();
      }
    });
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}