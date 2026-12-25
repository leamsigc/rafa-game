import React, { useState } from "react";
import { X, Shirt, Check, Sparkles, Eye, Hand } from "lucide-react";
import { HEAD_ACCESSORIES } from "../tabletop/tabletopData";
import { CLOTHING_CATALOG } from "../clothing/clothingData";
import { sound } from "../../utils/audio";
import { useT } from "../i18n/I18nContext";

interface WardrobeModalProps {
  dogName: string;
  equippedAccessory?: string;
  ownedAccessories: string[];
  /** Advent-door rewards live in their own list — merged in so every
   *  outfit the player owns shows on the wall. */
  ownedOutfitIds?: string[];
  /** Body outfits are a separate layer and can be worn with a hat. */
  equippedOutfit?: string;
  onPreviewOutfit?: (outfitId: string | undefined) => void;
  onConfirmOutfit?: (outfitId: string | undefined) => void;
  /** Live 3D preview — the real Happy dog (in the scene) dons the hat. */
  onPreview: (accessoryId: string | undefined) => void;
  /** Commit: save + wear it. */
  onConfirm: (accessoryId: string | undefined) => void;
  /** Step out of the closet without committing (reverts the preview). */
  onClose: () => void;
}

/**
 * Opened by pressing the bedroom closet: you fly into the sealed blue
 * dress-up room where the REAL 3D Happy stands center stage. Outfits live
 * on the left wall, hats on the right — tap one and he tries it on live.
 * Dragging anywhere turns Happy; nothing moves him around the room.
 */
