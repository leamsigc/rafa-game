import React, { useCallback, useRef, useState } from "react";
import { X, RotateCcw } from "lucide-react";
import { useT } from "../i18n/I18nContext";
import { sound } from "../../utils/audio";
import { HAPPY_CARD_MOTTO, type HappyCard } from "./cardCatalog";
import { CardBack, HappyCardView } from "./HappyCardView";

export type PackKind = "hourly" | "daily" | "booster";

interface CollectionPackOpeningProps {
  kind: PackKind;
  /** Pre-rolled cards (3 for hourly/daily, 5 for booster). */
  cards: HappyCard[];
  newIds: number[];
  onDone: () => void;
}

const RIP_DISTANCE = 420; // px of dragging needed to fully rip a pack

const PACK_FOIL: Record<
  PackKind,
  { emoji: string; labelKey: string; grad: string; glow: string }
> = {
  hourly: {
    emoji: "🎁",
    labelKey: "Happy Pack",
    grad: "from-violet-600 via-fuchsia-500 to-amber-400",
    glow: "shadow-fuchsia-500/30",
  },
  daily: {
    emoji: "🌟",
    labelKey: "Daily Free Pack",
    grad: "from-emerald-500 via-teal-400 to-sky-500",
    glow: "shadow-emerald-400/30",
  },
  booster: {
    emoji: "🦴",
    labelKey: "Booster Pack",
    grad: "from-amber-400 via-orange-500 to-rose-500",
    glow: "shadow-amber-400/30",
  },
};

/**
 * Rip-open interaction for the merged Happy Collection packs: press and hold,
 * then drag (or swipe on touch) to tear the foil pack. At 100% the lid blasts
 * off and the cards fan out face-down, ready to flip.
 */
