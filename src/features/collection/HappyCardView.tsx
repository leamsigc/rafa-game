import React from "react";
import { Heart, Swords, Lock, Sparkles } from "lucide-react";
import { useT } from "../i18n/I18nContext";
import { cardNumber, HAPPY_CARD_MOTTO, type HappyCard } from "./cardCatalog";
import { CARD_TIER, cardBattleStats, tierForCard } from "./cardBattle";
import { HappyCardArt } from "./HappyCardArt";

interface HappyCardViewProps {
  card: HappyCard;
  /** When false the card renders as an uncollected silhouette. */
  owned?: boolean;
  /** Copies owned (shows a ×N badge when > 1). */
  count?: number;
  isNew?: boolean;
  /** Show the HP / attack stat chips. */
  showStats?: boolean;
  onClick?: () => void;
  className?: string;
}

/**
 * The standard Happy Card face: tier frame, 3D artwork, name banner, series
 * number, tier chip and battle stats. Used by the binder grid, the pack
 * reveal, the 3D inspector and the battle arena.
 */
export const HappyCardView: React.FC<HappyCardViewProps> = ({
  card,
  owned = true,
  count = 0,
  isNew = false,
  showStats = false,
  onClick,
  className = "",
}) => {
  const t = useT();
  const tier = tierForCard(card);
  const style = CARD_TIER[tier];
  const stats = cardBattleStats(card);

  return (
    <div
      onClick={onClick}
      className={`relative select-none rounded-2xl bg-gradient-to-br p-[3px] ${style.frame} ${
        card.sparkly ? "shadow-[0_0_18px_rgba(244,114,182,0.5)]" : style.glow
      } ${onClick ? "cursor-pointer active:scale-95 transition-transform" : ""} ${className}`}
    >
      <div className="relative overflow-hidden rounded-[13px] bg-slate-900">
        {owned ? (
          <>
            <HappyCardArt card={card} className="aspect-[3/4] w-full" eager />
            {card.sparkly && (
              <span className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-transparent via-white/50 to-transparent opacity-60 mix-blend-screen animate-pulse" />
            )}
          </>
        ) : (
          <div className="flex aspect-[3/4] w-full flex-col items-center justify-center gap-1 bg-gradient-to-br from-slate-800 via-slate-700 to-slate-900 text-slate-400">
            <Lock className="w-6 h-6" />
            <span className="text-2xl font-black text-slate-500">?</span>
          </div>
        )}

        {/* Number + sparkly chip */}
        <span className="absolute top-1.5 left-1.5 rounded bg-black/60 px-1.5 py-0.5 text-[9px] font-black text-white">
          {cardNumber(card.id)}
        </span>
        {card.sparkly && (
          <span className="absolute top-1.5 right-1.5 rounded-full bg-black/50 px-1.5 py-0.5 text-[9px] drop-shadow">
            ✨
          </span>
        )}
        {isNew && owned && (
          <span className="absolute top-8 right-1.5 rounded bg-lime-400 px-1.5 py-0.5 text-[8px] font-black text-lime-950">
            {t("NEW")}
          </span>
        )}
        {count >= 2 && (
          <span className="absolute bottom-1.5 right-1.5 rounded-full bg-violet-600 px-1.5 py-0.5 text-[9px] font-black text-white border border-white/60">
            ×{count}
          </span>
        )}

        {/* Name banner */}
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/50 to-transparent px-2 pb-1.5 pt-6">
          <p className="text-[11px] font-black leading-tight text-white line-clamp-1">
            {owned ? card.name : t("Not found yet")}
          </p>
          {showStats && owned ? (
            <div className="mt-1 flex items-center justify-between gap-1">
              <span
                className={`rounded-full border px-1.5 py-px text-[8px] font-black ${style.chip}`}
              >
                {t(style.labelKey)}
              </span>
              <span className="flex items-center gap-1.5 text-[8px] font-black text-white/90">
                <span className="flex items-center gap-0.5">
                  <Heart className="h-2.5 w-2.5 text-rose-400" />
                  {stats.hp}
                </span>
                <span className="flex items-center gap-0.5">
                  <Swords className="h-2.5 w-2.5 text-amber-300" />
                  {stats.attacks[0].min}–{stats.attacks[0].max}
                </span>
              </span>
            </div>
          ) : (
            <p className="mt-0.5 text-[8px] font-bold text-white/70">
              {card.sparkly ? t("✨ Sparkly holo card") : t(style.labelKey)}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

/**
 * The card back: bone crest, series motto. Revealed when a card tumbles past
 * 180° in the 3D inspector.
 */
export const CardBack: React.FC<{ className?: string }> = ({ className = "" }) => {
  const t = useT();
  return (
    <div
      className={`flex h-full w-full flex-col items-center justify-center gap-3 rounded-2xl bg-gradient-to-br from-violet-700 via-fuchsia-600 to-amber-500 ${className}`}
    >
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-white/15 text-4xl ring-4 ring-white/25">
        🦴
      </div>
      <p className="text-lg font-black tracking-widest text-white/90">HAPPY</p>
      <p className="px-4 text-center text-[10px] font-black italic text-white/80">
        “{t(HAPPY_CARD_MOTTO)}”
      </p>
      <Sparkles className="h-4 w-4 text-white/70" />
    </div>
  );
};
