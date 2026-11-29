import React from "react";
import { X, Flame, CalendarDays, Sparkles } from "lucide-react";
import { CAMPFIRE_MILESTONES, getCampfireState } from "./campfireData";
import { useT } from "../i18n/I18nContext";

interface CampfireStatusModalProps {
  dogName: string;
  onClose: () => void;
}

/** Tap the fire to see whether Happy played today, plus the streak story. */
export const CampfireStatusModal: React.FC<CampfireStatusModalProps> = ({ dogName, onClose }) => {
  const t = useT();
  const state = getCampfireState();
  const today = new Date();
  const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  const playedToday = state.date === todayKey && state.todayActivities > 0;
  const nextMilestone = [3, 30, 365].find((d) => d > state.streak);

  return (
    <div className="fixed inset-0 z-[61] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-150">
      <div className="w-full max-w-md rounded-3xl border-2 border-orange-300/40 bg-[#1b1009] p-5 text-[#F2E8CF] shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className={`text-4xl ${state.lit ? "animate-pulse" : "opacity-50"}`}>{state.lit ? "🔥" : "🪵"}</div>
            <div>
              <h2 className="text-lg font-black text-orange-200">{t("The Campfire")}</h2>
              <p className="text-xs text-white/60">{t("Every day you play, the fire burns brighter.")}</p>
            </div>
          </div>
          <button onClick={onClose} className="rounded-full bg-white/10 p-2 hover:bg-white/20 active:scale-95 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className={`mt-4 rounded-2xl border px-4 py-3 ${playedToday ? "border-emerald-300/40 bg-emerald-500/15" : "border-white/15 bg-white/5"}`}>
          <p className="text-sm font-black">
            {playedToday ? t("✅ You played with Happy today!") : t("❌ Not played yet today")}
          </p>
          <p className="mt-1 text-xs text-white/60">
            {playedToday
              ? t(
                  state.todayActivities === 1
                    ? "{n} activity completed. The fire is warm and happy."
                    : "{n} activities completed. The fire is warm and happy.",
                  { n: state.todayActivities }
                )
              : t("Do one activity with {name} — fetch, a game, a trick, a chat — and the fire will light up.", {
                  name: dogName,
                })}
          </p>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-white/5 border border-white/10 p-3 text-center">
            <Flame className="mx-auto w-5 h-5 text-orange-400" />
            <p className="mt-1 text-xl font-black">{state.streak}</p>
            <p className="text-[10px] text-white/50 font-bold uppercase tracking-wider">{t("Day streak")}</p>
          </div>
          <div className="rounded-2xl bg-white/5 border border-white/10 p-3 text-center">
            <CalendarDays className="mx-auto w-5 h-5 text-amber-300" />
            <p className="mt-1 text-sm font-black">{state.date || t("Never")}</p>
            <p className="text-[10px] text-white/50 font-bold uppercase tracking-wider">{t("Last played")}</p>
          </div>
        </div>

        <div className="mt-4 rounded-2xl border border-amber-300/25 bg-amber-400/10 px-4 py-3">
          <p className="flex items-center gap-1.5 text-xs font-black text-amber-200">
            <Sparkles className="w-3.5 h-3.5" /> {t("Next milestone")}
          </p>
          {nextMilestone ? (
            <p className="mt-1 text-xs text-white/70">
              {t("Day {day} earns", { day: nextMilestone })}{" "}
              <span className="font-black text-amber-300">
                {t("{n} coins", { n: CAMPFIRE_MILESTONES[nextMilestone] })}
              </span>
              . {t("Keep the streak going!")}
            </p>
          ) : (
            <p className="mt-1 text-xs text-white/70">{t("Legendary streak complete. You are the goodest trainer! 🏆")}</p>
          )}
        </div>
      </div>
    </div>
  );
};
