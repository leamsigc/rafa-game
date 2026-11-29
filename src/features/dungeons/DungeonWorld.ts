import * as THREE from "three";
import type { DogBreed } from "../../types/pet";
import { BREED_COATS, THEME_COLORS, type DungeonEnemy, type RoomTheme } from "./dungeonData";

/**
 * A tiny self-contained Three.js diorama for Happy & Dungeons.
 * The player and the enemy face each other in a torch-lit stone room.
 * Deliberately lightweight: a handful of primitives, one animation loop.
 */
export class DungeonWorld {
  private mount: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private raf = 0;
  private clock = new THREE.Clock();
  private disposed = false;

  private hero = new THREE.Group();
  private heroBody!: THREE.Mesh;
  private enemy = new THREE.Group();
  private room = new THREE.Group();
  private torchLights: THREE.PointLight[] = [];
  private torchFlames: THREE.Mesh[] = [];
  private enemyLabel?: THREE.Sprite;
  private shakeUntil = 0;
  private lungeUntil = 0;
  private lungeDir = 1;
  private resizeObs?: ResizeObserver;

  constructor(mount: HTMLElement, breed: DogBreed) {
    this.mount = mount;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(mount.clientWidth || 800, mount.clientHeight || 480);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    mount.appendChild(this.renderer.domElement);
    this.renderer.domElement.style.width = "100%";
    this.renderer.domElement.style.height = "100%";
    this.renderer.domElement.style.display = "block";
    this.renderer.domElement.style.borderRadius = "18px";

    this.camera = new THREE.PerspectiveCamera(46, 1, 0.1, 100);
    this.camera.position.set(0, 2.5, 6.2);
    this.camera.lookAt(0, 1.15, -0.6);

    this.scene.add(new THREE.AmbientLight(0xffffff, 0.55));
    const moon = new THREE.DirectionalLight(0xbfd4ff, 0.55);
    moon.position.set(-3, 6, 3);
    moon.castShadow = true;
    this.scene.add(moon);

    this.scene.add(this.room);
    this.scene.add(this.hero);
    this.scene.add(this.enemy);
    this.buildHero(breed);
    this.setRoom("stone");

    this.resizeObs = new ResizeObserver(() => this.resize());
    this.resizeObs.observe(mount);
    this.resize();
    this.animate();
  }

