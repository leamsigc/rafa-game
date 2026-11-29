import React, { useEffect, useState } from "react";
import {
  getCachedGardenSprite,
  getGardenSprite,
  type GardenSpriteId,
} from "./gardenSprites";

interface GardenSpriteProps {
  id: GardenSpriteId;
  className?: string;
  alt?: string;
}

/**
 * Shows a cached 3D item sprite. While it renders, a subtle neutral disc keeps
 * the cell from flashing; once ready the actual 3D object fades in.
 */
export const GardenSprite: React.FC<GardenSpriteProps> = ({ id, className = "", alt = "" }) => {
  const [src, setSrc] = useState<string | null>(() => getCachedGardenSprite(id) ?? null);

  useEffect(() => {
    const cached = getCachedGardenSprite(id);
    if (cached) {
      setSrc(cached);
      return;
    }
    let alive = true;
    setSrc(null);
    getGardenSprite(id)
      .then((url) => {
        if (alive) setSrc(url);
      })
      .catch(() => {
        // Keep the neutral placeholder if WebGL is unavailable.
      });
    return () => {
      alive = false;
    };
  }, [id]);

  if (!src) {
    return (
      <span
        aria-label={alt}
        className={`inline-block rounded-full bg-white/25 ${className}`}
        style={{ boxShadow: "inset 0 0 6px rgba(0,0,0,0.15)" }}
      />
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      draggable={false}
      className={`select-none object-contain ${className}`}
    />
  );
};
