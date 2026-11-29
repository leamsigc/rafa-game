import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Camera,
  Check,
  Copy,
  Gift,
  QrCode,
  Repeat2,
  ScanLine,
  Sparkles,
} from "lucide-react";
import { useT } from "../i18n/I18nContext";
import { sound } from "../../utils/audio";
import { HappyCardArt } from "./HappyCardArt";
import { cardById, cardNumber, type HappyCard } from "./cardCatalog";
import {
  applyFriendSwap,
  cancelPendingOffer,
  completePendingOffer,
  createPendingOffer,
  getCount,
  getDuplicateCards,
  getOwnedIds,
  type CollectionState,
} from "./collectionStore";
import {
  decodeTradeCode,
  encodeTradeCode,
  type TradeOfferPayload,
  type TradeReturnPayload,
} from "./tradeCode";
import { makeQrDataUrl, startQrScan, type QrScanHandle } from "./qr";

type Mode = "browse" | "offer" | "incoming" | "return" | "done";

interface TradePanelProps {
  state: CollectionState;
  dogName: string;
  /** When a duplicate was tapped in the collection, preselect it to give. */
  presetOfferId?: number | null;
  onStateChanged: () => void;
}

interface ReturnInfo {
  code: string;
  qr: string;
  received: HappyCard;
  gave: HappyCard | null;
  fromName: string;
}

function MiniCard({
  card,
  selected,
  onClick,
  badge,
}: {
  card: HappyCard;
  selected?: boolean;
  onClick?: () => void;
  badge?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`relative shrink-0 w-[86px] rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${
        selected
          ? "border-violet-500 ring-2 ring-violet-300 scale-[1.03]"
          : "border-white/60 hover:border-violet-300"
      }`}
    >
      <HappyCardArt card={card} className="aspect-[3/4]" />
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-black/0 px-1.5 pb-1 pt-4">
        <p className="text-[8px] font-black leading-tight text-white truncate">{card.name}</p>
      </div>
      {card.sparkly && (
        <span className="absolute top-1 left-1 text-[10px] drop-shadow">✨</span>
      )}
      {badge && (
        <span className="absolute top-1 right-1 rounded bg-violet-600 px-1 py-0.5 text-[8px] font-black text-white">
          {badge}
        </span>
      )}
    </button>
  );
}

function CardPreview({ card, label }: { card: HappyCard; label: string }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-white/80 p-2.5 border border-violet-900/10">
      <HappyCardArt card={card} className="w-16 rounded-lg aspect-[3/4]" eager />
      <div className="min-w-0">
        <p className="text-[9px] font-black uppercase tracking-wide text-violet-500">{label}</p>
        <p className="text-xs font-black text-slate-800 truncate">{card.name}</p>
        <p className="text-[10px] font-bold text-slate-500">
          {cardNumber(card.id)} {card.sparkly ? "· ✨ Sparkly" : ""}
        </p>
      </div>
    </div>
  );
}

