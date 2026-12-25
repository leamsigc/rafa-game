import React, { useEffect, useRef, useState } from "react";
import { useT } from "../i18n/I18nContext";
import { sound } from "../../utils/audio";

interface SiteIntroProps {
  onDone: () => void;
}

/**
 * The website opening: the flying-star logo video plays first. As soon as the
 * little star lands, "Present" appears at the bottom of the screen — and then
 * the Happy main screen takes over.
 */
export const SiteIntro: React.FC<SiteIntroProps> = ({ onDone }) => {
  const t = useT();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [landed, setLanded] = useState<boolean>(false);

  // Muted + playsInline lets browsers autoplay; retry once on mount in case
  // the attributes landed a tick late.
  useEffect(() => {
    videoRef.current?.play().catch(() => {});
  }, []);

  // Failsafe: if the video never reports "ended" (blocked autoplay, codec
  // hiccup), land anyway so the site always opens.
  useEffect(() => {
    if (landed) return;
    const failsafe = window.setTimeout(() => setLanded(true), 9000);
    return () => window.clearTimeout(failsafe);
  }, [landed]);

  // The present beat: a short chime, then hand over to the main screen.
  useEffect(() => {
    if (!landed) return;
    sound.playSelectDing();
    const timer = window.setTimeout(onDone, 2400);
    return () => window.clearTimeout(timer);
  }, [landed, onDone]);

  const advance = () => {
    if (landed) {
      onDone();
      return;
    }
    const v = videoRef.current;
    if (v) {
      try {
        v.pause();
      } catch {
        // Synthetic/inactive pointers can throw — landing anyway is fine.
      }
    }
    setLanded(true);
  };

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center bg-black cursor-pointer"
      onClick={advance}
    >
      <video
        ref={videoRef}
        src="/intro/happy-intro.mp4"
        className="max-h-full max-w-full"
        autoPlay
        muted
        playsInline
        onEnded={() => setLanded(true)}
        onError={() => setLanded(true)}
      />
      {landed && (
        <div className="absolute inset-x-0 bottom-8 flex flex-col items-center gap-1 animate-bounce">
          <span className="text-5xl drop-shadow-[0_0_18px_rgba(251,191,36,0.85)]">🎁</span>
          <span className="text-2xl sm:text-3xl font-black tracking-widest text-amber-200 drop-shadow-[0_0_14px_rgba(251,191,36,0.9)]">
            {t("Present")}
          </span>
        </div>
      )}
    </div>
  );
};
