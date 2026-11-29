import React, { useEffect, useRef, useState } from "react";
import { X, Flame, Play, Sparkles } from "lucide-react";
import { sound } from "../../utils/audio";
import { useT } from "../i18n/I18nContext";

interface TugOfWarMiniGameProps {
  dogName: string;
  onClose: () => void;
  onGameComplete: (score: number, coinsEarned: number, energyUsed: number) => void;
}

type Phase = "ready" | "playing" | "done";

/** Rapid alternating taps drag the rope toward Happy before the rival does. */
export const TugOfWarMiniGame: React.FC<TugOfWarMiniGameProps> = ({
  dogName, onClose, onGameComplete,
}) => {
  const t = useT();
  const [phase, setPhase] = useState<Phase>("ready");
  const [meter, setMeter] = useState(50);
  const [timeLeft, setTimeLeft] = useState(12);
  const [taps, setTaps] = useState(0);
  const [won, setWon] = useState(false);
  const meterRef = useRef(50);
  const finished = useRef(false);
  const intervalRef = useRef<number | null>(null);

  const setM = (v: number) => {
    const clamped = Math.max(0, Math.min(100, v));
    meterRef.current = clamped;
    setMeter(clamped);
  };

  const stop = () => {
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };
  useEffect(() => () => stop(), []);

  const end = (didWin: boolean) => {
    if (finished.current) return;
    finished.current = true;
    stop();
    setWon(didWin);
    setPhase("done");
    const score = Math.round(Math.abs(meterRef.current - 50) * 2 + taps * 2 + (didWin ? 60 : 0));
    sound.playRewardFanfare();
    onGameComplete(score, Math.max(3, Math.round(score / 5)), 8);
  };

  const start = () => {
    sound.playWhistle();
    finished.current = false;
    setM(50);
    setTimeLeft(12);
    setTaps(0);
    setWon(false);
    setPhase("playing");
    stop();
    intervalRef.current = window.setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          stop();
          end(meterRef.current >= 50);
          return 0;
        }
        return t - 1;
      });
      // The rival tugs back — harder as time runs out.
      if (Math.random() < 0.78) {
        setM(meterRef.current - (5 + Math.floor(Math.random() * 6)));
      }
    }, 1000);
  };

  const pull = () => {
    if (phase !== "playing") return;
    setTaps((t) => t + 1);
    setM(meterRef.current + 7 + Math.random() * 5);
    sound.playSqueak();
    if (meterRef.current >= 100) end(true);
    else if (meterRef.current <= 0) end(false);
  };

  return (
    <div className="fixed inset-0 z-[56] flex items-center justify-center bg-black/55 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg rounded-3xl border-2 border-orange-300/40 bg-[#2a140f]/95 p-5 text-white shadow-2xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Flame className="w-5 h-5 text-orange-300" />
            <h2 className="text-lg font-black">{t("Tug of War")}</h2>
          </div>
          <button onClick={onClose} className="rounded-full bg-white/10 p-2 hover:bg-white/20 active:scale-95 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
        <p className="mt-2 text-sm text-white/70">
          {t("Tap as fast as you can! {dog} is pulling against a very stubborn rival.", { dog: dogName })}
        </p>

        <div className="mt-6 flex items-center justify-between text-xs font-black">
          <span className="text-emerald-300">🐾 {dogName}</span>
          <span className="text-orange-200">⏱️ {t("{time}s · {taps} taps", { time: timeLeft, taps })}</span>
          <span className="text-rose-300">{t("Rival 😤")}</span>
        </div>
        <div className="relative mt-2 h-8 overflow-hidden rounded-full border-2 border-white/20 bg-rose-900/60">
          <div
            className="h-full bg-gradient-to-r from-emerald-500 to-lime-400 transition-all duration-100"
            style={{ width: `${meter}%` }}
          />
          <div className="absolute inset-y-0 left-1/2 w-0.5 bg-white/50" />
          <div className="absolute inset-y-0 flex items-center" style={{ left: `calc(${meter}% - 12px)` }}>
            <span className="text-xl">🐕</span>
          </div>
        </div>

        <button
          onClick={pull}
          disabled={phase !== "playing"}
          className={`mt-6 w-full rounded-3xl border-b-4 py-8 text-2xl font-black active:scale-95 transition-all cursor-pointer ${
            phase === "playing"
              ? "border-orange-800 bg-gradient-to-b from-orange-500 to-red-600 text-white shadow-xl"
              : "border-white/10 bg-white/10 text-white/40 cursor-not-allowed"
          }`}
        >
          {phase === "playing" ? t("PULL! 🐾") : phase === "ready" ? t("Get ready...") : won ? t("You win! 🎉") : t("The rival wins! 😤")}
        </button>

        {phase === "ready" && (
          <button
            onClick={start}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-orange-400 py-3 font-black text-[#2a140f] hover:brightness-110 active:scale-95 cursor-pointer"
          >
            <Play className="w-4 h-4" /> {t("Start tug-of-war")}
          </button>
        )}
        {phase === "done" && (
          <div className="mt-4 text-center">
            <p className="flex items-center justify-center gap-1 text-lg font-black text-amber-300">
              <Sparkles className="w-4 h-4" /> {t("Score: {score}", { score: Math.round(Math.abs(meter - 50) * 2 + taps * 2 + (won ? 60 : 0)) })}
            </p>
            <button
              onClick={onClose}
              className="mt-3 w-full rounded-2xl bg-emerald-500 py-3 font-black hover:brightness-110 active:scale-95 cursor-pointer"
            >
              {t("Collect rewards")}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
