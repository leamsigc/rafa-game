import React, { useCallback, useEffect, useRef, useState } from "react";
import { X, ChevronLeft, ChevronRight, Repeat2, Heart, Swords, Target } from "lucide-react";
import { useT } from "../i18n/I18nContext";
import { cardNumber, HAPPY_CARD_MOTTO, type HappyCard } from "./cardCatalog";
import { CARD_TIER, cardBattleStats, tierForCard } from "./cardBattle";
import { CardBack, HappyCardView } from "./HappyCardView";

interface CollectionCardInspectorProps {
  card: HappyCard;
  owned: boolean;
  count: number;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
  /** Shown when the player owns a duplicate and wants to trade it. */
  onTradeDuplicate?: () => void;
}

/**
 * Press-and-drag 3D inspection: the card tumbles freely in perspective, with
 * inertia after release. The back face is a real card back, so spinning past
 * 180° reveals it. Prev/next walks the binder.
 */
export const CollectionCardInspector: React.FC<CollectionCardInspectorProps> = ({
  card,
  owned,
  count,
  onClose,
  onPrev,
  onNext,
  onTradeDuplicate,
}) => {
  const t = useT();
  const [rot, setRot] = useState({ x: -8, y: 18 });
  const dragRef = useRef<{ id: number; x: number; y: number } | null>(null);
  const velRef = useRef({ x: 0, y: 0 });
  const rafRef = useRef(0);

  const stats = cardBattleStats(card);
  const tier = tierForCard(card);
  const style = CARD_TIER[tier];

  // Keyboard: Esc closes, arrows walk the binder.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft") onPrev();
      if (e.key === "ArrowRight") onNext();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, onPrev, onNext]);

  // Reset the tumble when the inspected card changes.
  useEffect(() => {
    setRot({ x: -8, y: 18 });
    velRef.current = { x: 0, y: 0 };
  }, [card.id]);

  useEffect(() => () => window.cancelAnimationFrame(rafRef.current), []);

  const stopInertia = useCallback(() => {
    window.cancelAnimationFrame(rafRef.current);
    const step = () => {
      const v = velRef.current;
      if (Math.abs(v.x) < 0.05 && Math.abs(v.y) < 0.05) {
        velRef.current = { x: 0, y: 0 };
        return;
      }
      setRot((prev) => ({ x: prev.x + v.x, y: prev.y + v.y }));
      velRef.current = { x: v.x * 0.94, y: v.y * 0.94 };
      rafRef.current = window.requestAnimationFrame(step);
    };
    rafRef.current = window.requestAnimationFrame(step);
  }, []);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    try {
      (e.target as HTMLElement).setPointerCapture(e.pointerId);
    } catch {
      // Synthetic or unsupported environments still drag via move events.
    }
    window.cancelAnimationFrame(rafRef.current);
    dragRef.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.id !== e.pointerId) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    drag.x = e.clientX;
    drag.y = e.clientY;
    velRef.current = { x: dy * 0.35, y: dx * 0.45 };
    setRot((prev) => ({ x: prev.x + dy * 0.35, y: prev.y + dx * 0.45 }));
  };

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.id !== e.pointerId) return;
    dragRef.current = null;
    stopInertia();
  };

  return (
    <div
      className="fixed inset-0 z-[75] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <button
        onClick={onClose}
        className="absolute top-4 right-4 rounded-full bg-white/10 p-2 text-white/70 hover:bg-white/20 hover:text-white transition cursor-pointer"
        aria-label={t("Close card")}
      >
        <X className="h-5 w-5" />
      </button>

      {/* Prev / next */}
      <button
        onClick={(e) => {
          e.stopPropagation();
          onPrev();
        }}
        className="absolute left-2 sm:left-6 top-1/2 -translate-y-1/2 rounded-full bg-white/10 p-2.5 text-white/80 hover:bg-white/25 hover:text-white transition cursor-pointer"
        aria-label={t("Previous card")}
      >
        <ChevronLeft className="h-6 w-6" />
      </button>
      <button
        onClick={(e) => {
          e.stopPropagation();
          onNext();
        }}
        className="absolute right-2 sm:right-6 top-1/2 -translate-y-1/2 rounded-full bg-white/10 p-2.5 text-white/80 hover:bg-white/25 hover:text-white transition cursor-pointer"
        aria-label={t("Next card")}
      >
        <ChevronRight className="h-6 w-6" />
      </button>

      <div
        className="flex w-full max-w-sm flex-col items-center gap-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 3D stage */}
        <div
          className="relative aspect-[3/4] w-[250px] sm:w-[290px] cursor-grab touch-none select-none active:cursor-grabbing"
          style={{ perspective: "1200px" }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          <div
            className="absolute inset-0"
            style={{
              transformStyle: "preserve-3d",
              transform: `rotateX(${rot.x}deg) rotateY(${rot.y}deg)`,
            }}
          >
            {/* Front */}
            <div
              className="absolute inset-0"
              style={{ backfaceVisibility: "hidden" }}
            >
              <HappyCardView
                card={card}
                owned={owned}
                count={count}
                showStats={owned}
                className="h-full w-full"
              />
            </div>
            {/* Back */}
            <div
              className="absolute inset-0 overflow-hidden rounded-2xl border-2 border-white/25 shadow-2xl"
              style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}
            >
              <CardBack className="h-full w-full" />
            </div>
          </div>
        </div>

        <p className="text-[9px] font-black uppercase tracking-widest text-white/40">
          {t("Drag to rotate — spin it past 180° to see the back")}
        </p>

        {/* Info panel */}
        <div className="w-full rounded-2xl bg-[#FFF7ED] p-3 text-slate-900 shadow-2xl">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[9px] font-black text-slate-400">
                {cardNumber(card.id)} · {t("Happy Card")}
              </p>
              <h3 className="truncate text-sm font-black text-slate-800">
                {owned ? card.name : t("Not collected yet")}
              </h3>
            </div>
            <span
              className={`shrink-0 rounded-full border px-2 py-0.5 text-[9px] font-black ${
                owned ? style.chip : "border-slate-300 bg-slate-100 text-slate-500"
              }`}
            >
              {t(style.labelKey)}
            </span>
          </div>

          {owned ? (
            <>
              <div className="mt-2 grid grid-cols-3 gap-1.5 text-center">
                <div className="rounded-xl bg-rose-50 px-1 py-1.5">
                  <p className="flex items-center justify-center gap-1 text-[9px] font-black text-rose-500">
                    <Heart className="h-3 w-3" /> {t("HP")}
                  </p>
                  <p className="text-xs font-black text-slate-800">{stats.hp}</p>
                </div>
                <div className="rounded-xl bg-sky-50 px-1 py-1.5">
                  <p className="flex items-center justify-center gap-1 text-[9px] font-black text-sky-600">
                    <Swords className="h-3 w-3" /> {t(stats.attacks[0].nameKey)}
                  </p>
                  <p className="text-xs font-black text-slate-800">
                    {stats.attacks[0].min}–{stats.attacks[0].max}
                  </p>
                </div>
                <div className="rounded-xl bg-amber-50 px-1 py-1.5">
                  <p className="flex items-center justify-center gap-1 text-[9px] font-black text-amber-600">
                    <Target className="h-3 w-3" /> {t(stats.attacks[1].nameKey)}
                  </p>
                  <p className="text-xs font-black text-slate-800">
                    {stats.attacks[1].min}–{stats.attacks[1].max} ·{" "}
                    {Math.round(stats.attacks[1].accuracy * 100)}%
                  </p>
                </div>
              </div>
              <p className="mt-2 text-center text-[10px] font-bold text-slate-500">
                {card.sparkly ? t("✨ Sparkly holo card") : t("Classic card")}
                {" · "}
                {t("Owned ×{n}", { n: count })}
              </p>
            </>
          ) : (
            <p className="mt-2 text-center text-[10px] font-bold text-slate-400">
              {t("Keep opening packs to find it — or trade a duplicate with a friend.")}
            </p>
          )}

          <p className="mt-2 rounded-xl bg-violet-50 px-3 py-1.5 text-center text-[10px] font-black italic text-violet-700">
            “{t(HAPPY_CARD_MOTTO)}”
          </p>

          {owned && count >= 2 && onTradeDuplicate && (
            <button
              onClick={onTradeDuplicate}
              className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-500 px-4 py-2 text-xs font-black text-white shadow-lg cursor-pointer active:scale-95 transition"
            >
              <Repeat2 className="h-4 w-4" /> {t("Trade this duplicate")}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
