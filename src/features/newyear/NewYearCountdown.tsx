import React, { useEffect, useRef, useState } from "react";
import { isNewYearCountdownActive } from "../seasonal/holidays";

interface NewYearCountdownProps {
  /** Tap the badge to call friends for the midnight party. */
  onOpenPhone?: () => void;
  /** Hide during the sky-only finale, photo mode, or modals. */
  hidden?: boolean;
  /** Fired once when the timer enters its last ten seconds. */
  onTenSecondsLeft?: () => void;
}

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Live countdown to New Year's midnight (local time), shown during the
 * Dec 27–31 countdown week. At the stroke of midnight it turns into a
 * brief "Happy New Year!" banner before handing the park back.
 */
export const NewYearCountdown: React.FC<NewYearCountdownProps> = ({
  onOpenPhone,
  hidden = false,
  onTenSecondsLeft,
}) => {
  const [now, setNow] = useState(() => Date.now());
  const firedRef = useRef(false);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (hidden) return;
    const date = new Date(now);
    const jan1ThisYear = new Date(date.getFullYear(), 0, 1).getTime();
    const justPassed =
      date.getMonth() === 0 && date.getDate() <= 3 && now >= jan1ThisYear;
    const target = justPassed
      ? jan1ThisYear
      : new Date(date.getFullYear() + 1, 0, 1).getTime();
    const remaining = target - now;
    if (remaining <= 10000 && remaining > 0) {
      if (!firedRef.current) {
        firedRef.current = true;
        onTenSecondsLeft?.();
      }
    } else if (remaining > 10000) {
      firedRef.current = false;
    }
  }, [now, hidden, onTenSecondsLeft]);

  if (hidden) return null;
  const date = new Date(now);
  const jan1ThisYear = new Date(date.getFullYear(), 0, 1).getTime();
  // On Jan 1–3 the target is the Jan 1 just passed, so midnight can
  // celebrate instead of jumping straight to next year's countdown.
  const justPassed =
    date.getMonth() === 0 && date.getDate() <= 3 && now >= jan1ThisYear;
  const target = justPassed ? jan1ThisYear : new Date(date.getFullYear() + 1, 0, 1).getTime();

  if (!justPassed && !isNewYearCountdownActive(date)) return null;
  const remaining = target - now;
  if (justPassed && remaining < -60 * 60 * 1000) return null;

  if (justPassed && remaining <= 0) {
    return (
      <div className="pointer-events-none fixed left-1/2 top-[108px] z-[70] -translate-x-1/2 sm:top-[112px]">
        <div className="ny-countdown-in flex items-center gap-2 rounded-2xl border border-amber-300/70 bg-[#0f172a]/90 px-4 py-2.5 text-center font-black text-amber-200 shadow-xl shadow-black/40 backdrop-blur-md">
          <span className="text-lg">🎉</span>
          <span className="text-sm tracking-wide">
            HAPPY NEW YEAR {date.getFullYear()}!
          </span>
          <span className="text-lg">🎆</span>
        </div>
      </div>
    );
  }

  const totalSec = Math.max(0, Math.floor(remaining / 1000));
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  const year = new Date(target).getFullYear();
  const units = [
    { value: String(days), label: "days" },
    { value: pad(hours), label: "hrs" },
    { value: pad(minutes), label: "min" },
    { value: pad(seconds), label: "sec" },
  ];

  return (
    <div className="pointer-events-none fixed left-1/2 top-[108px] z-[70] -translate-x-1/2 sm:top-[112px]">
      <button
        onClick={onOpenPhone}
        title="New Year's Eve! Tap to call your friends for the midnight party"
        className="ny-countdown-in pointer-events-auto flex flex-col items-center gap-1.5 rounded-2xl border border-amber-300/50 bg-[#0f172a]/90 px-3.5 py-2 text-[#F2E8CF] shadow-xl shadow-black/40 backdrop-blur-md transition-transform hover:scale-[1.03] active:scale-[0.98] cursor-pointer"
      >
        <span className="text-[10px] font-black uppercase tracking-[0.18em] text-amber-300">
          🎆 {year} starts in
        </span>
        <span className="flex items-center gap-1.5">
          {units.map((u, i) => (
            <React.Fragment key={u.label}>
              {i > 0 && <span className="text-xs font-black text-amber-300/50">:</span>}
              <span className="flex min-w-[38px] flex-col items-center rounded-lg bg-white/10 px-1.5 py-0.5 leading-none">
                <span
                  className={`text-sm font-black tabular-nums text-white ${
                    u.label === "sec" ? "ny-tick" : ""
                  }`}
                >
                  {u.value}
                </span>
                <span className="mt-0.5 text-[8px] font-bold uppercase tracking-wider text-amber-300/80">
                  {u.label}
                </span>
              </span>
            </React.Fragment>
          ))}
        </span>
      </button>
    </div>
  );
};