export const TradePanel: React.FC<TradePanelProps> = ({
  state,
  dogName,
  presetOfferId = null,
  onStateChanged,
}) => {
  const t = useT();
  const [mode, setMode] = useState<Mode>("browse");
  const [offerCardId, setOfferCardId] = useState<number | null>(presetOfferId);
  const [wantId, setWantId] = useState<number | null>(null);
  const [qrUrl, setQrUrl] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [codeInput, setCodeInput] = useState("");
  const [incoming, setIncoming] = useState<TradeOfferPayload | null>(null);
  const [giveId, setGiveId] = useState<number | null>(null);
  const [returnInfo, setReturnInfo] = useState<ReturnInfo | null>(null);
  const [summary, setSummary] = useState<{ got: HappyCard | null; gave: HappyCard | null } | null>(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [scanning, setScanning] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const scanRef = useRef<QrScanHandle | null>(null);

  const duplicates = useMemo(() => getDuplicateCards(state), [state]);
  const missing = useMemo(() => {
    const owned = new Set(getOwnedIds(state));
    return Array.from({ length: 100 }, (_, i) => i + 1)
      .filter((id) => !owned.has(id))
      .map((id) => cardById(id))
      .filter((card): card is HappyCard => !!card);
  }, [state]);

  useEffect(() => {
    if (presetOfferId && getCount(state, presetOfferId) >= 2) {
      setOfferCardId(presetOfferId);
      setMode("browse");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [presetOfferId]);

  useEffect(() => {
    return () => {
      scanRef.current?.stop();
    };
  }, []);

  const stopScan = useCallback(() => {
    scanRef.current?.stop();
    scanRef.current = null;
    setScanning(false);
  }, []);

  const buildOfferCode = useCallback(
    (offerCard: number, want: number | null, nonce: string, fromName: string, ts: number) =>
      encodeTradeCode({
        v: 1,
        t: "offer",
        c: offerCard,
        w: want,
        n: nonce,
        s: fromName,
        ts,
      }),
    []
  );

  const showPendingQr = useCallback(async () => {
    const pending = state.pendingOffer;
    if (!pending) return;
    setError("");
    const payload = buildOfferCode(
      pending.cardId,
      pending.wantId,
      pending.nonce,
      pending.fromName,
      pending.createdAt
    );
    const qr = await makeQrDataUrl(payload);
    setCode(payload);
    setQrUrl(qr);
    setMode("offer");
    sound.playButtonTap();
  }, [buildOfferCode, state.pendingOffer]);

  const handleCreateOffer = async () => {
    if (!offerCardId) {
      setError(t("Pick a duplicate card to give away first."));
      return;
    }
    const offer = createPendingOffer(offerCardId, wantId, dogName);
    if (!offer) {
      setError(t("You need at least two copies of a card to trade it."));
      return;
    }
    onStateChanged();
    setError("");
    const payload = buildOfferCode(
      offer.cardId,
      offer.wantId,
      offer.nonce,
      offer.fromName,
      offer.createdAt
    );
    const qr = await makeQrDataUrl(payload);
    setCode(payload);
    setQrUrl(qr);
    setMode("offer");
    sound.playSoftWoof();
  };

  const handleCode = useCallback(
    async (raw: string) => {
      const payload = decodeTradeCode(raw);
      if (!payload) {
        setError(
          t("That isn't a Happy Collection trade code. Scan the QR again or paste the full code.")
        );
        return;
      }

      if (payload.t === "offer") {
        if (!cardById(payload.c)) {
          setError(t("This trade references a card that doesn't exist."));
          return;
        }
        if (state.pendingOffer?.nonce === payload.n) {
          setError(t("That's your own offer — share it with a friend instead!"));
          return;
        }
        setIncoming(payload);
        setGiveId(null);
        setError("");
        setCodeInput("");
        setMode("incoming");
        sound.playSoftWoof();
        return;
      }

      const pending = state.pendingOffer;
      if (!pending || pending.nonce !== payload.n) {
        setError(
          t("This return code doesn't match an open trade on this device. Create an offer first.")
        );
        return;
      }
      const result = completePendingOffer(payload.c);
      if (!result.ok) {
        setError(t("That card is no longer available in your collection."));
        return;
      }
      onStateChanged();
      setSummary({ got: result.returned ?? null, gave: result.offered ?? null });
      setReturnInfo(null);
      setQrUrl(null);
      setCode("");
      setError("");
      setMode("done");
      sound.playRewardFanfare();
    },
    [onStateChanged, state.pendingOffer, t]
  );

  const handleAcceptIncoming = async () => {
    if (!incoming) return;
    const offered = cardById(incoming.c);
    if (!offered) return;
    const giveCard = giveId ? cardById(giveId) : null;
    const ok = applyFriendSwap(giveId ?? 0, incoming.c);
    if (!ok) {
      setError(t("You can only send a card you own at least twice."));
      return;
    }
    onStateChanged();
    const returnPayload: TradeReturnPayload = {
      v: 1,
      t: "return",
      c: giveCard?.id ?? 0,
      n: incoming.n,
      s: dogName,
      ts: Date.now(),
    };
    const returnCode = encodeTradeCode(returnPayload);
    const qr = await makeQrDataUrl(returnCode);
    setReturnInfo({
      code: returnCode,
      qr,
      received: offered,
      gave: giveCard ?? null,
      fromName: incoming.s || t("your friend"),
    });
    setMode("return");
    setError("");
    sound.playSoftWoof();
  };

  const handleCopy = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setError(t("Copy failed — select the code and copy it manually."));
    }
  };

  const toggleScan = async () => {
    if (scanning) {
      stopScan();
      return;
    }
    if (!videoRef.current) return;
    setError("");
    setScanning(true);
    sound.playButtonTap();
    scanRef.current = await startQrScan(
      videoRef.current,
      (value) => {
        stopScan();
        void handleCode(value);
      },
      (message) => {
        stopScan();
        setError(message);
      }
    );
  };

  const backToBrowse = () => {
    stopScan();
    setMode("browse");
    setError("");
    setQrUrl(null);
    setCode("");
    setReturnInfo(null);
    setSummary(null);
  };

  const renderDuplicatePicker = (
    onPick: (id: number) => void,
    selected: number | null,
    allowGift: boolean
  ) => {
    if (duplicates.length === 0) {
      return (
        <div className="rounded-2xl border-2 border-dashed border-violet-300 bg-white/50 p-3 text-center">
          <p className="text-[11px] font-bold text-violet-700/80">
            {t("You don't have any duplicate cards yet. Open packs to find doubles — then you can trade!")}
          </p>
        </div>
      );
    }
    return (
      <div className="flex gap-2 overflow-x-auto pb-1">
        {allowGift && (
          <button
            type="button"
            onClick={() => onPick(0)}
            className={`shrink-0 w-[86px] aspect-[3/4] rounded-xl border-2 flex flex-col items-center justify-center gap-1 transition cursor-pointer ${
              selected === 0
                ? "border-violet-500 bg-violet-100 text-violet-700"
                : "border-dashed border-violet-300 bg-white/60 text-violet-500"
            }`}
          >
            <Gift className="w-5 h-5" />
            <span className="text-[8px] font-black uppercase">{t("Nothing")}</span>
          </button>
        )}
        {duplicates.map((card) => (
          <MiniCard
            key={card.id}
            card={card}
            selected={selected === card.id}
            onClick={() => onPick(card.id)}
            badge={`×${getCount(state, card.id)}`}
          />
        ))}
      </div>
    );
  };

  // ------------------------------------------------------------------ browse
  if (mode === "browse") {
    return (
      <div className="space-y-4">
        <p className="text-xs font-bold text-violet-900/75 leading-relaxed">
          {t("Swap duplicate cards with a friend, device to device. The QR code carries one card each way — no server, no account.")}
        </p>

        {error && (
          <div className="rounded-xl bg-rose-50 border border-rose-300 px-3 py-2 text-[11px] font-bold text-rose-700">
            {error}
          </div>
        )}

        {state.pendingOffer && (
          <div className="rounded-2xl border-2 border-amber-300 bg-amber-50 p-3 space-y-2">
            <div className="flex items-center gap-2">
              <QrCode className="w-4 h-4 text-amber-700" />
              <p className="text-xs font-black text-amber-900">
                {t("Trade offer waiting for a friend")}
              </p>
            </div>
            {cardById(state.pendingOffer.cardId) && (
              <CardPreview
                card={cardById(state.pendingOffer.cardId)!}
                label={t("You're offering")}
              />
            )}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => void showPendingQr()}
                className="flex-1 rounded-xl bg-amber-500 px-3 py-2 text-xs font-black text-white shadow cursor-pointer active:scale-95 transition"
              >
                {t("Show trade QR")}
              </button>
              <button
                type="button"
                onClick={() => {
                  cancelPendingOffer();
                  onStateChanged();
                  sound.playButtonTap();
                }}
                className="rounded-xl bg-white px-3 py-2 text-xs font-black text-amber-800 border border-amber-300 cursor-pointer active:scale-95 transition"
              >
                {t("Cancel")}
              </button>
            </div>
          </div>
        )}

        {!state.pendingOffer && (
          <div className="rounded-2xl border border-violet-900/10 bg-white/70 p-3 space-y-3">
            <div className="flex items-center gap-2">
              <Repeat2 className="w-4 h-4 text-violet-600" />
              <p className="text-xs font-black text-slate-800">{t("1 · Pick a duplicate to give")}</p>
            </div>
            {renderDuplicatePicker(
              (id) => {
                setOfferCardId(id);
                sound.playButtonTap();
              },
              offerCardId,
              false
            )}

            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-violet-600" />
              <p className="text-xs font-black text-slate-800">
                {t("2 · Wish for a card (optional)")}
              </p>
            </div>
            <select
              value={wantId ?? ""}
              onChange={(e) => setWantId(e.target.value ? Number(e.target.value) : null)}
              className="w-full rounded-xl border border-violet-200 bg-white px-3 py-2 text-xs font-bold text-slate-700"
            >
              <option value="">{t("Any card my friend wants to send")}</option>
              {missing.map((card) => (
                <option key={card.id} value={card.id}>
                  {cardNumber(card.id)} · {card.name}
                  {card.sparkly ? " ✨" : ""}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => void handleCreateOffer()}
              disabled={!offerCardId}
              className="w-full rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-500 px-4 py-2.5 text-sm font-black text-white shadow-lg disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer active:scale-[0.98] transition flex items-center justify-center gap-2"
            >
              <QrCode className="w-4 h-4" /> {t("Create trade QR")}
            </button>
          </div>
        )}

        <div className="rounded-2xl border border-violet-900/10 bg-white/70 p-3 space-y-2.5">
          <div className="flex items-center gap-2">
            <ScanLine className="w-4 h-4 text-violet-600" />
            <p className="text-xs font-black text-slate-800">
              {t("Have a friend's code? Scan or paste it")}
            </p>
          </div>
          <div className="relative overflow-hidden rounded-xl bg-slate-900 aspect-video">
            <video
              ref={videoRef}
              className={`h-full w-full object-cover ${scanning ? "" : "opacity-30"}`}
              playsInline
              muted
            />
            {!scanning && (
              <div className="absolute inset-0 flex items-center justify-center">
                <button
                  type="button"
                  onClick={() => void toggleScan()}
                  className="flex items-center gap-2 rounded-full bg-white/95 px-4 py-2 text-xs font-black text-slate-800 shadow cursor-pointer active:scale-95 transition"
                >
                  <Camera className="w-4 h-4" /> {t("Scan with camera")}
                </button>
              </div>
            )}
            {scanning && (
              <button
                type="button"
                onClick={() => void toggleScan()}
                className="absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-black/60 px-3 py-1.5 text-[10px] font-black text-white cursor-pointer"
              >
                {t("Stop camera")}
              </button>
            )}
          </div>
          <textarea
            value={codeInput}
            onChange={(e) => setCodeInput(e.target.value)}
            placeholder={t("Paste a HAPPY1. trade code here")}
            rows={2}
            className="w-full resize-none rounded-xl border border-violet-200 bg-white px-3 py-2 font-mono text-[10px] text-slate-700"
          />
          <button
            type="button"
            onClick={() => void handleCode(codeInput)}
            disabled={!codeInput.trim()}
            className="w-full rounded-xl bg-slate-800 px-4 py-2.5 text-xs font-black text-white shadow disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer active:scale-[0.98] transition"
          >
            {t("Use this code")}
          </button>
        </div>

        <ol className="rounded-2xl bg-violet-50/70 border border-violet-200 p-3 space-y-1 text-[10px] font-bold text-violet-900/75 leading-relaxed list-decimal list-inside">
          <li>{t("You create a QR for a duplicate card.")}</li>
          <li>{t("Your friend scans it, picks one of their duplicates to send back, and gets a return QR.")}</li>
          <li>{t("You scan their return QR — both collections update instantly.")}</li>
        </ol>
      </div>
    );
  }

  // ------------------------------------------------------------------- offer
  if (mode === "offer") {
    const offered = state.pendingOffer ? cardById(state.pendingOffer.cardId) : null;
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={backToBrowse}
          className="flex items-center gap-1 text-[11px] font-black text-violet-700 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> {t("Back to trades")}
        </button>

        <div className="text-center space-y-1">
          <h3 className="text-sm font-black text-slate-800">{t("Your trade offer is ready")}</h3>
          <p className="text-[11px] font-bold text-slate-500">
            {t("Let your friend scan this with their camera — or paste the code on their device.")}
          </p>
        </div>

        {offered && <CardPreview card={offered} label={t("You're offering")} />}

        {qrUrl && (
          <div className="mx-auto w-fit rounded-3xl border-4 border-white bg-white p-2 shadow-xl">
            <img src={qrUrl} alt={t("Trade QR code")} className="w-48 h-48" />
          </div>
        )}

        {code && (
          <div className="space-y-1.5">
            <textarea
              readOnly
              value={code}
              rows={3}
              onFocus={(e) => e.currentTarget.select()}
              className="w-full resize-none rounded-xl border border-violet-200 bg-white px-3 py-2 font-mono text-[9px] text-slate-600"
            />
            <button
              type="button"
              onClick={() => void handleCopy(code)}
              className="w-full rounded-xl bg-violet-600 px-4 py-2 text-xs font-black text-white shadow cursor-pointer active:scale-95 transition flex items-center justify-center gap-1.5"
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copied ? t("Copied!") : t("Copy trade code")}
            </button>
          </div>
        )}

        <p className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-[10px] font-bold text-amber-800">
          {t("Your card stays safe until you scan your friend's return QR. You can cancel the offer any time.")}
        </p>

        <button
          type="button"
          onClick={backToBrowse}
          className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-black text-slate-600 cursor-pointer active:scale-95 transition"
        >
          {t("Done")}
        </button>
      </div>
    );
  }

  // ---------------------------------------------------------------- incoming
  if (mode === "incoming" && incoming) {
    const offered = cardById(incoming.c);
    if (!offered) return null;
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={backToBrowse}
          className="flex items-center gap-1 text-[11px] font-black text-violet-700 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> {t("Back to trades")}
        </button>

        <div className="text-center space-y-1">
          <h3 className="text-sm font-black text-slate-800">
            {t("{friend} wants to trade!", { friend: incoming.s || t("A friend") })}
          </h3>
          <p className="text-[11px] font-bold text-slate-500">
            {t("Scan successful — here's the card they're sending you.")}
          </p>
        </div>

        <CardPreview card={offered} label={t("You'll receive")} />

        <div className="space-y-2">
          <p className="text-xs font-black text-slate-800">
            {t("Pick a duplicate to send back")}
          </p>
          {renderDuplicatePicker(
            (id) => {
              setGiveId(id === 0 ? 0 : id);
              sound.playButtonTap();
            },
            giveId,
            true
          )}
        </div>

        {error && (
          <div className="rounded-xl bg-rose-50 border border-rose-300 px-3 py-2 text-[11px] font-bold text-rose-700">
            {error}
          </div>
        )}

        <button
          type="button"
          onClick={() => void handleAcceptIncoming()}
          className="w-full rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-500 px-4 py-2.5 text-sm font-black text-white shadow-lg cursor-pointer active:scale-[0.98] transition"
        >
          {giveId
            ? t("Accept swap & get return QR")
            : t("Accept gift & get return QR")}
        </button>
      </div>
    );
  }

  // ------------------------------------------------------------------ return
  if (mode === "return" && returnInfo) {
    return (
      <div className="space-y-4">
        <div className="text-center space-y-1">
          <h3 className="text-sm font-black text-slate-800">
            {t("Swap accepted! 🎉")}
          </h3>
          <p className="text-[11px] font-bold text-slate-500">
            {t("Show this return QR to {friend} so they can finish the trade.", {
              friend: returnInfo.fromName,
            })}
          </p>
        </div>

        <CardPreview card={returnInfo.received} label={t("You received")} />
        {returnInfo.gave && <CardPreview card={returnInfo.gave} label={t("You gave")} />}

        <div className="mx-auto w-fit rounded-3xl border-4 border-white bg-white p-2 shadow-xl">
          <img src={returnInfo.qr} alt={t("Return QR code")} className="w-48 h-48" />
        </div>

        <textarea
          readOnly
          value={returnInfo.code}
          rows={3}
          onFocus={(e) => e.currentTarget.select()}
          className="w-full resize-none rounded-xl border border-violet-200 bg-white px-3 py-2 font-mono text-[9px] text-slate-600"
        />
        <button
          type="button"
          onClick={() => void handleCopy(returnInfo.code)}
          className="w-full rounded-xl bg-violet-600 px-4 py-2 text-xs font-black text-white shadow cursor-pointer active:scale-95 transition flex items-center justify-center gap-1.5"
        >
          {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          {copied ? t("Copied!") : t("Copy return code")}
        </button>

        <button
          type="button"
          onClick={backToBrowse}
          className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-black text-slate-600 cursor-pointer active:scale-95 transition"
        >
          {t("Done")}
        </button>
      </div>
    );
  }

  // -------------------------------------------------------------------- done
  return (
    <div className="space-y-4 text-center">
      <div className="text-5xl">🤝✨</div>
      <h3 className="text-sm font-black text-slate-800">{t("Trade complete!")}</h3>
      {summary?.got && <CardPreview card={summary.got} label={t("You received")} />}
      {summary?.gave && <CardPreview card={summary.gave} label={t("You gave")} />}
      {summary && !summary.got && (
        <p className="text-[11px] font-bold text-slate-500">
          {t("Your friend received the card as a gift.")}
        </p>
      )}
      <button
        type="button"
        onClick={backToBrowse}
        className="w-full rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-black text-white shadow cursor-pointer active:scale-95 transition"
      >
        {t("Back to trading")}
      </button>
    </div>
  );
};
