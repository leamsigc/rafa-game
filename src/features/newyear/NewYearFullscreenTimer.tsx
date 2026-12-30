import React, { useEffect, useState } from "react";
import { isNewYearCountdownActive } from "../seasonal/holidays";

const pad = (n: number) => String(n).padStart(2, "0");

export const NewYearFullscreenTimer: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const date = new Date(now);
  const jan1ThisYear = new Date(date.getFullYear(), 0, 1).getTime();
  const justPassed = date.getMonth() === 0 && date.getDate() <= 3 && now >= jan1ThisYear;
  const target = justPassed ? jan1ThisYear : new Date(date.getFullYear() + 1, 0, 1).getTime();
  const remaining = Math.max(0, target - now);
  const totalSec = Math.floor(remaining / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  const year = new Date(target).getFullYear();

  return (
    <div
      className="fixed inset-0 z-[95] flex items-center justify-center bg-black/80 backdrop-blur-md p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl rounded-3xl border-4 border-amber-300/60 bg-[#0f172a]/95 px-6 py-8 text-center shadow-2xl shadow-amber-500/30 backdrop-blur-md"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="text-sm font-black uppercase tracking-[0.24em] text-amber-300 sm:text-base">
          🎆 {year} starts in
        </p>
        <p className="mt-4 flex items-center justify-center gap-2 text-5xl font-black tabular-nums text-white sm:text-7xl">
          <span>{days}</span>
          <span className="text-amber-300/50">:</span>
          <span>{pad(hours)}</span>
          <span className="text-amber-300/50">:</span>
          <span>{pad(minutes)}</span>
          <span className="text-amber-300/50">:</span>
          <span className="ny-tick">{pad(seconds)}</span>
        </p>
        <p className="mt-3 text-xs text-amber-200/80">Tap anywhere to close</p>
      </div>
    </div>
  );
};