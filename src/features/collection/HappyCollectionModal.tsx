import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Clock,
  Gift,
  Layers,
  Lock,
  PackageOpen,
  Repeat2,
  Sparkles,
  Swords,
  Trophy,
  X,
} from "lucide-react";
import { useT } from "../i18n/I18nContext";
import { sound } from "../../utils/audio";
import { HappyCardArt } from "./HappyCardArt";
import {
  HAPPY_CARDS,
  HAPPY_CARD_MOTTO,
  cardNumber,
  type HappyCard,
} from "./cardCatalog";
import {
  BOOSTER_PRICE,
  COMPLETION_REWARD,
  DAILY_PACK_SIZE,
  MAX_PACKS,
  canClaimDaily,
  claimDailyPack,
  getCollectionState,
  getCount,
  getDuplicateIds,
  getOwnedCards,
  getOwnedIds,
  grantBoosterPack,
  isCollectionComplete,
  markCompletionClaimed,
  nextPackAt,
  openPack,
  refreshCollectionPacks,
  subscribeCollection,
  type CollectionState,
} from "./collectionStore";
import { TradePanel } from "./TradePanel";
import { CollectionBattle } from "./CollectionBattle";
import { CollectionCardInspector } from "./CollectionCardInspector";
import { CollectionPackOpening, type PackKind } from "./CollectionPackOpening";

interface HappyCollectionModalProps {
  dogName: string;
  coins: number;
  onEarnCoins: (n: number) => void;
  onSpendCoins: (n: number) => void;
  onClose: () => void;
}

type Tab = "collection" | "packs" | "battle" | "trade";
type Filter = "all" | "owned" | "missing" | "duplicates" | "sparkly";

function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

interface RipSession {
  kind: PackKind;
  cards: HappyCard[];
  newIds: number[];
}