export const CollectionPackOpening: React.FC<CollectionPackOpeningProps> = ({
  kind,
  cards,
  newIds,
  onDone,
}) => {
  const t = useT();
  const foil = PACK_FOIL[kind];
  const [phase, setPhase] = useState<"rip" | "reveal">("rip");
  const [progress, setProgress] = useState(0);
  const [flipped, setFlipped] = useState<boolean[]>(() => cards.map(() => false));
  const [dragging, setDragging] = useState(false);
  const dragRef = useRef<{ id: number; startY: number } | null>(null);

  const allFlipped = flipped.every(Boolean);
  const newCount = newIds.length;

  const flipCard = useCallback(
    (index: number) => {
      setFlipped((prev) => {
        if (prev[index]) return prev;
        const next = [...prev];
        next[index] = true;
        if (next.every(Boolean)) sound.playRewardFanfare();
        else sound.playSelectDing();
        return next;
      });
    },
    []
  );

  const revealAll = useCallback(() => {
    setFlipped(cards.map(() => true));
    sound.playRewardFanfare();
  }, [cards]);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (phase !== "rip") return;
    try {
      (e.target as HTMLElement).setPointerCapture(e.pointerId);
    } catch {
      // Some environments (or synthetic events) refuse capture — dragging still works.
    }
    dragRef.current = { id: e.pointerId, startY: e.clientY };
    setDragging(true);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.id !== e.pointerId || phase !== "rip") return;
    const next = Math.min(1, Math.max(0, (e.clientY - drag.startY) / RIP_DISTANCE));
    setProgress(next);
  };

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.id !== e.pointerId) return;
    dragRef.current = null;
    setDragging(false);
    if (progress >= 1) {
      sound.playCrunch();
      window.setTimeout(() => setPhase("reveal"), 380);
    } else {
      setProgress(0);
    }
  };

  const lidOffset = progress * 170;
  const lidRotate = progress * 16;

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-[#160f2e]/95 p-4 backdrop-blur-sm">
      <button
        onClick={onDone}
        className="absolute top-4 right-4 rounded-full bg-white/10 p-2 text-white/70 hover:bg-white/20 hover:text-white transition cursor-pointer"
        aria-label={t("Close")}
      >
        <X className="h-5 w-5" />
      </button>

      {phase === "rip" ? (
        <div className="flex w-full max-w-sm flex-col items-center gap-5">
          <div className="text-center">
            <p className="text-lg font-black text-white">{t(foil.labelKey)}</p>
            <p className="text-[11px] font-bold text-white/60">
              {t("Drag down to rip it open!")}
            </p>
          </div>

          <div
            className="relative h-[340px] w-[240px] touch-none select-none cursor-grab active:cursor-grabbing"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            style={{ transform: `scale(${1 + progress * 0.04})` }}
          >
            {/* Foil body */}
            <div
              className={`absolute inset-0 overflow-hidden rounded-3xl bg-gradient-to-br ${foil.grad} shadow-2xl ${foil.glow}`}
            >
              <div className="absolute inset-0 opacity-30 [background:repeating-linear-gradient(45deg,transparent,transparent_12px,rgba(255,255,255,0.25)_12px,rgba(255,255,255,0.25)_14px)]" />
              <div className="relative flex h-full flex-col items-center justify-center gap-3 p-5 text-center">
                <span className="text-6xl drop-shadow-lg">{foil.emoji}</span>
                <p className="bg-gradient-to-r from-amber-200 via-white to-amber-200 bg-clip-text text-xl font-black tracking-widest text-transparent">
                  HAPPY
                </p>
                <p className="text-[11px] font-black text-white/85">{t(foil.labelKey)}</p>
                <p className="mt-2 text-[9px] font-bold italic text-white/60">
                  “{t(HAPPY_CARD_MOTTO)}”
                </p>
                {progress > 0.02 && progress < 1 && (
                  <div
                    className="absolute left-1/2 top-12 h-24 w-1.5 -translate-x-1/2 rounded-full bg-black/45"
                    style={{ height: `${24 + progress * 120}px` }}
                  />
                )}
              </div>
            </div>

            {/* Tear-off lid */}
            <div
              className={`absolute inset-x-0 top-0 h-16 rounded-t-3xl bg-gradient-to-br ${foil.grad} shadow-lg`}
              style={{
                transform: `translateY(${-lidOffset}px) rotate(${-lidRotate}deg)`,
                transformOrigin: "top center",
                transition: dragging ? "none" : "transform 0.35s ease-out",
                clipPath:
                  "polygon(0 0, 100% 0, 100% 70%, 92% 88%, 84% 68%, 76% 90%, 68% 70%, 60% 92%, 52% 72%, 44% 90%, 36% 70%, 28% 92%, 20% 72%, 12% 90%, 4% 70%, 0 86%)",
              }}
            >
              <div className="absolute inset-0 opacity-30 [background:repeating-linear-gradient(45deg,transparent,transparent_12px,rgba(255,255,255,0.25)_12px,rgba(255,255,255,0.25)_14px)]" />
              <span className="absolute left-1/2 top-4 -translate-x-1/2 text-2xl">✂️</span>
            </div>
          </div>

          {/* Progress */}
          <div className="w-64">
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full rounded-full bg-gradient-to-r from-lime-300 to-amber-300 transition-[width] duration-100"
                style={{ width: `${Math.round(progress * 100)}%` }}
              />
            </div>
            <p className="mt-2 text-center text-[10px] font-black text-white/60">
              {progress < 0.15
                ? t("Press and drag down to rip the pack!")
                : progress < 0.99
                ? t("Keep pulling… {p}%", { p: Math.round(progress * 100) })
                : t("Ripped! 🎉")}
            </p>
          </div>
        </div>
      ) : (
        <div className="flex w-full max-w-2xl flex-col items-center gap-4">
          <div className="text-center">
            <div className="mb-1 text-3xl">{foil.emoji}✨</div>
            <h3 className="text-base font-black text-white">
              {t("{label} opened!", { label: t(foil.labelKey) })}
            </h3>
            <p className="text-[10px] font-bold text-white/60">
              {t("Every card shares the same motto:")} “{t(HAPPY_CARD_MOTTO)}”
            </p>
          </div>

          {/* Card fan — tap each card to flip it */}
          <div className="flex items-end justify-center px-2 pt-4">
            {cards.map((card, index) => {
              const mid = (cards.length - 1) / 2;
              const offset = index - mid;
              const isFlipped = flipped[index];
              return (
                <button
                  key={`${card.id}-${index}`}
                  onClick={() => flipCard(index)}
                  className="group relative -ml-5 h-[190px] w-[142px] shrink-0 first:ml-0 sm:h-[230px] sm:w-[172px] cursor-pointer focus:outline-none"
                  style={{
                    transform: `rotate(${offset * 6}deg) translateY(${Math.abs(offset) * 9}px)`,
                    zIndex: isFlipped ? 10 : index,
                    perspective: "900px",
                  }}
                  aria-label={isFlipped ? card.name : t("Flip card")}
                >
                  <div
                    className="relative h-full w-full transition-transform duration-500"
                    style={{
                      transformStyle: "preserve-3d",
                      transform: `rotateY(${isFlipped ? 180 : 0}deg)`,
                    }}
                  >
                    {/* Face-down back */}
                    <div
                      className="absolute inset-0 overflow-hidden rounded-2xl border-2 border-white/25 shadow-xl"
                      style={{ backfaceVisibility: "hidden" }}
                    >
                      <CardBack />
                      {!isFlipped && (
                        <span className="absolute inset-x-0 bottom-3 text-center text-[9px] font-black text-white/85 group-hover:text-white">
                          {t("Tap to flip")}
                        </span>
                      )}
                    </div>
                    {/* Face-up card */}
                    <div
                      className="absolute inset-0"
                      style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}
                    >
                      <HappyCardView
                        card={card}
                        owned
                        count={0}
                        isNew={newIds.includes(card.id)}
                        className="h-full w-full"
                      />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex w-full max-w-xs flex-col gap-2">
            {!allFlipped && (
              <button
                onClick={revealAll}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-white/15 px-4 py-2.5 text-xs font-black text-white border border-white/25 cursor-pointer active:scale-95 transition"
              >
                <RotateCcw className="h-3.5 w-3.5" /> {t("Reveal all")}
              </button>
            )}
            <button
              onClick={onDone}
              className="rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-500 px-4 py-2.5 text-xs font-black text-white shadow-lg cursor-pointer active:scale-95 transition"
            >
              {allFlipped ? t("Done") : t("Skip")}
            </button>
          </div>

          {allFlipped && newCount > 0 && (
            <p className="text-[11px] font-black text-lime-300">
              {t("+{n} new card(s) added to your collection!", { n: newCount })}
            </p>
          )}
        </div>
      )}
    </div>
  );
};
