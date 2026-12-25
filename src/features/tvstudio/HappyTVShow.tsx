import React, { useEffect, useMemo, useRef, useState } from "react";
import { X, Newspaper, Tv, Sparkles } from "lucide-react";
import { sound } from "../../utils/audio";
import { useT } from "../i18n/I18nContext";
import type { DogBreed } from "../../types/pet";
import { TVStudioScene3D } from "./TVStudioScene3D";
import {
  buildEpisode,
  HOST_NAMES,
  HOST_SIDE,
  type ShowBeat,
  type ShowLine,
  type ShowOption,
} from "./tvStudioScript";

interface HappyTVShowProps {
  dogName: string;
  breed: DogBreed;
  collarColor: string;
  level: number;
  coins: number;
  happiness: number;
  energy: number;
  onClose: () => void;
  onOpenNews: () => void;
}

type Phase = "boot" | "lines" | "question" | "celebrate" | "answered" | "end";

/** Host accent colours for name tags & subtitles. */
const HOST_STYLE: Record<string, { tag: string; glow: string }> = {
  biscuit: { tag: "bg-amber-400 text-amber-950", glow: "shadow-amber-400/30" },
  waffles: { tag: "bg-cyan-400 text-cyan-950", glow: "shadow-cyan-400/30" },
};

const otherHost = (h: "biscuit" | "waffles"): "biscuit" | "waffles" =>
  h === "biscuit" ? "waffles" : "biscuit";

/**
 * The full-screen Happy TV broadcast: two host dogs (the same 3D model as
 * your own pup) run a live update show from a real 3D studio. Poll answers
 * fire unique on-air animations, so every trainer's episode feels different.
 */
