import React, { useEffect, useRef, useState } from "react";
import { X, ChevronLeft } from "lucide-react";
import confetti from "canvas-confetti";
import { sound } from "../../utils/audio";
import { useT, useLanguage } from "../i18n/I18nContext";
import { getToday, todaySummaryText } from "../journal/dayJournal";
import { NY_FRIENDS, loadNyState, markFriendInvited } from "./nyStore";

type PhoneView = "home" | "friends" | "journal";
type CallStatus = "idle" | "calling" | "answered";

interface PhoneModalProps {
  dogName: string;
  onClose: () => void;
  onOpenPhotos: () => void;
  /** "centered" = the shelf fone (full-screen modal). "side" = docked to the
   *  right edge so Happy — phone raised, watching the screen — stays visible
   *  on the left. */
  variant?: "centered" | "side";
}

function daysUntilNewYear(): number {
  const now = new Date();
  let ny = new Date(now.getFullYear(), 0, 1);
  if (ny.getTime() <= now.getTime()) ny = new Date(now.getFullYear() + 1, 0, 1);
  return Math.max(0, Math.ceil((ny.getTime() - now.getTime()) / 86400000));
}

function initialCallStatuses(): Record<string, CallStatus> {
  const invited = loadNyState().invitedFriends;
  const map: Record<string, CallStatus> = {};
  NY_FRIENDS.forEach((f) => {
    map[f.id] = invited.includes(f.id) ? "answered" : "idle";
  });
  return map;
}

/**
 * Happy's phone from the hallway shelf (New Year week). A cosy night-sky
 * handset with three apps: call friends for the party, open the photo
 * album, and read today's journal.
 */
