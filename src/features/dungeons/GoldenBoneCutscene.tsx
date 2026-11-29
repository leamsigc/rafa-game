import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import type { DogBreed } from "../../types/pet";
import { Dog3D } from "../dog3d/DogModel";
import { useT } from "../i18n/I18nContext";

interface GoldenBoneCutsceneProps {
  breed: DogBreed;
  collarColor?: string;
  /** How many golden bones have been found so far. */
  found: number;
  onDone: () => void;
}

/**
 * Golden Bone showcase.
 *
 * A close-up 3D cutscene: Happy twirls in a pool of warm light while his new
 * golden bone glints in front of him, the camera arcing in for the reveal.
 * Tapping anywhere skips it.
 */
export const GoldenBoneCutscene: React.FC<GoldenBoneCutsceneProps> = ({
  breed,
  collarColor = "#e11d48",
  found,
  onDone,
}) => {
  const t = useT();
  const mountRef = useRef<HTMLDivElement>(null);
  const doneRef = useRef(false);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;
  const [leaving, setLeaving] = useState(false);

  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    onDoneRef.current();
  };

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const width = mount.clientWidth || window.innerWidth;
    const height = mount.clientHeight || window.innerHeight;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 60);

    // ---- Warm stage lighting ----
    scene.add(new THREE.HemisphereLight(0xfff1c9, 0x2a1a05, 1.1));

    const key = new THREE.DirectionalLight(0xfff4d6, 2.5);
    key.position.set(3, 6, 5);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.left = -5;
    key.shadow.camera.right = 5;
    key.shadow.camera.top = 6;
    key.shadow.camera.bottom = -2;
    scene.add(key);

    const rim = new THREE.PointLight(0xffb703, 40, 18);
    rim.position.set(-3.4, 2.6, 2.8);
    scene.add(rim);

    // ---- Stage floor + glowing rings ----
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(6, 64),
      new THREE.MeshStandardMaterial({ color: 0x24170a, roughness: 0.55, metalness: 0.35 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const ringMat = new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.75 });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.028, 8, 96), ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.015;
    scene.add(ring);

    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(2.65, 0.018, 8, 96), ringMat.clone());
    (ring2.material as THREE.MeshBasicMaterial).opacity = 0.35;
    ring2.rotation.x = Math.PI / 2;
    ring2.position.y = 0.015;
    scene.add(ring2);

    // ---- Happy ----
    const dog = new Dog3D(breed, collarColor);
    dog.group.scale.setScalar(1.12);
    dog.setAction("idle");
    dog.group.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      }
    });
    scene.add(dog.group);

    // ---- The golden bone (floating in front of Happy, always camera-facing) ----
    const boneMat = new THREE.MeshStandardMaterial({
      color: 0xffd166,
      emissive: 0xb45309,
      emissiveIntensity: 0.55,
      metalness: 0.85,
      roughness: 0.2,
    });
    const bone = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.54, 16), boneMat);
    shaft.rotation.z = Math.PI / 2;
    bone.add(shaft);
    const lobeGeom = new THREE.SphereGeometry(0.135, 18, 14);
    [-0.28, 0.28].forEach((x) => {
      [-0.1, 0.1].forEach((y) => {
        const lobe = new THREE.Mesh(lobeGeom, boneMat);
        lobe.position.set(x, y, 0);
        bone.add(lobe);
      });
    });
    bone.scale.setScalar(0.9);
    bone.position.set(0.7, 2.2, 1.25);
    scene.add(bone);

    // Soft glow billboard behind the bone.
    const glowCanvas = document.createElement("canvas");
    glowCanvas.width = 128;
    glowCanvas.height = 128;
    const gctx = glowCanvas.getContext("2d");
    if (gctx) {
      const grad = gctx.createRadialGradient(64, 64, 4, 64, 64, 62);
      grad.addColorStop(0, "rgba(255,224,138,0.95)");
      grad.addColorStop(0.35, "rgba(255,183,3,0.45)");
      grad.addColorStop(1, "rgba(255,183,3,0)");
      gctx.fillStyle = grad;
      gctx.fillRect(0, 0, 128, 128);
    }
    const glowTex = new THREE.CanvasTexture(glowCanvas);
    glowTex.colorSpace = THREE.SRGBColorSpace;
    const glow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    glow.scale.set(1.4, 1.4, 1);
    glow.position.set(0.7, 2.2, 1.2);
    scene.add(glow);

    const boneLight = new THREE.PointLight(0xffcf5c, 2.6, 4);
    boneLight.position.set(0.7, 2.4, 1.55);
    scene.add(boneLight);

    // ---- Swirling golden sparks ----
    const sparkleMat = new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.95 });
    const sparks: { mesh: THREE.Mesh; angle: number; radius: number; y: number; speed: number }[] = [];
    for (let i = 0; i < 42; i++) {
      const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.018 + Math.random() * 0.03), sparkleMat);
      const angle = Math.random() * Math.PI * 2;
      const radius = 1.1 + Math.random() * 1.9;
      const y = 0.2 + Math.random() * 2.4;
      mesh.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
      mesh.scale.set(1, 1.8, 1);
      scene.add(mesh);
      sparks.push({ mesh, angle, radius, y, speed: 0.5 + Math.random() * 1.2 });
    }

    // ---- Animation ----
    const clock = new THREE.Clock();
    let elapsed = 0;
    let raf = 0;
    const easeOut = (v: number) => 1 - Math.pow(1 - v, 3);
    const smooth = (v: number) => v * v * (3 - 2 * v);

    const animate = () => {
      raf = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      elapsed += dt;
      const time = elapsed;

      // Camera: swoop in and hold a close 3/4 view while Happy shows off.
      const push = easeOut(Math.min(1, time / 0.85));
      const radius = 7.4 - 1.7 * push;
      const arc = smooth(Math.min(1, time / 3.2));
      const angle = 0.34 + arc * 0.26;
      const camY = 1.95 + Math.sin(time * 1.6) * 0.05;
      camera.position.set(Math.sin(angle) * radius, camY, Math.cos(angle) * radius);
      camera.lookAt(0, 1.3, 0);

      // One quick happy swirl, then he faces the camera to present the bone.
      const swirl = easeOut(Math.min(1, time / 1.25));
      dog.group.rotation.y = swirl * Math.PI * 2;
      const hopPhase = Math.max(0, Math.min(1, time / 1.25));
      dog.group.position.y = Math.sin(hopPhase * Math.PI * 4) * 0.09 * (1 - hopPhase);

      // The bone floats just above his muzzle, gleaming at the camera.
      const boneY = 2.2 + Math.sin(time * 4.4) * 0.05;
      bone.position.y = boneY;
      bone.rotation.y = time * 2.4;
      bone.rotation.z = Math.sin(time * 2.2) * 0.08;
      bone.scale.setScalar(0.9 + Math.sin(time * 3.4) * 0.035);
      glow.position.y = boneY;
      boneLight.position.y = boneY + 0.25;
      (boneMat as THREE.MeshStandardMaterial).emissiveIntensity = 0.55 + Math.sin(time * 5) * 0.15;
      glow.material.opacity = 0.7 + Math.sin(time * 4.6) * 0.2;
      boneLight.intensity = 3.2 + Math.sin(time * 6) * 1.1;

      ring.scale.setScalar(1 + Math.sin(time * 2.2) * 0.035);
      ring2.scale.setScalar(1 + Math.sin(time * 2.2 + 1) * 0.05);

      sparks.forEach((s) => {
        s.angle += dt * s.speed;
        s.mesh.position.x = Math.cos(s.angle) * s.radius;
        s.mesh.position.z = Math.sin(s.angle) * s.radius;
        s.mesh.position.y = s.y + Math.sin(time * 2 + s.radius) * 0.15;
        s.mesh.rotation.y += dt * 3;
        s.mesh.rotation.x += dt * 2;
      });

      dog.update(dt, time);
      renderer.render(scene, camera);
    };
    animate();

    const onResize = () => {
      const w = mount.clientWidth || window.innerWidth;
      const h = mount.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", onResize);

    const fadeTimer = window.setTimeout(() => setLeaving(true), 3350);
    const doneTimer = window.setTimeout(() => finish(), 3850);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        const materials = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : [];
        materials.forEach((material) => {
          const std = material as THREE.MeshStandardMaterial;
          std.map?.dispose();
          std.emissiveMap?.dispose();
          material.dispose();
        });
      });
      glowTex.dispose();
      scene.clear();
      renderer.dispose();
      if (mount.contains(renderer.domElement)) mount.removeChild(renderer.domElement);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [breed, collarColor]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" || event.key === " " || event.key === "Enter") {
        event.preventDefault();
        finish();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      className={`fixed inset-0 z-[120] cursor-pointer overflow-hidden transition-opacity duration-500 ${
        leaving ? "opacity-0" : "opacity-100"
      }`}
      style={{
        background:
          "radial-gradient(circle at 50% 40%, #4a3208 0%, #241604 42%, #0b0703 74%, #030201 100%)",
      }}
      onClick={finish}
      role="dialog"
      aria-label={t("Golden bone found")}
    >
      <div ref={mountRef} className="absolute inset-0" />

      {/* Warm vignette */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 50% 45%, transparent 28%, rgba(0,0,0,0.45) 82%, rgba(0,0,0,0.8) 100%)",
        }}
      />

      <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-col items-center px-6 pt-8 sm:pt-12 text-center">
        <p className="text-[10px] font-black uppercase tracking-[0.42em] text-amber-200/90">
          {t("Happy found")}
        </p>
        <h2 className="mt-1 text-3xl sm:text-5xl font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-b from-amber-50 via-yellow-300 to-amber-500 drop-shadow-[0_4px_18px_rgba(255,183,3,0.35)]">
          {t("GOLDEN BONE!")}
        </h2>
        <p className="mt-1 text-xs sm:text-sm font-bold text-amber-100/80">
          {t("{found}/3 golden bones collected", { found })}
        </p>
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center gap-1 px-6 pb-7 text-center">
        <p className="text-[11px] sm:text-xs font-bold text-amber-100/75">
          {t("Happy swirls around to show off his shiny prize!")}
        </p>
        <p className="text-[9px] font-black uppercase tracking-[0.24em] text-amber-200/50">
          {t("Tap to continue")}
        </p>
      </div>
    </div>
  );
};