export const HappyTVShow: React.FC<HappyTVShowProps> = ({
  dogName,
  breed,
  collarColor,
  level,
  coins,
  happiness,
  energy,
  onClose,
  onOpenNews,
}) => {
  const t = useT();
  const mountRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<TVStudioScene3D | null>(null);

  const beats = useMemo<ShowBeat[]>(
    () =>
      buildEpisode({ dogName, level, coins, happiness, energy }),
    // The episode is built once per viewing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const [ready, setReady] = useState(false);
  const [beatIndex, setBeatIndex] = useState(0);
  const [lineIndex, setLineIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("boot");
  const [answer, setAnswer] = useState<ShowOption | null>(null);
  const [answerLineIndex, setAnswerLineIndex] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [typed, setTyped] = useState(0);
  const celebrateTimer = useRef<number | null>(null);

  // ---- 3D studio ----------------------------------------------------------
  useEffect(() => {
    if (!mountRef.current) return;
    const scene = new TVStudioScene3D(mountRef.current, breed, collarColor);
    sceneRef.current = scene;
    const reveal = window.setTimeout(() => {
      setReady(true);
      setPhase("lines");
    }, 1100);
    return () => {
      window.clearTimeout(reveal);
      if (celebrateTimer.current) window.clearTimeout(celebrateTimer.current);
      scene.destroy();
      sceneRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---- Fake broadcast timecode --------------------------------------------
  useEffect(() => {
    if (!ready) return;
    const id = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [ready]);

  // ---- Current line (subtitle) --------------------------------------------
  const beat = beats[Math.min(beatIndex, beats.length - 1)];
  const isQuestionBeat = beat?.kind === "question";

  const currentLine: ShowLine | null = useMemo(() => {
    if (phase === "celebrate" || phase === "end") return null;
    if (phase === "answered" && answer) return answer.response[answerLineIndex] ?? null;
    if (phase === "question") return null; // options are on screen instead
    if (!beat) return null;
    if (beat.kind === "lines") return beat.lines[lineIndex] ?? null;
    return beat.prompt; // question prompt plays as a line first
  }, [phase, beat, beatIndex, lineIndex, answer, answerLineIndex]);

  // Point the studio camera/spotlight at whoever is talking.
  useEffect(() => {
    if (!sceneRef.current) return;
    if (phase === "end") {
      sceneRef.current.setSpeaker("both");
      return;
    }
    if (!currentLine) {
      sceneRef.current.setSpeaker(null);
      return;
    }
    sceneRef.current.setSpeaker(HOST_SIDE[currentLine.host]);
  }, [currentLine, phase]);

  // ---- Typewriter ----------------------------------------------------------
  const fullText = currentLine?.text ?? "";
  useEffect(() => {
    setTyped(0);
    if (!fullText) return;
    const id = window.setInterval(() => {
      setTyped((n) => {
        if (n >= fullText.length) {
          window.clearInterval(id);
          return n;
        }
        return n + 1;
      });
    }, 17);
    return () => window.clearInterval(id);
  }, [fullText]);

  const typingDone = typed >= fullText.length;

  // ---- Flow control ----------------------------------------------------------
  const finishShow = () => {
    setPhase("end");
    const scene = sceneRef.current;
    if (scene) {
      scene.setSpeaker("both");
      scene.perform("both", "wave", 3.4);
      scene.flash();
    }
    sound.playRewardFanfare();
  };

  const advanceBeat = () => {
    const next = beatIndex + 1;
    if (next >= beats.length) {
      finishShow();
      return;
    }
    setBeatIndex(next);
    setLineIndex(0);
    // Question beats show their prompt line first; flip to options on tap.
    setPhase("lines");
  };

  const advance = () => {
    if (!ready) return;
    if (phase === "celebrate") return;
    if (phase === "answered" && answer) {
      if (answerLineIndex < answer.response.length - 1) {
        setAnswerLineIndex((i) => i + 1);
      } else {
        setAnswer(null);
        setAnswerLineIndex(0);
        advanceBeat();
      }
      return;
    }
    if (phase === "question") return; // options are buttons
    if (!beat) return;
    if (beat.kind === "lines") {
      if (lineIndex < beat.lines.length - 1) setLineIndex((i) => i + 1);
      else advanceBeat();
      return;
    }
    // Question prompt finished → reveal the options.
    if (beat.kind === "question" && lineIndex === 0) {
      sound.playButtonTap();
      setPhase("question");
    }
  };

  // Skip typing on first tap, then advance on the next.
  const handleStageTap = () => {
    // During the celebration, a tap fast-forwards straight to the response.
    if (phase === "celebrate") {
      if (celebrateTimer.current) window.clearTimeout(celebrateTimer.current);
      setPhase("answered");
      return;
    }
    if (!typingDone && fullText) {
      setTyped(fullText.length);
      return;
    }
    advance();
  };

  const chooseOption = (opt: ShowOption) => {
    if (phase !== "question") return;
    sound.playSelectDing();
    const scene = sceneRef.current;
    if (scene) {
      scene.flash();
      scene.setSpeaker(null);
      // Every poll option fires its OWN unique animation pair.
      scene.perform(HOST_SIDE[opt.responder], opt.anim, opt.animDuration);
      scene.perform(HOST_SIDE[otherHost(opt.responder)], opt.coAnim, opt.coAnimDuration);
    }
    setAnswer(opt);
    setAnswerLineIndex(0);
    setPhase("celebrate");
    const waitMs = Math.min(opt.animDuration, opt.coAnimDuration) * 1000 + 950;
    celebrateTimer.current = window.setTimeout(() => setPhase("answered"), waitMs);
  };

  const timecode = `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
  const showOptions = phase === "question" && beat?.kind === "question";
  const style = currentLine ? HOST_STYLE[currentLine.host] : HOST_STYLE.biscuit;

  return (
    <div className="fixed inset-0 z-[85] select-none overflow-hidden bg-[#05070f]">
      {/* ===== The 3D studio ===== */}
      <div ref={mountRef} className="absolute inset-0" onClick={handleStageTap} />

      {/* Fade up out of black */}
      <div
        className="absolute inset-0 bg-black pointer-events-none transition-opacity duration-1000 ease-out"
        style={{ opacity: ready ? 0 : 1 }}
      />

      {/* Broadcast texture: scanlines + vignette */}
      <div
        className="absolute inset-0 pointer-events-none opacity-[0.14]"
        style={{
          backgroundImage:
            "repeating-linear-gradient(0deg, rgba(255,255,255,0.05) 0px, rgba(255,255,255,0.05) 1px, transparent 1px, transparent 4px)",
        }}
      />
      <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_at_center,transparent_55%,rgba(0,0,0,0.55)_100%)]" />

      {/* ===== LIVE badge — top left corner ===== */}
      <div
        className="absolute left-3 sm:left-5 top-3 sm:top-4 z-20 flex items-center gap-2 transition-opacity duration-700"
        style={{ opacity: ready ? 1 : 0 }}
      >
        <span className="flex items-center gap-1.5 rounded-full bg-red-600 px-3 py-1.5 shadow-lg shadow-red-600/40">
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-75" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-white" />
          </span>
          <span className="text-xs sm:text-sm font-black tracking-widest text-white">LIVE</span>
        </span>
        <span className="hidden sm:block rounded-full bg-black/50 px-2.5 py-1.5 font-mono text-[11px] font-bold text-red-300">
          ⏺ {timecode}
        </span>
      </div>

      {/* ===== Channel bug + leave — top right corner ===== */}
      <div
        className="absolute right-3 sm:right-5 top-3 sm:top-4 z-20 flex items-center gap-2 transition-opacity duration-700"
        style={{ opacity: ready ? 1 : 0 }}
      >
        <span className="flex items-center gap-1.5 rounded-full bg-black/50 px-3 py-1.5">
          <Tv className="h-3.5 w-3.5 text-amber-300" />
          <span className="text-xs sm:text-sm font-black tracking-widest text-amber-200">HAPPY TV</span>
        </span>
        <button
          onClick={() => {
            sound.playButtonTap();
            onClose();
          }}
          className="rounded-full bg-black/50 p-2 text-white/80 hover:bg-black/70 hover:text-white active:scale-95 transition-all cursor-pointer"
          aria-label={t("Leave the studio")}
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* ===== Lower third: host name tag ===== */}
      {currentLine && phase !== "end" && (
        <div
          className={`absolute left-3 sm:left-8 bottom-[34%] sm:bottom-[30%] z-10 pointer-events-none transition-all duration-300 ${style.glow} shadow-xl`}
        >
          <div className={`rounded-r-xl rounded-bl-xl px-3 py-1.5 ${style.tag}`}>
            <span className="text-xs sm:text-sm font-black tracking-wide">
              {HOST_NAMES[currentLine.host]}
            </span>
            <span className="ml-2 hidden sm:inline text-[10px] font-bold uppercase opacity-70">
              · Happy News Anchor
            </span>
          </div>
        </div>
      )}

      {/* ===== Subtitle / question deck ===== */}
      <div className="absolute inset-x-0 bottom-0 z-10 px-3 pb-[max(0.9rem,env(safe-area-inset-bottom))] sm:px-6">
        <div className="mx-auto w-full max-w-3xl">
          {/* Poll options */}
          {showOptions && beat?.kind === "question" && (
            <div className="mb-3 animate-in fade-in slide-in-from-bottom-3 duration-300">
              <div className="mb-2 text-center">
                <span className="rounded-full bg-amber-300 px-3 py-1 text-[11px] sm:text-xs font-black uppercase tracking-widest text-amber-950 shadow-lg shadow-amber-300/30">
                  🗳️ {t(beat.question)}
                </span>
                {beat.hint && (
                  <p className="mt-1.5 text-[11px] font-bold text-white/85 [text-shadow:0_1px_4px_rgba(0,0,0,0.95)]">
                    {t(beat.hint)}
                  </p>
                )}
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {beat.options.map((opt) => (
                  <button
                    key={opt.label}
                    onClick={() => chooseOption(opt)}
                    className="group rounded-2xl border-2 border-white/15 bg-white/10 px-4 py-3 text-left backdrop-blur-md transition-all hover:border-amber-300/70 hover:bg-white/20 active:scale-95 cursor-pointer"
                  >
                    <span className="mr-2 text-xl">{opt.icon}</span>
                    <span className="text-sm sm:text-base font-black text-white group-hover:text-amber-200">
                      {t(opt.label)}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Vote echo while the hosts celebrate your pick */}
          {phase === "celebrate" && answer && (
            <div className="mb-3 flex justify-center">
              <span className="animate-in zoom-in duration-300 rounded-full bg-emerald-400 px-4 py-1.5 text-xs sm:text-sm font-black text-emerald-950 shadow-lg shadow-emerald-400/30">
                {answer.icon} {t(answer.tally)}
              </span>
            </div>
          )}

          {/* Subtitle card */}
          {currentLine && (
            <button
              onClick={handleStageTap}
              className={`w-full cursor-pointer rounded-2xl border border-white/10 bg-black/65 px-4 py-3 text-left backdrop-blur-md shadow-xl ${style.glow} transition-opacity`}
            >
              <div className="mb-1 flex items-center gap-2">
                <span className={`rounded px-1.5 py-0.5 text-[10px] font-black uppercase tracking-wider ${style.tag}`}>
                  {HOST_NAMES[currentLine.host]}
                </span>
                {typingDone && (
                  <span className="ml-auto animate-pulse text-[11px] font-bold text-white/50">
                    {t("tap ▸")}
                  </span>
                )}
              </div>
              <p className="text-sm sm:text-base font-semibold leading-relaxed text-white min-h-[2.6em]">
                {fullText.slice(0, typed)}
                {!typingDone && <span className="animate-pulse text-amber-300">▍</span>}
              </p>
            </button>
          )}

          {/* Sign-off card */}
          {phase === "end" && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 rounded-2xl border border-white/10 bg-black/70 p-4 sm:p-5 text-center backdrop-blur-md shadow-2xl">
              <div className="flex items-center justify-center gap-2 text-amber-300">
                <Sparkles className="h-4 w-4" />
                <h3 className="text-lg sm:text-2xl font-black tracking-wide">{t("Thanks for watching HAPPY TV!")}</h3>
              </div>
              <p className="mt-1 text-xs sm:text-sm font-bold text-white/60">
                {t("Biscuit & Waffles will be right here for the next update.")}
              </p>
              <div className="mt-4 flex flex-col sm:flex-row items-center justify-center gap-2">
                <button
                  onClick={() => {
                    sound.playButtonTap();
                    onOpenNews();
                  }}
                  className="flex w-full sm:w-auto items-center justify-center gap-2 rounded-2xl bg-[#f6efdd] px-5 py-2.5 text-sm font-black text-[#2d2a22] hover:bg-white active:scale-95 transition-all cursor-pointer"
                >
                  <Newspaper className="h-4 w-4" />
                  {t("Read the newspaper")}
                </button>
                <button
                  onClick={() => {
                    sound.playButtonTap();
                    onClose();
                  }}
                  className="w-full sm:w-auto rounded-2xl bg-white/10 border border-white/15 px-5 py-2.5 text-sm font-black text-white hover:bg-white/20 active:scale-95 transition-all cursor-pointer"
                >
                  {t("👋 Leave the studio")}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};