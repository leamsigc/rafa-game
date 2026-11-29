import type { DogBreed } from "../../types/pet";

/** Every Happy Card carries the same motto — only the 3D dog scene changes. */
export const HAPPY_CARD_MOTTO = "Stay happy, keep wagging.";

export type CardTheme =
  | "meadow"
  | "beach"
  | "sunset"
  | "snow"
  | "space"
  | "candy"
  | "forest"
  | "city"
  | "rainbow"
  | "cozy";

export type CardPose =
  | "idle"
  | "sit"
  | "wave"
  | "beg"
  | "handshake"
  | "cuddle"
  | "howl"
  | "dance";

export interface HappyCard {
  id: number;
  name: string;
  breed: DogBreed;
  theme: CardTheme;
  variant: 0 | 1;
  pose: CardPose;
  collar: string;
  sparkly: boolean;
  motto: string;
}

export interface CardThemeStyle {
  label: string;
  /** Sky / backdrop colour used by the 3D renderer. */
  sky: number;
  /** Ground colour. */
  ground: number;
  /** Accent light and prop colour. */
  accent: number;
  /** Sparkle colour for the ten holo cards. */
  sparkle: number;
  /** Two display names, one per scene variant. */
  names: [string, string];
  /** Two collar colours, one per scene variant. */
  collars: [string, string];
}

export const THEME_STYLE: Record<CardTheme, CardThemeStyle> = {
  meadow: {
    label: "Sunny Meadow",
    sky: 0x9ed7f7,
    ground: 0x7cc05a,
    accent: 0xffd166,
    sparkle: 0xfff3b0,
    names: ["Sunny Meadow", "Clover Fields"],
    collars: ["#e11d48", "#2563eb"],
  },
  beach: {
    label: "Seaside",
    sky: 0x9ee8ff,
    ground: 0xf4dfa7,
    accent: 0x2ec4b6,
    sparkle: 0xfff6bf,
    names: ["Seaside", "Shell Shore"],
    collars: ["#0ea5e9", "#f97316"],
  },
  sunset: {
    label: "Golden Hour",
    sky: 0xf6a97c,
    ground: 0x9c5a3c,
    accent: 0xffd166,
    sparkle: 0xffe08a,
    names: ["Golden Hour", "Sunset Glow"],
    collars: ["#f59e0b", "#be123c"],
  },
  snow: {
    label: "Snow Day",
    sky: 0xcfe8f7,
    ground: 0xf3f8fc,
    accent: 0x4f86c6,
    sparkle: 0xffffff,
    names: ["Snow Day", "Frosty Paws"],
    collars: ["#38bdf8", "#ef4444"],
  },
  space: {
    label: "Star Voyage",
    sky: 0x1b1a3a,
    ground: 0x2d2a5e,
    accent: 0xa78bfa,
    sparkle: 0xffd6f6,
    names: ["Star Voyage", "Moon Pup"],
    collars: ["#a78bfa", "#f472b6"],
  },
  candy: {
    label: "Candy Cloud",
    sky: 0xffd6e8,
    ground: 0xffc2d6,
    accent: 0xff5d8f,
    sparkle: 0xfff0a8,
    names: ["Candy Cloud", "Sugar Rush"],
    collars: ["#ec4899", "#8b5cf6"],
  },
  forest: {
    label: "Fern Forest",
    sky: 0xa8d5ba,
    ground: 0x4e8a5e,
    accent: 0xf2c14e,
    sparkle: 0xd9f99d,
    names: ["Fern Forest", "Mossy Trail"],
    collars: ["#65a30d", "#f59e0b"],
  },
  city: {
    label: "City Stroll",
    sky: 0xb8c6d9,
    ground: 0x6b7a8f,
    accent: 0xffb703,
    sparkle: 0xffffff,
    names: ["City Stroll", "Sidewalk Star"],
    collars: ["#ef4444", "#0ea5e9"],
  },
  rainbow: {
    label: "Rainbow Road",
    sky: 0xbfe3ff,
    ground: 0x9be7c4,
    accent: 0xff7eb6,
    sparkle: 0xfff1a8,
    names: ["Rainbow Road", "Prism Park"],
    collars: ["#f43f5e", "#22c55e"],
  },
  cozy: {
    label: "Cozy Corner",
    sky: 0x6d4a3f,
    ground: 0x8a5a44,
    accent: 0xf4a261,
    sparkle: 0xffe8c2,
    names: ["Cozy Corner", "Lamplight Nap"],
    collars: ["#f97316", "#eab308"],
  },
};

export const BREED_LABEL: Record<DogBreed, string> = {
  golden: "Golden",
  chocolate: "Chocolate",
  husky: "Husky",
  dalmatian: "Dalmatian",
  corgi: "Corgi",
};

const BREEDS: DogBreed[] = ["golden", "chocolate", "husky", "dalmatian", "corgi"];
const THEME_ORDER: CardTheme[] = [
  "meadow",
  "beach",
  "sunset",
  "snow",
  "space",
  "candy",
  "forest",
  "city",
  "rainbow",
  "cozy",
];
const POSES: CardPose[] = ["sit", "idle", "handshake", "beg", "howl", "dance"];

/** The ten holo / sparkly cards — one gem hidden in every ten cards. */
export const SPARKLY_CARD_IDS = [4, 14, 24, 34, 44, 54, 64, 74, 84, 94] as const;
const SPARKLY_SET = new Set<number>(SPARKLY_CARD_IDS);

/**
 * Builds the 100-card catalog deterministically.
 *
 * Layout: 5 breeds × 10 themes × 2 scene variants. Each card therefore has a
 * unique dog breed + 3D backdrop + pose + collar combination, while every card
 * shares the same motto.
 */
function buildCatalog(): HappyCard[] {
  const cards: HappyCard[] = [];
  for (let i = 0; i < 100; i++) {
    const id = i + 1;
    const breed = BREEDS[Math.floor(i / 20)];
    const theme = THEME_ORDER[i % 10];
    const variant = (Math.floor((i % 20) / 10) as 0 | 1) ?? 0;
    const style = THEME_STYLE[theme];
    cards.push({
      id,
      name: `${style.names[variant]} ${BREED_LABEL[breed]}`,
      breed,
      theme,
      variant,
      pose: POSES[(i * 3 + 1) % POSES.length],
      collar: style.collars[variant],
      sparkly: SPARKLY_SET.has(id),
      motto: HAPPY_CARD_MOTTO,
    });
  }
  return cards;
}

export const HAPPY_CARDS: HappyCard[] = buildCatalog();
export const CARD_BY_ID: Record<number, HappyCard> = Object.fromEntries(
  HAPPY_CARDS.map((card) => [card.id, card])
);
export const SPARKLY_CARDS: HappyCard[] = HAPPY_CARDS.filter((card) => card.sparkly);
export const CLASSIC_CARDS: HappyCard[] = HAPPY_CARDS.filter((card) => !card.sparkly);

export function cardById(id: number | null | undefined): HappyCard | undefined {
  if (typeof id !== "number") return undefined;
  return CARD_BY_ID[id];
}

/** Stable "#001" style number for card faces. */
export function cardNumber(id: number): string {
  return `#${String(id).padStart(3, "0")}`;
}