export const WardrobeModal: React.FC<WardrobeModalProps> = ({
  dogName,
  equippedAccessory,
  ownedAccessories,
  ownedOutfitIds = [],
  equippedOutfit,
  onPreviewOutfit,
  onConfirmOutfit,
  onPreview,
  onConfirm,
  onClose,
}) => {
  const t = useT();
  // A hat counts as owned from any list, or simply because it is worn now.
  const ownedHatIds = new Set<string>([
    ...ownedAccessories,
    ...(equippedAccessory ? [equippedAccessory] : []),
  ]);
  const ownedHats = HEAD_ACCESSORIES.filter((h) => ownedHatIds.has(h.id));
  const startsWithHat = equippedAccessory && HEAD_ACCESSORIES.some((h) => h.id === equippedAccessory);
  const [selected, setSelected] = useState<string | undefined>(
    startsWithHat ? equippedAccessory : "none"
  );
  const ownedOutfitSet = new Set<string>([...ownedOutfitIds, ...ownedAccessories]);
  const ownedOutfits = CLOTHING_CATALOG.filter(
    (c) => c.category === "body" && (ownedOutfitSet.has(c.id) || equippedOutfit === c.id)
  );
  const [selectedOutfit, setSelectedOutfit] = useState<string | undefined>(
    equippedOutfit && ownedOutfits.some((o) => o.id === equippedOutfit) ? equippedOutfit : "none"
  );

  const chooseOutfit = (id: string) => {
    setSelectedOutfit(id);
    onPreviewOutfit?.(id === "none" ? undefined : id);
  };

  const choose = (id: string) => {
    setSelected(id);
    onPreview(id === "none" ? undefined : id); // live preview on the 3D dog
  };

  const cardCls = (active: boolean) =>
    `flex items-center gap-2.5 px-2.5 py-2 rounded-2xl border-2 transition-all cursor-pointer text-left w-full ${
      active
        ? "bg-white border-[#fbbf24] shadow-lg scale-[1.03] text-[#1e3a8a]"
        : "bg-white/15 border-white/25 hover:bg-white/30 text-white"
    }`;

  return (
    <div className="fixed inset-0 z-50 pointer-events-none animate-in fade-in duration-200">
      {/* Title (top center) */}
      <div className="absolute top-4 inset-x-0 flex flex-col items-center pointer-events-none px-20">
        <h2 className="text-white font-black text-lg flex items-center gap-2 drop-shadow-lg text-center">
          <Sparkles className="w-5 h-5 shrink-0" />
          {t("{name}'s Dress-up Room", { name: dogName })}
        </h2>
        <p className="text-white/80 text-[11px] font-bold mt-0.5 flex items-center gap-1.5 text-center">
          <Eye className="w-3.5 h-3.5 shrink-0" /> {t("Tap a hat — he tries it on live!")}
        </p>
      </div>

      <button
        onClick={onClose}
        className="absolute top-4 right-3 z-10 p-2 rounded-xl bg-black/40 hover:bg-black/60 text-white transition-colors cursor-pointer pointer-events-auto"
        aria-label={t("Step out of the closet")}
      >
        <X className="w-5 h-5" />
      </button>

      {/* ===== Outfits wall (left) ===== */}
      <div className="absolute left-2 sm:left-4 top-24 bottom-24 w-[34vw] max-w-56 min-w-36 pointer-events-auto">
        <div className="h-full flex flex-col rounded-3xl bg-[#1e3a8a]/75 border-2 border-white/20 backdrop-blur-sm p-2.5 shadow-2xl">
          <p className="text-[10px] font-black uppercase tracking-widest text-blue-200 mb-2 flex items-center gap-1.5 shrink-0">
            <Shirt className="w-3.5 h-3.5" /> {t("Outfits")}
          </p>
          <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar flex flex-col gap-2 pr-0.5">
            {ownedOutfits.length === 0 && (
              <p className="text-white/85 text-[11px] font-bold bg-black/25 rounded-xl px-2.5 py-2">
                {t("No outfits yet — the Boutique Row has plenty!")}
              </p>
            )}
            {ownedOutfits.map((o) => (
              <button
                key={o.id}
                onClick={() => chooseOutfit(o.id)}
                className={cardCls(selectedOutfit === o.id)}
              >
                <span className="text-2xl shrink-0">{o.icon}</span>
                <span className="font-black text-xs leading-tight">{t(o.name)}</span>
                {selectedOutfit === o.id && <Check className="w-4 h-4 text-[#f59e0b] ml-auto shrink-0" />}
              </button>
            ))}
            {ownedOutfits.length > 0 && (
              <button
                onClick={() => chooseOutfit("none")}
                className={cardCls(selectedOutfit === "none")}
              >
                <span className="text-2xl shrink-0">🚫</span>
                <span className="font-black text-xs leading-tight">{t("No outfit")}</span>
                {selectedOutfit === "none" && <Check className="w-4 h-4 text-[#f59e0b] ml-auto shrink-0" />}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ===== Hat wall (right) ===== */}
      <div className="absolute right-2 sm:right-4 top-24 bottom-24 w-[34vw] max-w-56 min-w-36 pointer-events-auto">
        <div className="h-full flex flex-col rounded-3xl bg-[#1e3a8a]/75 border-2 border-white/20 backdrop-blur-sm p-2.5 shadow-2xl">
          <p className="text-[10px] font-black uppercase tracking-widest text-blue-200 mb-2 flex items-center gap-1.5 shrink-0">
            <Sparkles className="w-3.5 h-3.5" /> {t("Hats")}
          </p>
          <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar flex flex-col gap-2 pr-0.5">
            {ownedHats.length === 0 && (
              <p className="text-white/85 text-[11px] font-bold bg-black/25 rounded-xl px-2.5 py-2">
                {t("No hats yet. Grab a Witch Hat on Halloween 🎃 or buy some in the Shop.")}
              </p>
            )}
            {ownedHats.map((hat) => (
              <button
                key={hat.id}
                onClick={() => choose(hat.id)}
                className={cardCls(selected === hat.id)}
              >
                <span className="text-2xl shrink-0">{hat.icon}</span>
                <span className="font-black text-xs leading-tight">{t(hat.name)}</span>
                {selected === hat.id && <Check className="w-4 h-4 text-[#f59e0b] ml-auto shrink-0" />}
              </button>
            ))}
            {ownedHats.length > 0 && (
              <button
                onClick={() => choose("none")}
                className={cardCls(selected === "none")}
              >
                <span className="text-2xl shrink-0">🚫</span>
                <span className="font-black text-xs leading-tight">{t("No hat")}</span>
                {selected === "none" && <Check className="w-4 h-4 text-[#f59e0b] ml-auto shrink-0" />}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ===== Bottom bar: drag hint + commit ===== */}
      <div className="absolute bottom-4 inset-x-0 flex flex-col items-center gap-2 px-4">
        <p className="text-white/75 text-[11px] font-bold flex items-center gap-1.5 drop-shadow pointer-events-none">
          <Hand className="w-3.5 h-3.5" /> {t("Drag anywhere to turn {name}", { name: dogName })}
        </p>
        <button
          onClick={() => {
            sound.playRewardFanfare();
            onConfirm(selected === "none" ? undefined : selected);
            onConfirmOutfit?.(selectedOutfit === "none" ? undefined : selectedOutfit);
          }}
          className="pointer-events-auto flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-[#fbbf24] hover:bg-[#f59e0b] active:scale-95 text-[#3b2410] font-black text-sm shadow-xl transition-all cursor-pointer"
        >
          <Shirt className="w-4 h-4" /> {t("Wear this look")}
        </button>
      </div>
    </div>
  );
};