export const PhoneModal: React.FC<PhoneModalProps> = ({ dogName, onClose, onOpenPhotos, variant = "centered" }) => {
  const t = useT();
  const language = useLanguage();
  const [view, setView] = useState<PhoneView>("home");
  const [callStatus, setCallStatus] = useState<Record<string, CallStatus>>(initialCallStatuses);
  const timersRef = useRef<number[]>([]);
  useEffect(
    () => () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
    },
    []
  );

  const days = daysUntilNewYear();
  const invitedCount = NY_FRIENDS.filter((f) => callStatus[f.id] === "answered").length;
  const allInvited = invitedCount === NY_FRIENDS.length;
  const isSide = variant === "side";

  const startCall = (id: string) => {
    if (callStatus[id] !== "idle") return;
    sound.playPhoneRing();
    setCallStatus((prev) => ({ ...prev, [id]: "calling" }));
    const timer = window.setTimeout(() => {
      const state = markFriendInvited(id);
      setCallStatus((prev) => ({ ...prev, [id]: "answered" }));
      sound.playSelectDing();
      if (state.invitedFriends.length >= NY_FRIENDS.length) {
        // The whole pack said yes — party confirmed!
        confetti({ particleCount: 90, spread: 80, origin: { y: 0.6 } });
        sound.playRewardFanfare();
      }
    }, 1800);
    timersRef.current.push(timer);
  };

  const openApp = (next: PhoneView) => {
    sound.playButtonTap();
    setView(next);
  };

  return (
    <div
      className={
        isSide
          ? "fixed inset-0 z-50 flex items-center justify-end bg-black/20 p-2 pr-1.5 sm:pr-5 animate-in fade-in duration-150"
          : "fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-2 animate-in fade-in duration-150"
      }
      onClick={onClose}
    >
      <div
        className={
          isSide
            ? "relative flex h-[min(94vh,780px)] w-[330px] sm:w-[352px] max-w-[94vw] flex-col rounded-[2.4rem] border-[6px] border-slate-800 bg-slate-950 shadow-2xl shadow-indigo-900/50 animate-in slide-in-from-right duration-200"
            : "relative w-[350px] max-w-[94vw] rounded-[2.4rem] border-[6px] border-slate-800 bg-slate-950 shadow-2xl shadow-indigo-900/50 animate-in zoom-in-95 duration-200"
        }
        onClick={(e) => e.stopPropagation()}
      >
        {/* Speaker grille */}
        <div
          className={
            isSide
              ? "mx-auto my-1.5 h-1.5 w-16 rounded-full bg-slate-800"
              : "mx-auto my-2 h-1.5 w-16 rounded-full bg-slate-800"
          }
        />
        {/* Screen */}
        <div
          className={
            isSide
              ? "relative mx-1.5 mb-1.5 flex min-h-0 flex-1 flex-col overflow-hidden rounded-[1.9rem] bg-gradient-to-b from-indigo-950 via-slate-950 to-purple-950 text-slate-100"
              : "relative mx-1.5 mb-1.5 flex h-[600px] max-h-[74vh] flex-col overflow-hidden rounded-[1.9rem] bg-gradient-to-b from-indigo-950 via-slate-950 to-purple-950 text-slate-100"
          }
        >
          {/* Twinkling wallpaper stars */}
          {Array.from({ length: 14 }).map((_, i) => (
            <span
              key={i}
              aria-hidden
              className="pointer-events-none absolute z-0 text-[10px] text-yellow-100/70 animate-pulse"
              style={{
                left: `${((i * 37) % 92) + 4}%`,
                top: `${((i * 53) % 70) + 3}%`,
                animationDelay: `${(i % 5) * 0.4}s`,
              }}
            >
              ✦
            </span>
          ))}
          {/* Status bar */}
          <div className="relative z-10 flex items-center justify-between px-4 pt-3 text-[11px] text-slate-300">
            <span>☎ {t("Happy Fone")}</span>
            <span>🌙 {t("New Year week")}</span>
            <span>🔋 82%</span>
          </div>
          {/* Header */}
          <div className="relative z-10 flex items-center gap-2 px-3 pt-2">
            {view !== "home" ? (
              <button
                onClick={() => {
                  sound.playButtonTap();
                  setView("home");
                }}
                className="rounded-full bg-white/10 p-1.5 hover:bg-white/20"
                aria-label={t("Back")}
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
            ) : (
              <span className="w-7" />
            )}
            <h2 className="flex-1 text-center text-sm font-bold tracking-wide">
              {view === "home" ? t("Happy Fone") : view === "friends" ? t("Friends") : t("Daily Journal")}
            </h2>
            <button
              onClick={onClose}
              className="rounded-full bg-white/10 p-1.5 hover:bg-white/20"
              aria-label={t("Close")}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          {/* Content */}
          <div className="relative z-10 flex-1 overflow-y-auto px-3 pb-3 pt-2">
            {view === "home" && (
              <div className="flex h-full flex-col">
                <div className="rounded-2xl border border-indigo-400/30 bg-white/10 p-3 text-center">
                  <p className="text-2xl">🌙🎆</p>
                  <p className="mt-1 text-sm font-semibold">{t("Always-night mode: ON")}</p>
                  <p className="mt-0.5 text-xs text-indigo-200">
                    {days === 1
                      ? t("1 day to go — it's New Year's Eve!")
                      : t("{n} days to go until New Year!", { n: days })}
                  </p>
                </div>
                <div className="mt-4 grid grid-cols-3 gap-3">
                  <button
                    onClick={() => openApp("friends")}
                    className="flex flex-col items-center gap-1 rounded-2xl border border-emerald-300/25 bg-emerald-500/15 p-3 transition hover:bg-emerald-500/30 active:scale-95"
                  >
                    <span className="text-3xl">📞</span>
                    <span className="text-xs font-medium">{t("Friends")}</span>
                  </button>
                  <button
                    onClick={() => {
                      sound.playButtonTap();
                      onOpenPhotos();
                    }}
                    className="flex flex-col items-center gap-1 rounded-2xl border border-rose-300/25 bg-rose-500/15 p-3 transition hover:bg-rose-500/30 active:scale-95"
                  >
                    <span className="text-3xl">📷</span>
                    <span className="text-xs font-medium">{t("Photos")}</span>
                  </button>
                  <button
                    onClick={() => openApp("journal")}
                    className="flex flex-col items-center gap-1 rounded-2xl border border-amber-300/25 bg-amber-500/15 p-3 transition hover:bg-amber-500/30 active:scale-95"
                  >
                    <span className="text-3xl">📔</span>
                    <span className="text-xs font-medium">{t("Journal")}</span>
                  </button>
                </div>
                <p className="mt-4 text-center text-[11px] leading-relaxed text-indigo-200/80">
                  {t("Call your friends to bring them to the New Year party! 🎉")}
                </p>
                {allInvited && (
                  <p className="mt-2 rounded-xl bg-emerald-500/20 px-3 py-2 text-center text-xs font-semibold text-emerald-200">
                    🎉 {t("The whole pack is coming — party confirmed!")}
                  </p>
                )}
              </div>
            )}

            {view === "friends" && (
              <div className="space-y-2.5">
                {allInvited && (
                  <p className="rounded-xl bg-emerald-500/20 px-3 py-2 text-center text-xs font-semibold text-emerald-200">
                    🎊 {t("Everyone said yes! See you at midnight!")}
                  </p>
                )}
                <ul className="space-y-2.5">
                  {NY_FRIENDS.map((f) => {
                    const status = callStatus[f.id];
                    return (
                      <li key={f.id} className="rounded-2xl border border-white/15 bg-white/10 p-3">
                        <div className="flex items-center gap-3">
                          <span className="text-3xl" aria-hidden>
                            {f.emoji}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold">{f.name}</p>
                            <p className="text-[11px] text-slate-300">{f.number}</p>
                          </div>
                          {status === "idle" && (
                            <button
                              onClick={() => startCall(f.id)}
                              className="rounded-full bg-emerald-500 px-3 py-1.5 text-xs font-bold text-emerald-950 transition hover:bg-emerald-400 active:scale-95"
                            >
                              📞 {t("Call")}
                            </button>
                          )}
                          {status === "calling" && (
                            <span className="animate-pulse text-[11px] font-semibold text-emerald-200">
                              📞 {t("Calling…")}
                            </span>
                          )}
                          {status === "answered" && (
                            <span className="text-[11px] font-semibold text-emerald-300">
                              ✅ {t("Invited")}
                            </span>
                          )}
                        </div>
                        {status === "answered" && (
                          <p className="mt-2 rounded-xl bg-emerald-500/15 px-3 py-2 text-xs leading-snug">
                            {t(f.reply)}
                          </p>
                        )}
                      </li>
                    );
                  })}
                </ul>
                <p className="text-center text-[11px] text-indigo-200/80">
                  {t("Ring a friend and they'll trot right over! 🐾")}
                </p>
              </div>
            )}

            {view === "journal" &&
              (() => {
                const day = getToday();
                const notable = day.notable.slice(-8).reverse();
                const chips: [string, string][] = [
                  ["feeds", t("Treats")],
                  ["fetches", t("Fetch")],
                  ["miniGames", t("Mini-games")],
                  ["pets", t("Cuddles")],
                  ["trainingSessions", t("Training")],
                  ["sleeps", t("Naps")],
                ];
                return (
                  <div className="space-y-3">
                    <div className="rounded-2xl border border-amber-300/30 bg-white/10 p-3">
                      <p className="text-[11px] uppercase tracking-wide text-amber-200">
                        {t("Daily Journal")} · {day.date}
                      </p>
                      <p className="mt-1 text-sm leading-snug">{todaySummaryText(dogName, language)}</p>
                    </div>
                    {notable.length > 0 && (
                      <div className="rounded-2xl border border-white/15 bg-white/5 p-3">
                        <p className="text-[11px] uppercase tracking-wide text-slate-300">
                          {t("Today's highlights")}
                        </p>
                        <ul className="mt-1 space-y-1 text-sm">
                          {notable.map((n, i) => (
                            <li key={i}>• {n}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    <div className="flex flex-wrap gap-1.5">
                      {chips
                        .filter(([k]) => (day.counts[k] || 0) > 0)
                        .map(([k, label]) => (
                          <span key={k} className="rounded-full bg-white/10 px-2.5 py-1 text-[11px]">
                            {label}: {day.counts[k]}
                          </span>
                        ))}
                    </div>
                    <p className="text-center text-[11px] text-indigo-200/80">
                      {t("More to come tonight — keep the adventures going! 🐾")}
                    </p>
                  </div>
                );
              })()}
          </div>
        </div>
        {/* Home indicator */}
        <div className="mx-auto mb-2 h-1 w-24 rounded-full bg-slate-700" />
      </div>
    </div>
  );
};