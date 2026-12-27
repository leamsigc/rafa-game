import React, { useEffect, useRef } from "react";

interface NewYearFinaleCreditsProps {
  active: boolean;
  onDone: () => void;
}

/**
 * The end-credits reel: after the fireworks finale the friend's thank-you
 * video plays over black — a touch slower than normal, like a real ending
 * reel — while the finale song carries on underneath. Click to skip.
 */
export const NewYearFinaleCredits: React.FC<NewYearFinaleCreditsProps> = ({
  active,
  onDone,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const doneRef = useRef(false);

  useEffect(() => {
    if (!active) return;
    doneRef.current = false;
    const finish = () => {
      if (doneRef.current) return;
      doneRef.current = true;
      onDone();
    };
    const v = videoRef.current;
    if (v) {
      v.playbackRate = 0.85; // a little slower, like a real ending reel
      v.play().catch(finish);
    }
    // Failsafe: if the reel never reports "ended", hand the park back anyway.
    const failsafe = window.setTimeout(finish, 22000);
    return () => window.clearTimeout(failsafe);
  }, [active, onDone]);

  if (!active) return null;
  const skip = () => {
    const v = videoRef.current;
    try {
      v?.pause();
    } catch {
      // Synthetic pointers can throw — finishing anyway is fine.
    }
    if (!doneRef.current) {
      doneRef.current = true;
      onDone();
    }
  };
  return (
    <div
      className="fixed inset-0 z-[150] flex cursor-pointer items-center justify-center bg-black animate-in fade-in duration-700"
      onClick={skip}
      title="Skip credits"
    >
      <video
        ref={videoRef}
        src="/credits/newyear-credits.mp4"
        className="max-h-full max-w-full"
        autoPlay
        muted
        playsInline
        onLoadedMetadata={(e) => {
          e.currentTarget.playbackRate = 0.85;
        }}
        onEnded={skip}
        onError={skip}
      />
    </div>
  );
};
