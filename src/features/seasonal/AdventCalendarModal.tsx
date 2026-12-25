import React, { useMemo, useState } from "react";
import { X, Gift, Lock, Sparkles } from "lucide-react";
import {
  availableAdventDay, isFestivePeriod, openAdventDoor, readAdvent,
  type AdventReward,
} from "./adventData";
import { useT } from "../i18n/I18nContext";

interface AdventCalendarModalProps {
  dogName: string;
  onReward: (reward: AdventReward, day: number) => void;
  onClose: () => void;
}

/** Twenty-five little doors. One surprise per day, all the way to Christmas Day. */
export const AdventCalendarModal: React.FC<AdventCalendarModalProps> = ({
  dogName, onReward, onClose,
}) => {
  const t = useT();
  const [opened, setOpened] = useState<number[]>(() => readAdvent().opened);
  const [revealed, setRevealed] = useState<{ day: number; reward: AdventReward } | null>(null);
  const available = useMemo(() => availableAdventDay(), []);
  const festive = useMemo(() => isFestivePeriod(), []);

  const openDoor = (day: number) => {
    if (opened.includes(day)) return;
    const reward = openAdventDoor(day);
    if (!reward) return;
    setOpened((prev) => [...prev, day]);
    setRevealed({ day, reward });
    onReward(reward, day);
  };

  const count = opened.length;

  return (
    <div className="fixed inset-0 z-[64] flex items-center justify-center bg-black/60 backdrop-blur-sm p-3 animate-in fade-in duration-150">
      <div className="w-full max-w-2xl max-h-[94vh] overflow-y-auto no-scrollbar rounded-3xl border-2 border-emerald-400/40 bg-[#0d2018] p-4 sm:p-6 shadow-2xl text-[#F2E8CF]">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="text-3xl">🎄</div>
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-emerald-300">{t("Happy's Advent Calendar")}</h2>
              <p className="text-xs text-white/60">
                {t("{count} of 25 surprises opened · {name} is counting down to Christmas!", { count, name: dogName })}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-full bg-white/10 p-2 hover:bg-white/20 active:scale-95 transition-all cursor-pointer"
            aria-label={t("Close")}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {!festive && (
          <div className="mt-3 rounded-2xl border border-amber-300/30 bg-amber-400/10 px-3 py-2 text-xs text-amber-200">
            {t("The Advent calendar runs from December 1st to December 25th. Come back then to open a door! 🎄")}
          </div>
        )}

        <div className="mt-3 grid grid-cols-4 sm:grid-cols-6 gap-2 sm:gap-3">
          {Array.from({ length: 25 }, (_, i) => i + 1).map((day) => {
            const isOpen = opened.includes(day);
            const canOpen = day <= available;
            return (
              <button
                key={day}
                onClick={() => openDoor(day)}
                disabled={isOpen || !canOpen}
                className={`relative aspect-square rounded-2xl border-2 flex flex-col items-center justify-center font-black transition-all active:scale-95 cursor-pointer
                  ${isOpen
                    ? "border-emerald-300/60 bg-emerald-500/25 text-emerald-200"
                    : canOpen
                      ? "border-red-400/60 bg-gradient-to-br from-red-600 to-red-800 text-white hover:brightness-110 shadow-lg"
                      : "border-white/10 bg-white/5 text-white/30 cursor-not-allowed"}`}
                title={isOpen ? t("Day {day} — opened!", { day }) : canOpen ? t("Open day {day}", { day }) : t("Day {day} — locked", { day })}
              >
                {isOpen ? (
                  <>
                    <Gift className="w-5 h-5 sm:w-6 sm:h-6" />
                    <span className="text-[10px] mt-1">{t("Opened")}</span>
                  </>
                ) : canOpen ? (
                  <>
                    <span className="text-xl sm:text-2xl">🎁</span>
                    <span className="text-[11px] mt-1">{day}</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-4 h-4 sm:w-5 sm:h-5" />
                    <span className="text-[11px] mt-1">{day}</span>
                  </>
                )}
                {day === 24 && <span className="absolute -top-1 -right-1 text-sm">⭐</span>}
                {day === 25 && <span className="absolute -top-1 -right-1 text-sm">🌟</span>}
              </button>
            );
          })}
        </div>

        {revealed && (
          <div className="mt-4 flex items-center gap-3 rounded-2xl border border-amber-300/40 bg-amber-400/15 px-4 py-3">
            <span className="text-4xl">{revealed.reward.itemIcon ?? "🎁"}</span>
            <div className="flex-1">
              <p className="font-black text-amber-200">
                {t("Day {day}: {gift}", { day: revealed.day, gift: revealed.reward.itemName ? t(revealed.reward.itemName) : t("a festive surprise") })}
              </p>
              <p className="text-[11px] font-bold text-white/60">
                {revealed.day === 24
                  ? t("Christmas Eve! A complete Santa outfit is yours! 🎅")
                  : revealed.day === 25
                    ? t("Merry Christmas Day! A gift box of 500 coins is yours! 🎁")
                    : t("A special gift: {gift}!", { gift: revealed.reward.itemName ? t(revealed.reward.itemName) : t("a festive surprise") })}
              </p>
              <div className="mt-1 flex flex-wrap gap-3 text-xs font-bold">
                <span className="flex items-center gap-1 text-emerald-300"><Sparkles className="w-3 h-3" /> +{revealed.reward.xp} XP</span>
                {revealed.reward.coins > 0 && (
                  <span className="text-amber-200">{t("+{coins} coins earned", { coins: revealed.reward.coins })}</span>
                )}
                {(revealed.reward.outfitId || revealed.reward.accessoryId) && (
                  <span className="text-amber-200">{t("Already in the wardrobe — wear it in the park!")}</span>
                )}
              </div>
            </div>
            <button
              onClick={() => setRevealed(null)}
              className="rounded-full bg-amber-400 px-3 py-1.5 text-xs font-black text-[#3b2405] hover:brightness-110 active:scale-95 transition-all cursor-pointer"
            >
              {t("Nice!")}
            </button>
          </div>
        )}

        <div className="mt-4 flex items-center justify-end gap-3">
          <div className="h-2 w-32 overflow-hidden rounded-full bg-white/10">
            <div className="h-full bg-emerald-400 transition-all" style={{ width: `${(count / 25) * 100}%` }} />
          </div>
        </div>
      </div>
    </div>
  );
};