export const HappyCollectionModal: React.FC<HappyCollectionModalProps> = ({
  dogName,
  coins,
  onEarnCoins,
  onSpendCoins,
  onClose,
}) => {
  const t = useT();
  const [state, setState] = useState<CollectionState>(() => getCollectionState());
  const [tab, setTab] = useState<Tab>("collection");
  const [filter, setFilter] = useState<Filter>("all");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [rip, setRip] = useState<RipSession | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [presetOfferId, setPresetOfferId] = useState<number | null>(null);

  const refresh = useCallback(() => {
    setState(getCollectionState());
  }, []);

  useEffect(() => {
    const unsubscribe = subscribeCollection(refresh);
    return unsubscribe;
  }, [refresh]);

  // Live countdown + check for newly arrived hourly packs.
  useEffect(() => {
    let tick = 0;
    const id = window.setInterval(() => {
      setNow(Date.now());
      tick += 1;
      if (tick % 20 === 0) refreshCollectionPacks();
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const ownedIds = useMemo(() => new Set(getOwnedIds(state)), [state]);
  const duplicateIds = useMemo(() => new Set(getDuplicateIds(state)), [state]);
  const ownedCount = ownedIds.size;
  const sparklyOwned = useMemo(
    () => HAPPY_CARDS.filter((card) => card.sparkly && ownedIds.has(card.id)).length,
    [ownedIds]
  );
  const totalCopies = useMemo(
    () => Object.values(state.counts).reduce((sum, n) => sum + n, 0),
    [state.counts]
  );
  const duplicateCount = duplicateIds.size;
  const ownedCardsList = useMemo(() => getOwnedCards(state), [state]);

  const selectedCard = selectedId ? HAPPY_CARDS.find((card) => card.id === selectedId) ?? null : null;

  const visibleCards = useMemo(() => {
    switch (filter) {
      case "owned":
        return HAPPY_CARDS.filter((card) => ownedIds.has(card.id));
      case "missing":
        return HAPPY_CARDS.filter((card) => !ownedIds.has(card.id));
      case "duplicates":
        return HAPPY_CARDS.filter((card) => duplicateIds.has(card.id));
      case "sparkly":
        return HAPPY_CARDS.filter((card) => card.sparkly);
      default:
        return HAPPY_CARDS;
    }
  }, [filter, ownedIds, duplicateIds]);

  const remaining = Math.max(0, nextPackAt(state) - now);
  const packsFull = state.packs >= MAX_PACKS;
  const dailyReady = canClaimDaily(state);
  const prizeEligible = isCollectionComplete(state) && !state.completionClaimed;

  /** Roll a pack and open the fullscreen rip overlay. */
  const handleRipPack = (kind: PackKind) => {
    if (kind === "hourly") {
      const result = openPack();
      if (!result) {
        sound.playBark("low");
        return;
      }
      sound.playWhistle();
      setRip({ kind, cards: result.cards, newIds: result.newIds });
    } else if (kind === "daily") {
      if (!canClaimDaily(state)) {
        sound.playBark("low");
        return;
      }
      const result = claimDailyPack();
      if (!result) {
        sound.playBark("low");
        return;
      }
      sound.playWhistle();
      setRip({ kind, cards: result.cards, newIds: result.newIds });
    } else {
      if (coins < BOOSTER_PRICE) {
        sound.playBark("low");
        return;
      }
      onSpendCoins(BOOSTER_PRICE);
      const result = grantBoosterPack();
      sound.playPotReveal();
      setRip({ kind, cards: result.cards, newIds: result.newIds });
    }
    setState(getCollectionState());
  };

  const handleClaimPrize = () => {
    if (!markCompletionClaimed()) {
      sound.playBark("low");
      return;
    }
    onEarnCoins(COMPLETION_REWARD);
    sound.playRewardFanfare();
    setState(getCollectionState());
  };

  const stepInspector = (dir: 1 | -1) => {
    if (selectedId == null) return;
    const idx = visibleCards.findIndex((c) => c.id === selectedId);
    if (idx < 0) return;
    const next = visibleCards[(idx + dir + visibleCards.length) % visibleCards.length];
    if (next) {
      setSelectedId(next.id);
      sound.playButtonTap();
    }
  };

  const filters: { id: Filter; label: string; count: number }[] = [
    { id: "all", label: t("All"), count: 100 },
    { id: "owned", label: t("Owned"), count: ownedCount },
    { id: "missing", label: t("Missing"), count: 100 - ownedCount },
    { id: "duplicates", label: t("Duplicates"), count: duplicateCount },
    { id: "sparkly", label: t("✨ Sparkly"), count: sparklyOwned },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-sm p-0 sm:p-4">
      <div className="relative flex flex-col w-full max-w-3xl max-h-[94vh] sm:max-h-[92vh] overflow-hidden rounded-t-3xl sm:rounded-3xl border border-violet-900/20 bg-[#FFF7ED] shadow-2xl text-slate-900">
        {/* Header */}
        <div className="shrink-0 bg-gradient-to-r from-violet-600 via-fuchsia-500 to-amber-400 px-5 py-4 text-white">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="p-2 rounded-2xl bg-white/20">
                <Layers className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-black leading-tight truncate">
                  {t("Happy Collection")}
                </h2>
                <p className="text-[11px] font-bold text-white/90">
                  {t("{owned}/100 cards · {sparkly}/10 sparkly", {
                    owned: ownedCount,
                    sparkly: sparklyOwned,
                  })}
                  {totalCopies > ownedCount ? t(" · {n} duplicates", { n: totalCopies - ownedCount }) : ""}
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <span className="flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-1 text-[11px] font-black">
                🪙 {coins}
              </span>
              <button
                onClick={onClose}
                className="p-2 rounded-full bg-white/15 hover:bg-white/30 transition cursor-pointer"
                aria-label={t("Close Happy Collection")}
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Progress */}
          <div className="mt-3 h-2 w-full rounded-full bg-white/25 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-lime-300 via-amber-300 to-fuchsia-300 transition-all duration-500"
              style={{ width: `${ownedCount}%` }}
            />
          </div>
        </div>

        {/* Tabs */}
        <div className="shrink-0 flex gap-1.5 border-b border-violet-900/10 bg-white/70 px-4 py-2">
          <button
            onClick={() => setTab("collection")}
            className={`flex-1 rounded-xl px-2 py-2 text-[11px] font-black transition cursor-pointer whitespace-nowrap ${
              tab === "collection"
                ? "bg-violet-600 text-white shadow"
                : "text-violet-800 hover:bg-violet-100"
            }`}
          >
            🃏 {t("Collection")}
          </button>
          <button
            onClick={() => setTab("packs")}
            className={`relative flex-1 rounded-xl px-2 py-2 text-[11px] font-black transition cursor-pointer whitespace-nowrap ${
              tab === "packs"
                ? "bg-violet-600 text-white shadow"
                : "text-violet-800 hover:bg-violet-100"
            }`}
          >
            🎁 {t("Packs")}
            {(state.packs > 0 || dailyReady) && tab !== "packs" && (
              <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-white" />
            )}
          </button>
          <button
            onClick={() => setTab("battle")}
            className={`flex-1 rounded-xl px-2 py-2 text-[11px] font-black transition cursor-pointer whitespace-nowrap ${
              tab === "battle"
                ? "bg-violet-600 text-white shadow"
                : "text-violet-800 hover:bg-violet-100"
            }`}
          >
            ⚔️ {t("Battle")}
          </button>
          <button
            onClick={() => setTab("trade")}
            className={`relative flex-1 rounded-xl px-2 py-2 text-[11px] font-black transition cursor-pointer whitespace-nowrap ${
              tab === "trade"
                ? "bg-violet-600 text-white shadow"
                : "text-violet-800 hover:bg-violet-100"
            }`}
          >
            <span className="inline-flex items-center gap-1">
              <Repeat2 className="w-3.5 h-3.5" /> {t("Trade")}
            </span>
            {state.pendingOffer && (
              <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-amber-400 ring-2 ring-white" />
            )}
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-4 py-3">
          {tab === "collection" && (
            <>
              {/* Pack status strip */}
              <div className="mb-3 grid grid-cols-3 gap-2">
                <button
                  onClick={() => setTab("packs")}
                  className="rounded-2xl border border-amber-300/70 bg-gradient-to-br from-amber-50 to-rose-50 p-2.5 text-left cursor-pointer hover:brightness-105 transition"
                >
                  <p className="flex items-center gap-1 text-[9px] font-black text-amber-950">
                    <PackageOpen className="h-3 w-3" /> {t("Hourly packs")}
                  </p>
                  <p className="mt-0.5 text-sm font-black text-amber-900">
                    {state.packs}/{MAX_PACKS}
                  </p>
                  <p className="text-[8px] font-bold text-amber-900/60">
                    {packsFull
                      ? t("Bank full — rip one open!")
                      : remaining > 0
                      ? t("Next in {time}", { time: formatCountdown(remaining) })
                      : t("Ready to rip!")}
                  </p>
                </button>
                <button
                  onClick={() => setTab("packs")}
                  className={`rounded-2xl border p-2.5 text-left cursor-pointer hover:brightness-105 transition ${
                    dailyReady
                      ? "border-emerald-300/70 bg-gradient-to-br from-emerald-50 to-teal-50"
                      : "border-slate-200 bg-slate-50"
                  }`}
                >
                  <p
                    className={`flex items-center gap-1 text-[9px] font-black ${
                      dailyReady ? "text-emerald-950" : "text-slate-500"
                    }`}
                  >
                    🌟 {t("Daily free")}
                  </p>
                  <p
                    className={`mt-0.5 text-sm font-black ${
                      dailyReady ? "text-emerald-700" : "text-slate-400"
                    }`}
                  >
                    {dailyReady ? t("Ready!") : t("Claimed ✓")}
                  </p>
                  <p
                    className={`text-[8px] font-bold ${
                      dailyReady ? "text-emerald-900/60" : "text-slate-400/70"
                    }`}
                  >
                    {t("{n} cards, once a day", { n: DAILY_PACK_SIZE })}
                  </p>
                </button>
                <div className="rounded-2xl border border-violet-300/70 bg-gradient-to-br from-violet-50 to-fuchsia-50 p-2.5">
                  <p className="flex items-center gap-1 text-[9px] font-black text-violet-950">
                    <Trophy className="h-3 w-3" /> {t("Grand prize")}
                  </p>
                  <p className="mt-0.5 text-sm font-black text-violet-700">
                    🪙 {COMPLETION_REWARD.toLocaleString()}
                  </p>
                  <p className="text-[8px] font-bold text-violet-900/60">
                    {t("{owned}/100 collected", { owned: ownedCount })}
                  </p>
                </div>
              </div>

              {/* Completion prize banner */}
              {prizeEligible && (
                <div className="mb-3 flex items-center gap-3 rounded-2xl border-2 border-amber-400 bg-gradient-to-r from-amber-100 via-yellow-50 to-amber-100 p-3">
                  <Trophy className="h-8 w-8 shrink-0 text-amber-500" />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-black text-amber-950">
                      {t("Series complete — claim your grand prize!")}
                    </p>
                    <p className="text-[10px] font-bold text-amber-900/70">
                      {t("All 100 cards collected — one-time reward: 10,000 coins!")}
                    </p>
                  </div>
                  <button
                    onClick={handleClaimPrize}
                    className="shrink-0 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 px-3 py-2 text-[11px] font-black text-amber-950 shadow-lg cursor-pointer active:scale-95 transition"
                  >
                    {t("Claim {coins}", { coins: COMPLETION_REWARD.toLocaleString() })}
                  </button>
                </div>
              )}

              <p className="mb-3 text-[10px] font-bold text-slate-500">
                {t("Tap any card to inspect it in 3D — spin it to see the back.")}
              </p>

              {/* Filters */}
              <div className="mb-3 flex gap-1.5 overflow-x-auto pb-1">
                {filters.map((chip) => (
                  <button
                    key={chip.id}
                    onClick={() => setFilter(chip.id)}
                    className={`shrink-0 rounded-full px-3 py-1.5 text-[10px] font-black transition cursor-pointer ${
                      filter === chip.id
                        ? "bg-slate-800 text-white shadow"
                        : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    {chip.label} <span className="opacity-60">{chip.count}</span>
                  </button>
                ))}
              </div>

              {/* Card grid */}
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 pb-2">
                {visibleCards.map((card) => {
                  const count = getCount(state, card.id);
                  const owned = count > 0;
                  return (
                    <button
                      key={card.id}
                      onClick={() => {
                        setSelectedId(card.id);
                        sound.playButtonTap();
                      }}
                      className={`group relative aspect-[3/4] overflow-hidden rounded-xl text-left transition-transform cursor-pointer active:scale-95 ${
                        card.sparkly
                          ? "p-[2px] bg-gradient-to-br from-amber-300 via-fuchsia-400 to-cyan-300 shadow-[0_0_14px_rgba(244,114,182,0.45)]"
                          : "border border-white/70 shadow-sm"
                      }`}
                    >
                      <div className="relative h-full w-full overflow-hidden rounded-[10px] bg-slate-900">
                        {owned ? (
                          <>
                            <HappyCardArt card={card} className="h-full w-full" />
                            {card.sparkly && (
                              <span className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-transparent via-white/50 to-transparent opacity-60 mix-blend-screen animate-pulse" />
                            )}
                          </>
                        ) : (
                          <div className="flex h-full w-full flex-col items-center justify-center gap-1 bg-gradient-to-br from-slate-800 via-slate-700 to-slate-900 text-slate-400">
                            <Lock className="w-5 h-5" />
                            <span className="text-lg font-black text-slate-500">?</span>
                          </div>
                        )}

                        <span className="absolute top-1 left-1 rounded bg-black/55 px-1 py-0.5 text-[8px] font-black text-white">
                          {cardNumber(card.id)}
                        </span>
                        {card.sparkly && (
                          <span className="absolute top-1 right-1 text-[10px] drop-shadow">✨</span>
                        )}
                        {count >= 2 && (
                          <span className="absolute bottom-1 right-1 rounded-full bg-violet-600 px-1.5 py-0.5 text-[9px] font-black text-white border border-white/60">
                            ×{count}
                          </span>
                        )}

                        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/45 to-transparent px-1.5 pb-1 pt-5">
                          <p className="text-[9px] font-black leading-tight text-white line-clamp-2">
                            {owned ? card.name : t("Not found yet")}
                          </p>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {visibleCards.length === 0 && (
                <div className="py-12 text-center text-xs font-bold text-slate-400">
                  {t("Nothing in this filter yet — keep opening packs!")}
                </div>
              )}
            </>
          )}

          {tab === "packs" && (
            <div className="flex flex-col gap-3 py-1">
              <p className="text-[10px] font-bold text-slate-500">
                {t(
                  "Rip packs open with a drag — every pack holds cards with one guaranteed new one."
                )}
              </p>

              {/* Hourly pack */}
              <div className="flex items-center gap-3 rounded-2xl border border-amber-300/70 bg-gradient-to-r from-amber-50 to-rose-50 p-3">
                <div className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-inner">
                  <PackageOpen className="w-7 h-7" />
                  {state.packs > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 min-w-[22px] h-[22px] px-1 rounded-full bg-rose-600 text-[11px] font-black flex items-center justify-center border-2 border-white">
                      {state.packs}
                    </span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-black text-amber-950">
                    🎁 {t("Happy Pack")} · {t("3 cards")}
                  </p>
                  <p className="text-[10px] font-bold text-amber-900/70 flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {packsFull
                      ? t("Pack bank is full")
                      : remaining > 0
                      ? t("Next pack in {time}", { time: formatCountdown(remaining) })
                      : t("A new pack just arrived!")}
                  </p>
                  <p className="text-[9px] font-bold text-amber-900/50">
                    {t("Earned one every hour (up to 3).")}
                  </p>
                </div>
                <button
                  onClick={() => handleRipPack("hourly")}
                  disabled={state.packs <= 0}
                  className="shrink-0 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-500 px-4 py-2.5 text-xs font-black text-white shadow-lg disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer active:scale-95 transition flex items-center gap-1.5"
                >
                  <Gift className="w-4 h-4" />
                  {state.packs > 0 ? t("Rip open") : t("No packs yet")}
                </button>
              </div>

              {/* Daily free pack */}
              <div
                className={`flex items-center gap-3 rounded-2xl border p-3 ${
                  dailyReady
                    ? "border-emerald-300/70 bg-gradient-to-r from-emerald-50 to-teal-50"
                    : "border-slate-200 bg-slate-50"
                }`}
              >
                <div className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-500 text-2xl shadow-inner">
                  🌟
                </div>
                <div className="min-w-0 flex-1">
                  <p
                    className={`text-xs font-black ${
                      dailyReady ? "text-emerald-950" : "text-slate-500"
                    }`}
                  >
                    {t("Daily Free Pack")} · {t("3 cards")}
                  </p>
                  <p
                    className={`text-[10px] font-bold ${
                      dailyReady ? "text-emerald-900/70" : "text-slate-400"
                    }`}
                  >
                    {dailyReady
                      ? t("Free every day — come back tomorrow for the next one!")
                      : t("Claimed today ✓")}
                  </p>
                  <p
                    className={`text-[9px] font-bold ${
                      dailyReady ? "text-emerald-900/50" : "text-slate-400/70"
                    }`}
                  >
                    {t("Same odds as hourly packs, zero cost.")}
                  </p>
                </div>
                <button
                  onClick={() => handleRipPack("daily")}
                  disabled={!dailyReady}
                  className="shrink-0 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-4 py-2.5 text-xs font-black text-white shadow-lg disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer active:scale-95 transition flex items-center gap-1.5"
                >
                  {dailyReady ? t("Claim free pack") : t("✓")}
                </button>
              </div>

              {/* Booster pack */}
              <div className="flex items-center gap-3 rounded-2xl border border-orange-300/70 bg-gradient-to-r from-orange-50 to-amber-50 p-3">
                <div className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 via-orange-500 to-rose-500 text-2xl shadow-inner">
                  🦴
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-black text-orange-950">
                    {t("Booster Pack")} · {t("5 cards")}
                  </p>
                  <p className="text-[10px] font-bold text-orange-900/70">
                    {t("Double the cards and a 15% ✨ sparkly chance.")}
                  </p>
                  <p className="text-[9px] font-bold text-orange-900/50">
                    {t("Best value for finishing the collection.")}
                  </p>
                </div>
                <button
                  onClick={() => handleRipPack("booster")}
                  disabled={coins < BOOSTER_PRICE}
                  className="shrink-0 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 px-4 py-2.5 text-xs font-black text-amber-950 shadow-lg disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer active:scale-95 transition flex items-center gap-1.5"
                >
                  🪙 {t("Buy for {price}", { price: BOOSTER_PRICE })}
                </button>
              </div>

              {prizeEligible && (
                <div className="flex items-center justify-center gap-2 rounded-2xl border-2 border-amber-400 bg-amber-50 p-3 text-center">
                  <Trophy className="h-5 w-5 shrink-0 text-amber-500" />
                  <p className="text-[10px] font-black text-amber-950">
                    {t("Collection complete! Claim {coins} coins in the Collection tab.", {
                      coins: COMPLETION_REWARD.toLocaleString(),
                    })}
                  </p>
                </div>
              )}
            </div>
          )}

          {tab === "battle" && (
            <div>
              <div className="mb-2 flex items-center justify-center gap-2 text-[10px] font-black text-slate-500">
                <span className="flex items-center gap-1 text-violet-600">
                  <Swords className="h-3.5 w-3.5" /> {t("Card Duels")}
                </span>
                <span>·</span>
                <span className="text-emerald-600">
                  {t("Wins")}: {state.wins}
                </span>
                <span className="text-rose-500">
                  {t("Losses")}: {state.losses}
                </span>
              </div>
              <CollectionBattle ownedCards={ownedCardsList} onEarnCoins={onEarnCoins} />
            </div>
          )}

          {tab === "trade" && (
            <TradePanel
              state={state}
              dogName={dogName}
              presetOfferId={presetOfferId}
              onStateChanged={refresh}
            />
          )}
        </div>

        {/* 3D card inspector */}
        {selectedCard && !rip && (
          <CollectionCardInspector
            card={selectedCard}
            owned={ownedIds.has(selectedCard.id)}
            count={getCount(state, selectedCard.id)}
            onClose={() => setSelectedId(null)}
            onPrev={() => stepInspector(-1)}
            onNext={() => stepInspector(1)}
            onTradeDuplicate={() => {
              if (selectedCard) {
                setPresetOfferId(selectedCard.id);
                setSelectedId(null);
                setTab("trade");
              }
            }}
          />
        )}

        {/* Rip-open pack overlay */}
        {rip && (
          <CollectionPackOpening
            kind={rip.kind}
            cards={rip.cards}
            newIds={rip.newIds}
            onDone={() => {
              setRip(null);
              setState(getCollectionState());
            }}
          />
        )}

        {/* Footer hint */}
        <div className="shrink-0 border-t border-violet-900/10 bg-white/70 px-4 py-2 text-center">
          <p className="text-[9px] font-bold text-slate-500">
            <Sparkles className="mr-1 inline h-3 w-3 text-fuchsia-500" />
            {t("{n} packs · {copies} cards owned · {motto}", {
              n: state.packs,
              copies: totalCopies,
              motto: HAPPY_CARD_MOTTO,
            })}
          </p>
        </div>
      </div>
    </div>
  );
};
