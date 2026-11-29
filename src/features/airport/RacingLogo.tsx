import React from "react";

interface RacingLogoProps {
  size?: number;
  compact?: boolean;
}

/** The Happy's Racing Car brand mark: a paw on a checkered racing flag. */
export const RacingLogo: React.FC<RacingLogoProps> = ({ size = 48, compact = false }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" aria-label="Happy's Racing Car logo">
    <defs>
      <linearGradient id="hrc-bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#22d3ee" />
        <stop offset="100%" stopColor="#7c3aed" />
      </linearGradient>
    </defs>
    <rect x="2" y="2" width="60" height="60" rx="16" fill="url(#hrc-bg)" stroke="#facc15" strokeWidth="2.5" />
    {/* checkered flag */}
    <g transform="translate(9 12)">
      {[0, 1, 2, 3].map((r) =>
        [0, 1, 2].map((c) => (
          <rect
            key={`${r}-${c}`}
            x={c * 8}
            y={r * 8}
            width={8}
            height={8}
            fill={(r + c) % 2 ? "#0b1220" : "#ffffff"}
          />
        ))
      )}
      <rect x={-1.5} y={-2} width={2.5} height={36} rx={1} fill="#facc15" />
    </g>
    {/* paw print */}
    <g transform="translate(38 33)" fill="#facc15">
      <ellipse cx="0" cy="6" rx="7" ry="5.5" />
      <ellipse cx="-7" cy="-3" rx="2.6" ry="3.4" transform="rotate(-20 -7 -3)" />
      <ellipse cx="0" cy="-6" rx="2.6" ry="3.4" />
      <ellipse cx="7" cy="-3" rx="2.6" ry="3.4" transform="rotate(20 7 -3)" />
    </g>
    {!compact && (
      <text x="32" y="59" textAnchor="middle" fontSize="7" fontWeight="900" fill="#ffffff">
        HAPPY'S RACING CAR
      </text>
    )}
  </svg>
);
