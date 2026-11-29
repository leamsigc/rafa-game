import React, { useEffect, useRef, useState } from "react";
import { X, Brain, Play, Sparkles } from "lucide-react";
import type { DogAction } from "../../types/pet";
import { sound } from "../../utils/audio";
import { useT } from "../i18n/I18nContext";

interface TrickRecallMiniGameProps {
  dogName: string;
  onClose: () => void;
  /** Drives the real 3D dog while it demonstrates the sequence. */
  onDogAction: (action: DogAction) => void;
  onGameComplete: (score: number, coinsEarned: number, energyUsed: number) => void;
}

interface Trick {
  id: string;
  icon: string;
  label: string;
  action: DogAction;
}

const TRICKS: Trick[] = [
  { id: "sit", icon: "🐾", label: "Sit", action: "sit" },
  { id: "bark", icon: "🐕", label: "Bark", action: "bark" },
  { id: "roll", icon: "🔄", label: "Roll", action: "roll" },
  { id: "spin", icon: "💫", label: "Spin", action: "spin" },
  { id: "dance", icon: "🕺", label: "Dance", action: "dance" },
  { id: "wave", icon: "👋", label: "Wave", action: "wave" },
];

type Phase = "ready" | "showing" | "input" | "done";

/** Simon-says with real tricks: watch Happy perform the sequence, then repeat it. */
export const TrickRecallMiniGame: React.FC<TrickRecallMiniGameProps> = ({
  dogName, onClose, onDogAction, onGameComplete,
}) => {
  const t = useT();
  const [phase, setPhase] = useState<Phase>("ready");
  const [round, setRound] = useState(1);
  const [sequence, setSequence] = useState<Trick[]>([]);
  const [showIndex, setShowIndex] = useState(-1);
  const [inputIndex, setInputIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [message, setMessage] = useState(() => t("Watch closely — Happy will show you a trick sequence!"));
  const timers = useRef<number[]>([]);
  const finished = useRef(false);

  const clearTimers = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };
  useEffect(() => () => clearTimers(), []);

  const finish = (finalScore: number) => {
    if (finished.current) return;
    finished.current = true;
    clearTimers();
    setScore(finalScore);
    setPhase("done");
    onGameComplete(finalScore, Math.max(2, Math.round(finalScore / 4)), Math.max(2, round * 2));
  };

  const startRound = (r: number) => {
    clearTimers();
    const seq = Array.from({ length: r + 1 }, () => TRICKS[Math.floor(Math.random() * TRICKS.length)]);
    setSequence(seq);
    setInputIndex(0);
    setShowIndex(-1);
    setPhase("showing");
    setMessage(t("Round {round}: watch {dog}'s sequence...", { round: r, dog: dogName }));
    seq.forEach((trick, i) => {
      timers.current.push(
        window.setTimeout(() => {
          setShowIndex(i);
          onDogAction(trick.action);
          sound.playButtonTap();
        }, 700 * i + 350)
      );
      timers.current.push(window.setTimeout(() => setShowIndex(-1), 700 * i + 950));
    });
    timers.current.push(
      window.setTimeout(() => {
        setPhase("input");
        setMessage(t("Your turn! Repeat the tricks in order."));
      }, 700 * seq.length + 1100)
    );
  };

  const chooseTrick = (trick: Trick) => {
    if (phase !== "input") return;
    onDogAction(trick.action);
    if (trick.id === sequence[inputIndex]?.id) {
      const next = inputIndex + 1;
      setInputIndex(next);
      sound.playSoftWoof();
      if (next >= sequence.length) {
        const gained = round * 20;
        setScore((s) => s + gained);
        if (round >= 5) {
          sound.playRewardFanfare();
          finish(100 + round * 20);
        } else {
          setMessage(t("Perfect! +{points} points. Get ready for round {round}...", { points: gained, round: round + 1 }));
          setPhase("showing");
          timers.current.push(
            window.setTimeout(() => {
              setRound((r) => r + 1);
              startRound(round + 1);
            }, 1400)
          );
        }
      }
    } else {
      sound.playBark("low");
      finish(Math.max(0, (round - 1) * 20 + inputIndex * 4));
    }
  };

  return (
    <div className="fixed inset-0 z-[56] flex items-center justify-center bg-black/55 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg rounded-3xl border-2 border-violet-300/40 bg-[#1E1B4B]/95 p-5 text-white shadow-2xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Brain className="w-5 h-5 text-cyan-300" />
            <h2 className="text-lg font-black">{t("Trick Recall")}</h2>
          </div>
          <button onClick={onClose} className="rounded-full bg-white/10 p-2 hover:bg-white/20 active:scale-95 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
        <p className="mt-2 text-sm text-white/70">{message}</p>

        <div className="mt-4 flex items-center justify-center gap-1.5">
          {Array.from({ length: 5 }, (_, i) => (
            <span key={i} className={`h-2 flex-1 rounded-full ${i < round ? "bg-cyan-400" : "bg-white/10"}`} />
          ))}
        </div>
        {phase === "showing" && (
          <div className="mt-4 flex justify-center gap-2">
            {sequence.map((t, i) => (
              <span key={i} className={`flex h-12 w-12 items-center justify-center rounded-xl border text-2xl transition-all ${
                showIndex === i ? "scale-125 border-cyan-300 bg-cyan-400/30 shadow-[0_0_18px_#22d3ee]" : "border-white/15 bg-white/5 opacity-40"
              }`}>{t.icon}</span>
            ))}
          </div>
        )}
        {phase === "input" && (
          <p className="mt-4 text-center text-xs font-bold text-cyan-300">
            {t("Trick {current} of {total}", { current: inputIndex + 1, total: sequence.length })}
          </p>
        )}

        <div className="mt-4 grid grid-cols-3 gap-2">
          {TRICKS.map((trick) => (
            <button
              key={trick.id}
              onClick={() => chooseTrick(trick)}
              disabled={phase !== "input"}
              className={`flex flex-col items-center gap-1 rounded-2xl border px-3 py-3 transition-all active:scale-95 cursor-pointer ${
                phase === "input"
                  ? "border-cyan-300/40 bg-white/10 hover:bg-cyan-400/20"
                  : "border-white/10 bg-white/5 opacity-50 cursor-not-allowed"
              }`}
            >
              <span className="text-2xl">{trick.icon}</span>
              <span className="text-xs font-black">{t(trick.label)}</span>
            </button>
          ))}
        </div>

        {phase === "ready" && (
          <button
            onClick={() => { sound.playWhistle(); startRound(1); }}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-cyan-400 py-3 font-black text-[#0b1220] hover:brightness-110 active:scale-95 cursor-pointer"
          >
            <Play className="w-4 h-4" /> {t("Start")}
          </button>
        )}
        {phase === "done" && (
          <div className="mt-5 text-center">
            <div className="text-3xl"><Sparkles className="inline w-7 h-7 text-amber-300" /></div>
            <p className="mt-1 text-xl font-black">{t("Score: {score}", { score })}</p>
            <p className="text-xs text-white/60">{t("+{coins} coins earned", { coins: Math.max(2, Math.round(score / 4)) })}</p>
            <button
              onClick={onClose}
              className="mt-4 w-full rounded-2xl bg-emerald-500 py-3 font-black hover:brightness-110 active:scale-95 cursor-pointer"
            >
              {t("Collect rewards")}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
