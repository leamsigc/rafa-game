import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Clock,
  Gift,
  Layers,
  Lock,
  PackageOpen,
  Repeat2,
  Sparkles,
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
  MAX_PACKS,
  getCollectionState,
  getCount,
  getDuplicateIds,
  getOwnedIds,
  nextPackAt,
  openPack,
  refreshCollectionPacks,
  subscribeCollection,
  type CollectionState,
} from "./collectionStore";
import { TradePanel } from "./TradePanel";

interface HappyCollectionModalProps {
  dogName: string;
  onClose: () => void;
}

type Tab = "collection" | "trade";
type Filter = "all" | "owned" | "missing" | "duplicates" | "sparkly";

function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

interface PackResult {
  cards: HappyCard[];
  newIds: number[];
}

export const HappyCollectionModal: React.FC<HappyCollectionModalProps> = ({
  dogName,
  onClose,
}) => {
  const t = useT();
  const [state, setState] = useState<CollectionState>(() => getCollectionState());
  const [tab, setTab] = useState<Tab>("collection");
  const [filter, setFilter] = useState<Filter>("all");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [packResult, setPackResult] = useState<PackResult | null>(null);
  const [revealed, setRevealed] = useState(0);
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

  // Animate the three cards of a fresh pack.
  useEffect(() => {
    if (!packResult) return;
    setRevealed(0);
    const timers: number[] = [];
    packResult.cards.forEach((_, index) => {
      timers.push(
        window.setTimeout(() => {
          setRevealed(index + 1);
          sound.playButtonTap();
        }, 420 * (index + 1))
      );
    });
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [packResult]);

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

  const handleOpenPack = () => {
    const result = openPack();
    if (!result) {
      sound.playBark("low");
      return;
    }
    setPackResult(result);
    setState(getCollectionState());
    sound.playWhistle();
  };

  const remaining = Math.max(0, nextPackAt(state) - now);
  const packsFull = state.packs >= MAX_PACKS;

  const openTradeFor = (card: HappyCard) => {
    setPresetOfferId(card.id);
    setSelectedId(null);
    setTab("trade");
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
            <button
              onClick={onClose}
              className="p-2 rounded-full bg-white/15 hover:bg-white/30 transition cursor-pointer"
              aria-label={t("Close Happy Collection")}
            >
              <X className="w-5 h-5" />
            </button>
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
            className={`flex-1 rounded-xl px-3 py-2 text-xs font-black transition cursor-pointer ${
              tab === "collection"
                ? "bg-violet-600 text-white shadow"
                : "text-violet-800 hover:bg-violet-100"
            }`}
          >
            🃏 {t("Collection")}
          </button>
          <button
            onClick={() => setTab("trade")}
            className={`relative flex-1 rounded-xl px-3 py-2 text-xs font-black transition cursor-pointer ${
              tab === "trade"
                ? "bg-violet-600 text-white shadow"
                : "text-violet-800 hover:bg-violet-100"
            }`}
          >
            <span className="inline-flex items-center gap-1.5">
              <Repeat2 className="w-3.5 h-3.5" /> {t("Trade with a friend")}
            </span>
            {state.pendingOffer && (
              <span className="absolute top-1 right-2 h-2 w-2 rounded-full bg-amber-400 ring-2 ring-white" />
            )}
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-4 py-3">
          {tab === "collection" ? (
            <>
              {/* Hourly pack */}
              <div className="mb-3 flex items-center gap-3 rounded-2xl border border-amber-300/70 bg-gradient-to-r from-amber-50 to-rose-50 p-3">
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
                    {packsFull ? t("Pack bank is full") : t("Your Happy Pack")}
                  </p>
                  <p className="text-[10px] font-bold text-amber-900/70 flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {packsFull
                      ? t("Open a pack to make room for the next hourly one.")
                      : remaining > 0
                      ? t("Next pack in {time}", { time: formatCountdown(remaining) })
                      : t("A new pack just arrived!")}
                  </p>
                </div>
                <button
                  onClick={handleOpenPack}
                  disabled={state.packs <= 0}
                  className="shrink-0 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-500 px-4 py-2.5 text-xs font-black text-white shadow-lg disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer active:scale-95 transition flex items-center gap-1.5"
                >
                  <Gift className="w-4 h-4" />
                  {state.packs > 0 ? t("Open pack") : t("No packs yet")}
                </button>
              </div>

              <p className="mb-3 text-[10px] font-bold text-slate-500">
                {t("One little pack every hour (up to 3). Each pack holds 3 cards with one guaranteed new card — the ten ✨ sparkly cards are rare.")}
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
          ) : (
            <TradePanel
              state={state}
              dogName={dogName}
              presetOfferId={presetOfferId}
              onStateChanged={refresh}
            />
          )}
        </div>

        {/* Card detail sheet */}
        {selectedCard && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm">
            <div className="w-full max-w-xs rounded-3xl border-4 border-white bg-[#FFF7ED] p-4 shadow-2xl">
              <div className="flex items-start justify-between">
                <p className="text-[10px] font-black text-slate-400">
                  {cardNumber(selectedCard.id)} · {t("Happy Card")}
                </p>
                <button
                  onClick={() => setSelectedId(null)}
                  className="rounded-full bg-slate-100 p-1.5 text-slate-500 hover:bg-slate-200 cursor-pointer"
                  aria-label={t("Close card")}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div
                className={`mt-2 overflow-hidden rounded-2xl ${
                  selectedCard.sparkly
                    ? "p-[3px] bg-gradient-to-br from-amber-300 via-fuchsia-400 to-cyan-300 shadow-[0_0_24px_rgba(244,114,182,0.55)]"
                    : ""
                }`}
              >
                <div className="relative overflow-hidden rounded-xl bg-slate-900">
                  {ownedIds.has(selectedCard.id) ? (
                    <HappyCardArt card={selectedCard} className="aspect-[3/4] w-full" eager />
                  ) : (
                    <div className="flex aspect-[3/4] w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-slate-800 to-slate-950 text-slate-500">
                      <Lock className="w-8 h-8" />
                      <p className="text-[10px] font-black">{t("Not collected yet")}</p>
                    </div>
                  )}
                  {selectedCard.sparkly && ownedIds.has(selectedCard.id) && (
                    <span className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-transparent via-white/50 to-transparent opacity-60 mix-blend-screen animate-pulse" />
                  )}
                </div>
              </div>

              <div className="mt-3 space-y-1 text-center">
                <h3 className="text-sm font-black text-slate-800">{selectedCard.name}</h3>
                <p className="text-[10px] font-bold text-slate-500">
                  {selectedCard.sparkly ? t("✨ Sparkly holo card") : t("Classic card")}
                  {" · "}
                  {t("Owned ×{n}", { n: getCount(state, selectedCard.id) })}
                </p>
                <p className="rounded-xl bg-violet-50 px-3 py-2 text-[11px] font-black italic text-violet-700">
                  “{t(HAPPY_CARD_MOTTO)}”
                </p>
              </div>

              {duplicateIds.has(selectedCard.id) && (
                <button
                  onClick={() => openTradeFor(selectedCard)}
                  className="mt-3 w-full rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-500 px-4 py-2.5 text-xs font-black text-white shadow-lg cursor-pointer active:scale-95 transition flex items-center justify-center gap-1.5"
                >
                  <Repeat2 className="w-4 h-4" /> {t("Trade this duplicate")}
                </button>
              )}
              {!ownedIds.has(selectedCard.id) && (
                <p className="mt-3 text-center text-[10px] font-bold text-slate-400">
                  {t("Keep opening hourly packs to find it — or trade a duplicate with a friend.")}
                </p>
              )}
            </div>
          </div>
        )}

        {/* Pack reveal overlay */}
        {packResult && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#160f2e]/95 p-4 backdrop-blur-sm">
            <div className="w-full max-w-md text-center">
              <div className="mb-2 text-3xl">🦴✨</div>
              <h3 className="text-base font-black text-white">
                {revealed >= packResult.cards.length ? t("Pack opened!") : t("Opening your pack…")}
              </h3>
              <p className="text-[10px] font-bold text-white/60">
                {t("Every card shares the same motto:")} “{t(HAPPY_CARD_MOTTO)}”
              </p>

              <div className="mt-4 grid grid-cols-3 gap-2">
                {packResult.cards.map((card, index) => (
                  <div
                    key={`${card.id}-${index}`}
                    className={`transition-all duration-500 ${
                      revealed > index
                        ? "translate-y-0 scale-100 opacity-100"
                        : "translate-y-4 scale-90 opacity-0"
                    }`}
                  >
                    <div
                      className={`relative overflow-hidden rounded-xl ${
                        card.sparkly
                          ? "p-[2px] bg-gradient-to-br from-amber-300 via-fuchsia-400 to-cyan-300"
                          : "border border-white/20"
                      }`}
                    >
                      <div className="relative overflow-hidden rounded-[10px] bg-slate-900">
                        <HappyCardArt card={card} className="aspect-[3/4] w-full" eager />
                        {packResult.newIds.includes(card.id) && (
                          <span className="absolute top-1 left-1 rounded bg-lime-400 px-1.5 py-0.5 text-[8px] font-black text-lime-950">
                            {t("NEW")}
                          </span>
                        )}
                        {card.sparkly && (
                          <span className="absolute top-1 right-1 text-xs drop-shadow">✨</span>
                        )}
                      </div>
                    </div>
                    <p className="mt-1 text-[9px] font-black leading-tight text-white/90 line-clamp-2">
                      {card.name}
                    </p>
                  </div>
                ))}
              </div>

              <div className="mt-4 flex gap-2">
                {state.packs > 0 && (
                  <button
                    onClick={handleOpenPack}
                    className="flex-1 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-500 px-4 py-2.5 text-xs font-black text-white shadow-lg cursor-pointer active:scale-95 transition"
                  >
                    {t("Open another ({n})", { n: state.packs })}
                  </button>
                )}
                <button
                  onClick={() => setPackResult(null)}
                  className="flex-1 rounded-xl bg-white/15 px-4 py-2.5 text-xs font-black text-white border border-white/25 cursor-pointer active:scale-95 transition"
                >
                  {t("Done")}
                </button>
              </div>

              {revealed >= packResult.cards.length && packResult.newIds.length > 0 && (
                <p className="mt-2 text-[10px] font-bold text-lime-300">
                  {t("+{n} new card(s) added to your collection!", { n: packResult.newIds.length })}
                </p>
              )}
            </div>
          </div>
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
