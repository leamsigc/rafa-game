import React, { useEffect, useRef } from "react";

interface NewYearFinaleCreditsProps {
  active: boolean;
  onDone: () => void;
  /** Played ~4x slower (default 0.27x) so the 10.9s reel lands with the
   *  last note of the 50.7s song. ParkScene computes the exact rate. */
  playbackRate?: number;
}

/**
 * The end-credits reel: after the sky fills with fireworks, the friend's
 * thank-you video plays very slowly over black — stretched to fit the
 * finale song — while the music carries on underneath. Click to skip.
 */
export const NewYearFinaleCredits: React.FC<NewYearFinaleCreditsProps> = ({
  active,
  onDone,
  playbackRate = 0.27,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const doneRef = useRef(false);

  useEffect(() => {
    if (!active) return;
    doneRef.current = false;
    const rate = Math.max(0.1, Math.min(0.5, playbackRate));
    const finish = () => {
      if (doneRef.current) return;
      doneRef.current = true;
      onDone();
    };
    const v = videoRef.current;
    if (v) {
      v.playbackRate = rate;
      v.play().catch(finish);
    }
    // Failsafe sized for the slowed reel, not normal speed — otherwise it
    // would cut the video off long before the music ends.
    const dur = v && Number.isFinite(v.duration) && v.duration > 0 ? v.duration : 10.933;
    const failsafe = window.setTimeout(finish, (dur / rate + 8) * 1000);
    return () => window.clearTimeout(failsafe);
  }, [active, onDone, playbackRate]);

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
      className="credits-fade-in fixed inset-0 z-[150] flex cursor-pointer items-center justify-center bg-black"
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
          e.currentTarget.playbackRate = Math.max(0.1, Math.min(0.5, playbackRate));
        }}
        onEnded={skip}
        onError={skip}
      />
    </div>
  );
};
