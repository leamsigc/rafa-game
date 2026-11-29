import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import { X, Coins, Check, ShoppingBag, Lock } from "lucide-react";
import { sound } from "../../utils/audio";
import { useT } from "../i18n/I18nContext";
import {
  createPlaygroundModel,
  getPlaygroundItem,
  PLAYGROUND_ITEMS,
  type PlaygroundItemId,
} from "../dog3d/playgroundModels";

interface PlaygroundShopModalProps {
  coins: number;
  itemId: PlaygroundItemId;
  owned: string[];
  onBuy: (id: PlaygroundItemId) => void;
  onClose: () => void;
}

/**
 * Rotating 3D preview of the selected playground model. Uses the exact same
 * three.js model that is displayed inside the Shop and placed in the park.
 */
const ModelPreview: React.FC<{ id: PlaygroundItemId }> = ({ id }) => {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 50);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(mount.clientWidth, mount.clientHeight || 190);
    mount.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 1.1));
    const key = new THREE.DirectionalLight(0xffffff, 2.1);
    key.position.set(3.5, 6, 4);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xbfdbfe, 0.9);
    fill.position.set(-4, 2, -3);
    scene.add(fill);

    // Soft display disc under the model
    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(2.5, 2.6, 0.16, 40),
      new THREE.MeshStandardMaterial({ color: 0xe7e5e4, roughness: 0.9 })
    );
    disc.position.y = -0.08;
    scene.add(disc);

    const model = createPlaygroundModel(id);
    const box = new THREE.Box3().setFromObject(model);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const fit = 3.5 / Math.max(size.x, size.y, size.z, 0.001);
    model.scale.setScalar(fit);
    model.position.set(-center.x * fit, -box.min.y * fit, -center.z * fit);
    const spin = new THREE.Group();
    spin.add(model);
    scene.add(spin);

    camera.position.set(0, 2.1, 6.4);
    camera.lookAt(0, 1.1, 0);

    let raf = 0;
    const t0 = performance.now();
    const loop = () => {
      const t = (performance.now() - t0) / 1000;
      spin.rotation.y = t * 0.7;
      renderer.render(scene, camera);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    const onResize = () => {
      const w = mount.clientWidth;
      const h = mount.clientHeight || 190;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    window.addEventListener("resize", onResize);
    onResize();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      scene.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        const mat = mesh.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
        else mat?.dispose();
      });
      renderer.dispose();
      if (renderer.domElement.parentElement === mount) mount.removeChild(renderer.domElement);
    };
  }, [id]);

  return <div ref={mountRef} className="w-full h-[190px] rounded-2xl overflow-hidden bg-gradient-to-b from-sky-50 to-stone-200" />;
};

/**
 * The counter menu of the city Shop. Two 3D models are on display in the
 * shop itself; tapping one opens this card with a live rotating preview.
 */
export const PlaygroundShopModal: React.FC<PlaygroundShopModalProps> = ({
  coins,
  itemId,
  owned,
  onBuy,
  onClose,
}) => {
  const t = useT();
  const item = getPlaygroundItem(itemId) ?? PLAYGROUND_ITEMS[0];
  const isOwned = owned.includes(item.id);
  const canAfford = coins >= item.price;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-stone-200 overflow-hidden">
        <div className="bg-gradient-to-r from-emerald-700 via-emerald-600 to-lime-600 px-6 py-4 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-2xl bg-white/20">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-black leading-tight">{t("Shop")}</h2>
              <p className="text-[11px] text-emerald-100 font-medium">{t("Playground gear for Happy")}</p>
            </div>
          </div>
          <button
            onClick={() => {
              sound.playButtonTap();
              onClose();
            }}
            className="p-1.5 rounded-full bg-white/10 hover:bg-white/25 transition"
            aria-label={t("Close Shop")}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5">
          <ModelPreview id={item.id} />

          <div className="mt-4 flex items-start gap-3">
            <div className="text-3xl leading-none drop-shadow-sm">{item.icon}</div>
            <div className="flex-1">
              <h3 className="text-lg font-black text-stone-800">{t(item.name)}</h3>
              <p className="text-xs text-stone-500 leading-relaxed mt-0.5">{t(item.blurb)}</p>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between bg-stone-50 border border-stone-200 rounded-2xl px-4 py-3">
            <span className="text-xs font-bold text-stone-500 uppercase tracking-wider">{t("Price")}</span>
            <span className="flex items-center gap-1.5 font-black text-amber-600">
              <Coins className="w-4 h-4 fill-amber-500" /> {item.price}
            </span>
          </div>

          <div className="mt-4">
            {isOwned ? (
              <div className="w-full py-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 font-bold text-sm flex items-center justify-center gap-2">
                <Check className="w-4 h-4" /> {t("Owned — open edit mode and take it out of the box!")}
              </div>
            ) : (
              <button
                disabled={!canAfford}
                onClick={() => {
                  sound.playRewardFanfare();
                  onBuy(item.id);
                }}
                className={`w-full py-3 rounded-2xl font-black text-sm transition flex items-center justify-center gap-2 ${
                  canAfford
                    ? "bg-gradient-to-r from-emerald-600 to-lime-500 hover:from-emerald-700 hover:to-lime-600 text-white shadow-md"
                    : "bg-stone-100 text-stone-400 cursor-not-allowed"
                }`}
              >
                {canAfford ? (
                  <>
                    <Coins className="w-4 h-4 fill-current" />{" "}
                    {t("Buy the {name} for {price} Coins", { name: t(item.name), price: item.price })}
                  </>
                ) : (
                  <>
                    <Lock className="w-4 h-4" /> {t("Need {n} more coins", { n: item.price - coins })}
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        <div className="bg-stone-50 border-t border-stone-100 px-6 py-3 flex justify-end">
          <button
            onClick={() => {
              sound.playButtonTap();
              onClose();
            }}
            className="px-5 py-2 bg-stone-700 hover:bg-stone-800 text-white font-bold rounded-xl text-sm transition"
          >
            {t("Leave the counter")}
          </button>
        </div>
      </div>
    </div>
  );
};
