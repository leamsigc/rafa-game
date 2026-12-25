import React, { useRef, useState } from "react";

/**
 * Floating thumb-stick for touch screens. Reports a normalised -1..1
 * vector through `onChange`; pushing the stick UP reports y = +1 so it
 * matches the keyboard convention (W / ArrowUp = forward = +1).
 */
export const TouchJoystick: React.FC<{
  onChange: (x: number, y: number) => void;
  className?: string;
}> = ({ onChange, className = "" }) => {
  const ref = useRef<HTMLDivElement>(null);
  const active = useRef(false);
  const [knob, setKnob] = useState({ x: 0, y: 0 });

  const update = (e: React.PointerEvent) => {
    const r = ref.current?.getBoundingClientRect();
    if (!r) return;
    let dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
    let dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
    const len = Math.hypot(dx, dy);
    if (len > 1) { dx /= len; dy /= len; }
    setKnob({ x: dx, y: dy });
    // The stick sits below the HUD: dragging UP (negative dy) must mean
    // "forward" (+1), exactly like holding W.
    onChange(dx, -dy);
  };

  const release = () => {
    active.current = false;
    setKnob({ x: 0, y: 0 });
    onChange(0, 0);
  };

  return (
    <div
      ref={ref}
      className={`relative w-28 h-28 rounded-full bg-black/40 border-2 border-white/40 backdrop-blur-sm touch-none select-none ${className}`}
      onPointerDown={(e) => {
        active.current = true;
        try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* synthetic pointer */ }
        update(e);
      }}
      onPointerMove={(e) => active.current && update(e)}
      onPointerUp={release}
      onPointerCancel={release}
      onLostPointerCapture={release}
    >
      {/* Positioning lives entirely in the inline transform below — Tailwind's
          translate utilities would compose with it and double the offset. */}
      <div
        className="absolute left-1/2 top-1/2 w-12 h-12 rounded-full bg-amber-300 border-2 border-white shadow-lg"
        style={{ transform: `translate(calc(-50% + ${knob.x * 34}px), calc(-50% + ${knob.y * 34}px))` }}
      />
    </div>
  );
};