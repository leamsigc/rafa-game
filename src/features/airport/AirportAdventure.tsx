import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  X, Plane, Flag, Gamepad2, Home, MapPin, ChevronRight, Volume2,
} from "lucide-react";
import { AdventureWorld } from "./AdventureWorld";
import { CarCustomizer } from "./CarCustomizer";
import { CarRaceMiniGame } from "../minigames/CarRaceMiniGame";
import { RACE_TRACKS, loadCarDesign, saveCarDesign, type AdventurePhase, type AirportAdventureProps, type CarDesign } from "./types";
import { sound } from "../../utils/audio";
import { RacingLogo } from "./RacingLogo";
import { useT } from "../i18n/I18nContext";

/* -------------------------------------------------------------------------- */
/*  Mobile joystick                                                            */
/* -------------------------------------------------------------------------- */

const Joystick: React.FC<{ onChange: (x: number, y: number) => void }> = ({ onChange }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const active = useRef(false);

  const update = (e: React.PointerEvent) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    let dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
    let dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
    const len = Math.hypot(dx, dy);
    if (len > 1) {
      dx /= len;
      dy /= len;
    }
    setKnob({ x: dx, y: dy });
    onChange(dx, dy);
  };

  return (
    <div
      ref={ref}
      className="relative w-28 h-28 rounded-full bg-white/10 border-2 border-white/25 backdrop-blur-sm touch-none select-none"
      onPointerDown={(e) => {
        active.current = true;
        e.currentTarget.setPointerCapture(e.pointerId);
        update(e);
      }}
      onPointerMove={(e) => active.current && update(e)}
      onPointerUp={() => {
        active.current = false;
        setKnob({ x: 0, y: 0 });
        onChange(0, 0);
      }}
      onPointerCancel={() => {
        active.current = false;
        setKnob({ x: 0, y: 0 });
        onChange(0, 0);
      }}
    >
      <div
        className="absolute left-1/2 top-1/2 w-12 h-12 -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-400/70 border-2 border-white shadow-lg"
        style={{ transform: `translate(calc(-50% + ${knob.x * 34}px), calc(-50% + ${knob.y * 34}px))` }}
      />
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/*  Typewriter hook                                                            */
/* -------------------------------------------------------------------------- */

function useTypewriter() {
  const [text, setText] = useState("");
  const [shown, setShown] = useState(0);
  const timer = useRef<number | null>(null);
  const doneRef = useRef<(() => void) | null>(null);

  const stop = useCallback(() => {
    if (timer.current !== null) window.clearInterval(timer.current);
    timer.current = null;
    doneRef.current = null;
  }, []);

  const say = useCallback((value: string, done?: () => void) => {
    if (timer.current !== null) window.clearInterval(timer.current);
    doneRef.current = done ?? null;
    setText(value);
    setShown(0);
    let i = 0;
    timer.current = window.setInterval(() => {
      i += 1;
      setShown(i);
      if (i >= value.length) {
        if (timer.current !== null) window.clearInterval(timer.current);
        timer.current = null;
        const cb = doneRef.current;
        doneRef.current = null;
        if (cb) window.setTimeout(cb, 850);
      }
    }, 26);
  }, []);

  const skip = useCallback(() => {
    if (timer.current === null) return;
    if (timer.current !== null) window.clearInterval(timer.current);
    timer.current = null;
    setShown(text.length);
    const cb = doneRef.current;
    doneRef.current = null;
    if (cb) window.setTimeout(cb, 350);
  }, [text.length]);

  useEffect(() => stop, [stop]);
  return { text, shown, say, stop, skip };
}

/* -------------------------------------------------------------------------- */
/*  Speech bubble                                                              */
/* -------------------------------------------------------------------------- */

const SpeechBubble: React.FC<{ text: string; shown: number; speaker: string; onSkip?: () => void }> = ({
  text,
  shown,
  speaker,
  onSkip,
}) => {
  const t = useT();
  if (!text) return null;
  return (
    <button
      onClick={onSkip}
      className="pointer-events-auto absolute bottom-6 left-1/2 -translate-x-1/2 w-[min(92vw,720px)] text-left rounded-3xl border border-white/20 bg-[#0b1220]/92 px-5 py-4 shadow-2xl backdrop-blur-md"
    >
      <div className="mb-1 flex items-center gap-2 text-cyan-300">
        <span className="inline-block w-2 h-2 rounded-full bg-cyan-300 animate-pulse" />
        <span className="text-[11px] font-black uppercase tracking-widest">{speaker}</span>
      </div>
      <p className="min-h-[1.5em] text-base sm:text-lg font-semibold leading-snug text-white">
        {text.slice(0, shown)}
        {shown < text.length && <span className="ml-0.5 animate-pulse">▍</span>}
      </p>
      <p className="mt-1 text-[10px] text-white/35">{t("tap to reveal instantly")}</p>
    </button>
  );
};

/* -------------------------------------------------------------------------- */
/*  Main adventure                                                             */
/* -------------------------------------------------------------------------- */

export const AirportAdventure: React.FC<AirportAdventureProps> = ({
  dogBreed,
  dogName,
  startPhase,
  onExit,
  onRaceComplete,
  mpClient,
  mpMembers = [],
  groupTrackVote,
  racingTickets,
  onUseTicket,
}) => {
  const t = useT();
  const [phase, setPhase] = useState<AdventurePhase>(startPhase);
  const [nearId, setNearId] = useState<string | null>(null);
  const [choices, setChoices] = useState(false);
  const [ticketChoices, setTicketChoices] = useState(false);
  const [speaker, setSpeaker] = useState<"attendant" | "cabin">("attendant");
  const [fade, setFade] = useState(0);
  const [titleIn, setTitleIn] = useState(false);
  const [design, setDesign] = useState<CarDesign>(() => loadCarDesign());
  const [selectedTrack, setSelectedTrack] = useState<string | null>(null);
  const [inviteSent, setInviteSent] = useState<string[]>([]);

  const mountRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<AdventureWorld | null>(null);
  const timers = useRef<number[]>([]);
  const { text, shown, say, stop, skip } = useTypewriter();
  // App passes an inline callback; keep it in a ref so frequent parent
  // re-renders (stats ticking down) never restart the story timeline.
  const onExitRef = useRef(onExit);
  onExitRef.current = onExit;

  const clearTimers = useCallback(() => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  }, []);
  const later = useCallback((fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  }, []);

  /* ---- create the 3D world once ---- */
  useEffect(() => {
    if (!mountRef.current) return;
    const world = new AdventureWorld(mountRef.current, {
      breed: dogBreed,
      design: loadCarDesign(),
      onNearChange: (id) => setNearId(id),
      onInteract: (id) => {
        sound.playButtonTap();
        if (id === "garage") setPhase("garageMenu");
        else if (id.startsWith("track:")) {
          chooseTrack(id.slice(6));
        }
      },
    });
    worldRef.current = world;
    return () => {
      clearTimers();
      world.dispose();
      worldRef.current = null;
    };
  }, [dogBreed, clearTimers]);

  /* ---- drive the story per phase ---- */
  useEffect(() => {
    clearTimers();
    stop();
    setChoices(false);
    setTicketChoices(false);
    worldRef.current?.setPhase(phase);

    if (phase === "garage") {
      sound.playSoftWoof();
      later(() => setPhase("walkUp"), 4400);
    } else if (phase === "walkUp") {
      later(() => setPhase("cockpit"), 4600);
    } else if (phase === "cockpit") {
      setSpeaker("attendant");
      say(t("Oh hi! Welcome aboard the Happy Air Express! ✈️ Where would you like to go today?"), () => {
        say(t("What do you want to do?"), () => {
          setChoices(true);
          sound.playSoftWoof();
        });
      });
    } else if (phase === "ticketCheck") {
      worldRef.current?.setPhase("cockpit");
      setSpeaker("attendant");
      say(t("Do you have a racing car ticket?"), () => setTicketChoices(true));
    } else if (phase === "fadeOut") {
      setFade(1);
      later(() => onExitRef.current("home"), 1400);
    } else if (phase === "tunnel") {
      sound.playWhistle();
      later(() => setPhase("flight"), 4700);
    } else if (phase === "flight") {
      sound.playBark("high");
      setSpeaker("attendant");
      say(t("Woof woof woof! 🐕"), () => {
        setSpeaker("cabin");
        say(t("Dear passengers, we are now flying to Racing Car Island!"), () => {
          later(() => setPhase("title"), 2200);
        });
      });
    } else if (phase === "title") {
      setTitleIn(true);
      sound.playRewardFanfare();
      later(() => {
        setTitleIn(false);
        setPhase("island");
      }, 3600);
    } else if (phase === "island") {
      setFade(0);
    }
    return clearTimers;
  }, [phase, later, clearTimers, say, stop, t]);

  /* ---- keep the 3D car in sync with saved designs ---- */
  useEffect(() => {
    worldRef.current?.setCarDesign(design);
  }, [design]);

  const handleChoice = (choice: "nothing" | "racing") => {
    setChoices(false);
    sound.playButtonTap();
    if (choice === "nothing") {
      setPhase("fadeOut");
    } else {
      setPhase("ticketCheck");
    }
  };

  const answerTicket = (hasTicket: boolean) => {
    setTicketChoices(false);
    sound.playButtonTap();
    if (hasTicket && racingTickets > 0) {
      onUseTicket();
      // Flying to the island automatically pings every friend in the group.
      if (mpClient && mpMembers.length) {
        const message = t("This Happy, {name}, wants to play with you, a race car match.", {
          name: dogName,
        });
        mpMembers.forEach((m) => mpClient.inviteToRace(m.id, dogName, message));
        setInviteSent(mpMembers.map((m) => m.dogName));
      }
      setPhase("tunnel");
    } else {
      // Saying "yes" without a ticket, or "no", gets the same gentle reply.
      say(t("Oh, you don't have a ticket. You need to buy one for $300. I will be waiting for you."), () => {
        later(() => onExitRef.current("city"), 1500);
      });
    }
  };

  const chooseTrack = (id: string) => {
    sound.playButtonTap();
    setSelectedTrack(id);
    mpClient?.voteRaceTrack(id);
    // Solo players start right away. With friends, wait until both agree.
    if (mpMembers.length === 0) setPhase("race");
  };

  // When a friend votes for the same track, the race begins for everyone.
  useEffect(() => {
    if (groupTrackVote && groupTrackVote.trackId === selectedTrack && phase === "island") {
      setPhase("race");
    }
  }, [groupTrackVote, selectedTrack, phase]);

  const handleSaveDesign = (next: CarDesign) => {
    setDesign(next);
    saveCarDesign(next);
    worldRef.current?.setCarDesign(next);
    sound.playRewardFanfare();
  };

  const track = RACE_TRACKS.find((t) => t.id === selectedTrack) ?? RACE_TRACKS[0];

  return (
    <div className="fixed inset-0 z-[75] overflow-hidden bg-[#0b1220] text-white select-none">
      {/* the 3D stage */}
      <div ref={mountRef} className="absolute inset-0" />

      {/* soft vignette for cinematic feel */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_45%,rgba(0,0,0,0.55)_100%)]" />

      {/* top bar */}
      <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-3 p-3 sm:p-5">
        <div className="rounded-2xl border border-white/15 bg-black/35 px-4 py-2 backdrop-blur-md">
          <p className="text-[10px] font-black uppercase tracking-[0.25em] text-cyan-300">{t("Happy's Adventure")}</p>
          <p className="text-sm font-bold sm:text-base">
            {phase === "island"
              ? t("🏝️ Racing Car Island")
              : phase === "race"
                ? t(track.name)
                : phase === "garageMenu"
                  ? t("Happy's Garage")
                  : t("✈️ Airport Express")}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => sound.playSoftWoof()}
            className="hidden sm:flex p-2 rounded-xl bg-black/35 border border-white/15 hover:bg-white/15 backdrop-blur-md"
            aria-label={t("Hear Happy")}
          >
            <Volume2 className="w-5 h-5" />
          </button>
          <button
            onClick={() => {
              setPhase("fadeOut");
            }}
            className="flex items-center gap-2 px-3 py-2 rounded-xl bg-black/35 border border-white/15 hover:bg-white/15 text-sm font-semibold backdrop-blur-md"
          >
            <Home className="w-4 h-4" /> <span className="hidden sm:inline">{t("Exit")}</span>
          </button>
        </div>
      </div>

      {/* phase captions for the silent walking bits */}
      {(phase === "garage" || phase === "walkUp" || phase === "tunnel") && (
        <div className="pointer-events-none absolute bottom-24 left-1/2 -translate-x-1/2 text-center">
          <p className="text-sm font-bold text-white/85 drop-shadow-lg">
            {phase === "garage"
              ? t("🚗 Happy parks under the shop, deep in the basement...")
              : phase === "walkUp"
                ? t("🐾 Happy trots up the stairs and into the elevator...")
                : t("🐾 Walking down the tunnel to the plane...")}
          </p>
        </div>
      )}

      {/* cockpit / in-flight speech */}
      {(phase === "cockpit" || phase === "flight" || phase === "ticketCheck") && (
        <SpeechBubble
          text={text}
          shown={shown}
          speaker={t(speaker === "attendant" ? "Flight Attendant Dog" : "Cabin announcement")}
          onSkip={skip}
        />
      )}

      {/* ticket check */}
      {ticketChoices && phase === "ticketCheck" && (
        <div className="pointer-events-auto absolute inset-x-0 bottom-48 flex flex-col items-center gap-3 px-4">
          <button
            onClick={() => answerTicket(false)}
            className="w-[min(90vw,420px)] py-4 rounded-2xl bg-white/12 border border-white/25 hover:bg-white/20 font-black text-lg backdrop-blur-md"
          >
            {t("No, not yet")}
          </button>
          <button
            onClick={() => answerTicket(true)}
            className="w-[min(90vw,420px)] py-4 rounded-2xl bg-gradient-to-r from-emerald-500 to-green-600 hover:brightness-110 font-black text-lg shadow-xl"
          >
            {t("Yes — here's my ticket ({n})", { n: racingTickets })}
          </button>
        </div>
      )}

      {/* choices */}
      {choices && phase === "cockpit" && (
        <div className="pointer-events-auto absolute inset-x-0 bottom-48 flex flex-col items-center gap-3 px-4">
          <button
            onClick={() => handleChoice("nothing")}
            className="w-[min(90vw,420px)] py-4 rounded-2xl bg-white/12 border border-white/25 hover:bg-white/20 font-black text-lg backdrop-blur-md transition-colors"
          >
            {t("I want nothing")}
          </button>
          <button
            onClick={() => handleChoice("racing")}
            className="w-[min(90vw,420px)] py-4 rounded-2xl bg-gradient-to-r from-emerald-500 to-green-600 hover:brightness-110 font-black text-lg shadow-xl flex items-center justify-center gap-2"
          >
            <Flag className="w-5 h-5" /> {t("Racing!")}
          </button>
        </div>
      )}

      {/* title card */}
      {phase === "title" && (
        <div className={`pointer-events-none absolute inset-0 flex flex-col items-center justify-center transition-all duration-700 ${titleIn ? "opacity-100 scale-100" : "opacity-0 scale-90"}`}>
          <div className="rounded-[2rem] border-4 border-white/80 bg-black/55 px-10 py-8 text-center shadow-2xl backdrop-blur-lg">
            <div className="flex justify-center mb-3"><RacingLogo size={72} /></div>
            <h1 className="text-4xl sm:text-7xl font-black tracking-tight drop-shadow-2xl">{t("Happy's")}</h1>
            <h1 className="text-5xl sm:text-8xl font-black text-yellow-300 drop-shadow-2xl">{t("Racing Car")}</h1>
            <p className="mt-3 text-sm sm:text-lg font-bold text-white/80">{t("🏝️ Welcome to Racing Car Island")}</p>
          </div>
        </div>
      )}

      {/* ---- island UI ---- */}
      {phase === "island" && (
        <>
          <div className="pointer-events-none absolute left-1/2 top-20 -translate-x-1/2 text-center">
            <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/35 px-4 py-1.5 text-xs font-semibold backdrop-blur-md">
              <MapPin className="w-4 h-4 text-cyan-300" /> {t("Walk with")}{" "}
              <b>{t("WASD / Arrows")}</b> {t("or the joystick")}
            </p>
            {inviteSent.length > 0 && (
              <p className="mt-2 rounded-full border border-yellow-300/40 bg-yellow-400/15 px-4 py-1.5 text-xs font-bold text-yellow-200 backdrop-blur-md">
                {t("🏁 Invited {names}: “{message}”", {
                  names: inviteSent.join(", "),
                  message: t("This Happy, {name}, wants to play with you, a race car match.", {
                    name: dogName,
                  }),
                })}
              </p>
            )}
            {groupTrackVote && (
              <button
                onClick={() => chooseTrack(groupTrackVote.trackId)}
                className="pointer-events-auto mt-2 rounded-full border border-emerald-300/50 bg-emerald-500/25 px-4 py-1.5 text-xs font-bold backdrop-blur-md hover:bg-emerald-500/40"
              >
                {t("🐾 Your friend picked {track} — tap to agree!", {
                  track: t(RACE_TRACKS.find((tr) => tr.id === groupTrackVote.trackId)?.name ?? ""),
                })}
              </button>
            )}
            {selectedTrack && mpMembers.length > 0 && !groupTrackVote && (
              <p className="mt-2 rounded-full border border-white/15 bg-black/40 px-4 py-1.5 text-xs text-white/70 backdrop-blur-md">
                {t("Waiting for a friend to agree on {track}…", {
                  track: t(RACE_TRACKS.find((tr) => tr.id === selectedTrack)?.name ?? ""),
                })}
              </p>
            )}
          </div>

          {/* proximity prompt */}
          {nearId && (
            <button
              onClick={() => worldRef.current?.interact()}
              className="pointer-events-auto absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-3 rounded-2xl border border-yellow-300/50 bg-yellow-400/15 px-5 py-3 font-black backdrop-blur-md hover:bg-yellow-400/30"
            >
              <span className="text-lg">
                {nearId === "garage"
                  ? t("🚗 Press to open car menu")
                  : t("🏁 Start {track}", {
                      track: t(RACE_TRACKS.find((tr) => tr.id === nearId.slice(6))?.name ?? ""),
                    })}
              </span>
              <ChevronRight className="w-5 h-5" />
              <kbd className="rounded-md border border-white/30 bg-black/30 px-2 py-0.5 text-xs">E</kbd>
            </button>
          )}

          {/* track selector buttons (always available) */}
          <div className="absolute right-3 top-24 flex flex-col gap-2">
            {RACE_TRACKS.map((tr) => (
              <button
                key={tr.id}
                onClick={() => chooseTrack(tr.id)}
                className="flex items-center gap-2 rounded-xl border border-white/20 bg-black/40 px-3 py-2 text-left backdrop-blur-md hover:bg-white/15"
              >
                <span className="w-3 h-3 rounded-full" style={{ background: tr.hex, boxShadow: `0 0 12px ${tr.hex}` }} />
                <span>
                  <span className="block text-xs font-black">{t(tr.name)}</span>
                  <span className="block text-[10px] text-white/50">
                    {t("{difficulty} · {laps} laps", {
                      difficulty: t(tr.difficulty),
                      laps: tr.laps,
                    })}
                  </span>
                </span>
              </button>
            ))}
            <button
              onClick={() => {
                sound.playButtonTap();
                setPhase("garageMenu");
              }}
              className="flex items-center gap-2 rounded-xl border border-cyan-300/40 bg-cyan-400/10 px-3 py-2 text-left backdrop-blur-md hover:bg-cyan-400/25"
            >
              <Gamepad2 className="w-5 h-5 text-cyan-300" />
              <span className="text-xs font-black">{t("Open car menu")}</span>
            </button>
          </div>

          {/* mobile controls */}
          <div className="pointer-events-auto absolute bottom-5 left-5 flex items-end gap-4">
            <Joystick onChange={(x, y) => worldRef.current?.setJoystick(x, y)} />
            <button
              onClick={() => worldRef.current?.interact()}
              className="mb-4 px-4 py-3 rounded-2xl bg-yellow-400/80 text-black font-black shadow-lg active:scale-95"
            >
              {t("ACTION")}
            </button>
          </div>
        </>
      )}

      {/* ---- race ---- */}
      {phase === "race" && (
        <CarRaceMiniGame
          dogName={dogName}
          dogEnergy={100}
          track={{
            id: track.id,
            name: t(track.name),
            hex: track.hex,
            color: track.color,
            laps: track.laps,
            voidColor: track.voidColor,
            theme: track.theme,
          }}
          onClose={() => {
            setPhase("island");
          }}
          onGameComplete={(score, coinsEarned) => {
            onRaceComplete(score, coinsEarned);
          }}
        />
      )}

      {/* ---- garage / customization ---- */}
      {phase === "garageMenu" && (
        <CarCustomizer
          design={design}
          onSave={handleSaveDesign}
          onClose={() => setPhase("island")}
        />
      )}

      {/* fade-to-black */}
      <div
        className="pointer-events-none absolute inset-0 bg-black transition-opacity duration-1000"
        style={{ opacity: fade }}
      />
    </div>
  );
};
