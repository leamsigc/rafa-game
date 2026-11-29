import React, { useEffect, useRef, useState } from "react";
import { getCardArt } from "./cardArt";
import type { HappyCard } from "./cardCatalog";

interface HappyCardArtProps {
  card: HappyCard;
  className?: string;
  /** Preload immediately instead of waiting for the card to scroll into view. */
  eager?: boolean;
}

/**
 * Lazily renders a card's 3D scene. Art is only generated when the tile is
 * close to the viewport, then cached by the shared renderer.
 */
export const HappyCardArt: React.FC<HappyCardArtProps> = ({ card, className = "", eager = false }) => {
  const hostRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(eager);
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    if (eager || visible) return;
    const host = hostRef.current;
    if (!host) return;
    if (typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "260px" }
    );
    observer.observe(host);
    return () => observer.disconnect();
  }, [eager, visible]);

  useEffect(() => {
    if (!visible) return;
    let alive = true;
    getCardArt(card)
      .then((url) => {
        if (alive) setSrc(url);
      })
      .catch(() => {
        // WebGL unavailable — the gradient placeholder stays.
      });
    return () => {
      alive = false;
    };
  }, [card, visible]);

  return (
    <div ref={hostRef} className={`relative overflow-hidden ${className}`}>
      {src ? (
        <img
          src={src}
          alt={card.name}
          draggable={false}
          loading="lazy"
          className="h-full w-full object-cover"
        />
      ) : (
        <div className="h-full w-full animate-pulse bg-gradient-to-br from-[#c7d2fe] via-[#fbcfe8] to-[#fde68a]" />
      )}
    </div>
  );
};