  private resize() {
    const w = this.mount.clientWidth || 800;
    const h = this.mount.clientHeight || 480;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  private mat(color: number) {
    return new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0.02 });
  }

  /* ------------------------------------------------------------------ room */

  setRoom(theme: RoomTheme) {
    this.clearGroup(this.room);
    this.torchLights = [];
    this.torchFlames = [];
    const c = THEME_COLORS[theme];
    this.scene.background = new THREE.Color(c.fog);
    this.scene.fog = new THREE.Fog(c.fog, 6, 16);

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), this.mat(c.floor));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.room.add(floor);

    // Tile grout lines give the floor some texture without loading textures.
    const grout = new THREE.LineBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.25 });
    for (let i = -5; i <= 5; i += 1) {
      const g1 = new THREE.LineSegments(
        new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(i, 0.012, -6), new THREE.Vector3(i, 0.012, 6),
        ]), grout
      );
      const g2 = new THREE.LineSegments(
        new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(-6, 0.012, i), new THREE.Vector3(6, 0.012, i),
        ]), grout
      );
      this.room.add(g1, g2);
    }

    const back = new THREE.Mesh(new THREE.BoxGeometry(12, 6, 0.4), this.mat(c.wall));
    back.position.set(0, 3, -6);
    back.receiveShadow = true;
    this.room.add(back);
    for (const sx of [-1, 1]) {
      const side = new THREE.Mesh(new THREE.BoxGeometry(0.4, 6, 12), this.mat(c.wall));
      side.position.set(sx * 6, 3, 0);
      side.receiveShadow = true;
      this.room.add(side);
      // Brick-ish seams on the back wall
      for (let row = 0; row < 5; row += 1) {
        const seam = new THREE.Mesh(
          new THREE.BoxGeometry(11.6, 0.05, 0.06),
          new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.18 })
        );
        seam.position.set(0, 0.8 + row * 1.05, -5.78);
        this.room.add(seam);
      }
      this.addTorch(sx * 3.6, 2.4, -5.5, c.light);
    }

    // Little rubble / bones scattered on the floor.
    for (let i = 0; i < 7; i += 1) {
      const pebble = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.12 + (i % 3) * 0.05, 0),
        this.mat(i % 2 ? c.wall : 0xe8e0cf)
      );
      pebble.position.set(-4.5 + (i * 1.7) % 9, 0.1, -3.6 + (i * 0.9) % 4);
      pebble.rotation.set(i, i * 0.7, 0);
      this.room.add(pebble);
    }
  }

  private addTorch(x: number, y: number, z: number, color: number) {
    const bracket = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.7, 8), this.mat(0x3b2c22));
    bracket.position.set(x, y - 0.35, z);
    bracket.rotation.x = 0.25;
    this.room.add(bracket);
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.16, 0.42, 8),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95 })
    );
    flame.position.set(x, y + 0.05, z + 0.08);
    this.room.add(flame);
    this.torchFlames.push(flame);
    const light = new THREE.PointLight(color, 1.7, 9);
    light.position.set(x, y + 0.2, z + 0.4);
    this.room.add(light);
    this.torchLights.push(light);
  }

  /* ------------------------------------------------------------------ hero */

  private buildHero(breed: DogBreed) {
    this.clearGroup(this.hero);
    const coat = BREED_COATS[breed] || BREED_COATS.golden;
    const fur = this.mat(coat);
    const cream = this.mat(0xf2e3c8);
    const dark = this.mat(0x35291f);

    const body = new THREE.Mesh(new THREE.SphereGeometry(0.52, 20, 16), fur);
    body.scale.set(1.05, 0.92, 1.35);
    body.position.set(0, 0.68, 0);
    body.castShadow = true;
    this.hero.add(body);
    this.heroBody = body;

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 20, 16), fur);
    head.position.set(0, 1.28, 0.42);
    head.castShadow = true;
    this.hero.add(head);
    const snout = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 12), cream);
    snout.scale.set(1, 0.75, 1.2);
    snout.position.set(0, 1.2, 0.74);
    this.hero.add(snout);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), dark);
    nose.position.set(0, 1.23, 0.91);
    this.hero.add(nose);
    for (const sx of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.34, 10), fur);
      ear.position.set(sx * 0.26, 1.55, 0.34);
      ear.rotation.z = sx * 0.28;
      this.hero.add(ear);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), dark);
      eye.position.set(sx * 0.16, 1.34, 0.72);
      this.hero.add(eye);
      for (const pz of [-0.3, 0.3]) {
        const paw = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.42, 10), fur);
        paw.position.set(sx * 0.3, 0.26, pz);
        paw.castShadow = true;
        this.hero.add(paw);
      }
    }
    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.09, 0.62, 8), fur);
    tail.position.set(0, 0.95, -0.66);
    tail.rotation.x = -0.9;
    this.hero.add(tail);
    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.28, 0.055, 8, 18),
      this.mat(0xbc4749)
    );
    collar.position.set(0, 1.05, 0.52);
    collar.rotation.x = Math.PI / 2.6;
    this.hero.add(collar);

    this.hero.position.set(-1.7, 0, 0.9);
    this.hero.rotation.y = 0.45;
  }

  /* ----------------------------------------------------------------- enemy */

  setEnemy(enemy: DungeonEnemy | null) {
    this.clearGroup(this.enemy);
    this.enemyLabel = undefined;
    if (!enemy) return;
    const bodyMat = this.mat(enemy.color);
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.72, 20, 16), bodyMat);
    body.scale.set(1, 1.1, 0.9);
    body.position.y = 0.85;
    body.castShadow = true;
    this.enemy.add(body);
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x120c18 });
    for (const sx of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10), eyeMat);
      eye.position.set(sx * 0.24, 1.05, 0.63);
      this.enemy.add(eye);
      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.045, 0.05), eyeMat);
      brow.position.set(sx * 0.24, 1.22, 0.64);
      brow.rotation.z = sx * -0.22;
      this.enemy.add(brow);
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.36, 8), this.mat(0xf0e6d2));
      horn.position.set(sx * 0.4, 1.6, 0.1);
      horn.rotation.z = sx * 0.3;
      this.enemy.add(horn);
    }
    if (enemy.boss) {
      const crown = new THREE.Mesh(
        new THREE.CylinderGeometry(0.34, 0.38, 0.22, 6),
        new THREE.MeshStandardMaterial({ color: 0xffd54f, metalness: 0.6, roughness: 0.3 })
      );
      crown.position.y = 1.85;
      this.enemy.add(crown);
    }
    // Emoji badge floating above the creature.
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 128;
    const ctx = canvas.getContext("2d")!;
    ctx.font = "96px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(enemy.emoji, 64, 68);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true }));
    sprite.scale.set(1.1, 1.1, 1);
    sprite.position.set(0, 2.25, 0);
    this.enemy.add(sprite);
    this.enemyLabel = sprite;

    this.enemy.position.set(1.5, 0, -1.4);
    this.enemy.rotation.y = -0.4;
  }

  /* ----------------------------------------------------------- interactions */

  /** Play a quick lunge: Happy bites when dir = 1, the enemy strikes when -1. */
  attack(dir: 1 | -1 = 1) {
    this.lungeDir = dir;
    this.lungeUntil = performance.now() + 330;
  }

  /** Tiny camera shake when Happy takes damage. */
  hurt() {
    this.shakeUntil = performance.now() + 320;
  }

  private clearGroup(group: THREE.Group) {
    while (group.children.length) {
      const child = group.children[0] as THREE.Mesh;
      group.remove(child);
      child.geometry?.dispose?.();
      const m = child.material as THREE.Material | THREE.Material[] | undefined;
      if (Array.isArray(m)) m.forEach((x) => x.dispose());
      else m?.dispose?.();
    }
  }

  private animate = () => {
    if (this.disposed) return;
    this.raf = requestAnimationFrame(this.animate);
    const t = this.clock.getElapsedTime();
    const now = performance.now();

    // Torch flicker
    this.torchLights.forEach((l, i) => {
      l.intensity = 1.5 + Math.sin(t * 9 + i * 2.3) * 0.3 + Math.sin(t * 21 + i) * 0.12;
    });
    this.torchFlames.forEach((f, i) => {
      f.scale.setScalar(0.92 + Math.sin(t * 11 + i) * 0.1);
    });

    // Hero idle bob + breathing
    const bob = Math.sin(t * 2.1) * 0.035;
    this.hero.position.y = bob;
    this.heroBody.scale.y = 0.92 + Math.sin(t * 2.1) * 0.018;
    const lunging = now < this.lungeUntil;
    const lunge = lunging ? Math.sin(((this.lungeUntil - now) / 330) * Math.PI) * 0.75 : 0;
    this.hero.position.z = 0.9 + lunge * this.lungeDir;
    this.hero.rotation.z = lunging ? -0.12 * this.lungeDir : 0;

    // Enemy idle hover
    this.enemy.position.y = Math.sin(t * 1.7 + 1) * 0.08;
    this.enemy.rotation.y = -0.4 + Math.sin(t * 0.9) * 0.16;
    if (this.enemyLabel) this.enemyLabel.position.y = 2.25 + Math.sin(t * 2.4) * 0.09;

    // Camera shake on hit
    if (now < this.shakeUntil) {
      const k = (this.shakeUntil - now) / 320;
      this.camera.position.x = Math.sin(now * 0.09) * 0.09 * k;
      this.camera.position.y = 2.5 + Math.cos(now * 0.11) * 0.06 * k;
    } else {
      this.camera.position.x = 0;
      this.camera.position.y = 2.5;
    }
    this.camera.lookAt(0, 1.15, -0.6);
    this.renderer.render(this.scene, this.camera);
  };

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    this.resizeObs?.disconnect();
    this.clearGroup(this.room);
    this.clearGroup(this.hero);
    this.clearGroup(this.enemy);
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.mount) {
      this.mount.removeChild(this.renderer.domElement);
    }
  }
}
