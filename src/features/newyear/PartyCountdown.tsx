import React from "react";

interface PartyCountdownProps {
  /** Seconds left until the party starts (10 → 0), or null when no party is
   *  counting in. */
  seconds: number | null;
}

/**
 * The New Year party countdown: a big, unmissable bubble pinned to the
 * BOTTOM of the screen that owns the frame while it ticks 10 → 9 → 8…
 * The invited friends stroll the park behind it; when the count reaches
 * zero the bubble flips to "NOW!" for a beat and the fireworks take over
 * the sky.
 */
export const PartyCountdown: React.FC<PartyCountdownProps> = ({ seconds }) => {
  if (seconds === null) return null;
  const now = seconds <= 0;
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[85] flex justify-center px-3 sm:bottom-6">
      <div
        className={`party-bubble-in w-full max-w-2xl rounded-[2rem] border-4 px-5 py-3.5 text-center shadow-2xl backdrop-blur-md sm:px-7 sm:py-4 ${
          now
            ? "border-amber-300 bg-amber-400/25 shadow-amber-500/40"
            : "border-sky-300/70 bg-[#0f172a]/95 shadow-blue-950/60"
        }`}
      >
        <p
          className={`text-[11px] font-black uppercase tracking-[0.24em] sm:text-xs ${
            now ? "text-amber-200" : "text-sky-300"
          }`}
        >
          {now ? "🎆 Here it comes 🎆" : "🎆 The party starts in"}
        </p>
        {/* key={seconds} re-triggers the pop animation on every tick. */}
        <p
          key={seconds}
          className={`party-tick mt-0.5 font-black leading-none tabular-nums ${
            now
              ? "text-4xl text-amber-200 sm:text-5xl"
              : "text-6xl text-white sm:text-7xl"
          }`}
        >
          {now ? "NOW!" : seconds}
        </p>
        {!now && (
          <div className="mx-auto mt-2.5 h-1.5 w-full max-w-sm overflow-hidden rounded-full bg-white/15">
            <div
              className="h-full rounded-full bg-gradient-to-r from-sky-400 to-amber-300 transition-[width] duration-1000 ease-linear"
              style={{ width: `${(seconds / 10) * 100}%` }}
            />
          </div>
        )}
      </div>
    </div>
  );
};