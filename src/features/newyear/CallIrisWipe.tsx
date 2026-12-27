import React, { useEffect, useRef } from "react";

interface CallIrisWipeProps {
  /** "shrink": the scene closes inside a shrinking circle until all is black.
   *  "open": the circle grows back to reveal the scene. */
  mode: "shrink" | "open";
  durationMs?: number;
  onDone?: () => void;
}

/**
 * Old-cartoon iris wipe: a black overlay with a round window onto the live
 * scene. The window shrinks to nothing (everything black) or opens to
 * reveal. Used as the stage transition when a called friend trots into
 * the park.
 */
export const CallIrisWipe: React.FC<CallIrisWipeProps> = ({
  mode,
  durationMs = 1300,
  onDone,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const firedRef = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    firedRef.current = false;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const resize = () => {
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
    };
    resize();
    window.addEventListener("resize", resize);

    let raf = 0;
    const start = performance.now();
    const frame = (now: number) => {
      const w = canvas.width;
      const h = canvas.height;
      const k = Math.min(1, (now - start) / durationMs);
      const eased = k * k * (3 - 2 * k); // smoothstep
      // Radius: shrink = full → 0, open = 0 → full (corner distance + margin).
      const maxR = (Math.hypot(w, h) / 2) * 1.05;
      const r = mode === "shrink" ? maxR * (1 - eased) : maxR * eased;

      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, w, h);
      if (r > 0.5) {
        ctx.globalCompositeOperation = "destination-out";
        ctx.beginPath();
        ctx.arc(w / 2, h / 2, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalCompositeOperation = "source-over";
      }

      if (k < 1) {
        raf = requestAnimationFrame(frame);
      } else if (!firedRef.current) {
        firedRef.current = true;
        onDone?.();
      }
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, durationMs]);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-[100] h-full w-full"
      aria-hidden
    />
  );
};