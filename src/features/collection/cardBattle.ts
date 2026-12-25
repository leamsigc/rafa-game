/**
 * Battle rules for the merged Happy Collection card game.
 *
 * Every one of the 100 Happy Cards can duel. Tiers derive deterministically
 * from the card itself, so a given card always has the same stats:
 *
 *   ✨ sparkly holo cards            → Legendary (80 HP)
 *   every 10th card (#010, #020, …)  → Epic (60 HP)
 *   every 5th card  (#005, #015, …)  → Rare (45 HP)
 *   everything else                  → Common (30 HP)
 *
 * Rarer cards have more HP and stronger attacks. Every card carries a reliable
 * basic attack (always lands, lighter damage) and a risky special (big damage,
 * can miss).
 */

import { HAPPY_CARDS, type HappyCard } from "./cardCatalog";

export type CardTier = "common" | "rare" | "epic" | "legendary";

export interface CardAttack {
  /** English t() key for the attack name. */
  nameKey: string;
  min: number;
  max: number;
  /** Chance the attack lands, 0..1 — basics always hit, specials can whiff. */
  accuracy: number;
}

export interface CardTierStyle {
  labelKey: string;
  /** Frame gradient (Tailwind classes). */
  frame: string;
  /** Chip / text accent. */
  chip: string;
  glow: string;
}

export const CARD_TIER: Record<CardTier, CardTierStyle> = {
  common: {
    labelKey: "Common",
    frame: "from-sky-300 via-sky-200 to-emerald-200",
    chip: "bg-sky-500/20 text-sky-100 border-sky-300/40",
    glow: "shadow-sky-400/30",
  },
  rare: {
    labelKey: "Rare",
    frame: "from-indigo-400 via-violet-300 to-sky-300",
    chip: "bg-indigo-500/20 text-indigo-100 border-indigo-300/40",
    glow: "shadow-indigo-400/40",
  },
  epic: {
    labelKey: "Epic",
    frame: "from-fuchsia-500 via-purple-400 to-violet-500",
    chip: "bg-fuchsia-500/20 text-fuchsia-100 border-fuchsia-300/40",
    glow: "shadow-fuchsia-500/50",
  },
  legendary: {
    labelKey: "Legendary",
    frame: "from-amber-300 via-yellow-400 to-orange-400",
    chip: "bg-amber-400/25 text-amber-100 border-amber-300/50",
    glow: "shadow-amber-400/60",
  },
};

export const TIER_ORDER: CardTier[] = ["common", "rare", "epic", "legendary"];

/** Battle stats per tier: HP plus the two attack bands. */
const TIER_STATS: Record<CardTier, { hp: number; basic: [number, number]; special: [number, number]; specialAcc: number }> = {
  common: { hp: 30, basic: [4, 6], special: [7, 10], specialAcc: 0.7 },
  rare: { hp: 45, basic: [6, 9], special: [10, 14], specialAcc: 0.7 },
  epic: { hp: 60, basic: [8, 12], special: [13, 18], specialAcc: 0.7 },
  legendary: { hp: 80, basic: [11, 15], special: [17, 23], specialAcc: 0.75 },
};

/** Deterministic tier: sparkly → legendary, every 10th → epic, every 5th → rare. */
export function tierForCard(card: HappyCard): CardTier {
  if (card.sparkly) return "legendary";
  if (card.id % 10 === 0) return "epic";
  if (card.id % 5 === 0) return "rare";
  return "common";
}

export interface CardBattleStats {
  tier: CardTier;
  hp: number;
  attacks: [CardAttack, CardAttack];
}

const statsCache = new Map<number, CardBattleStats>();

/** Battle stats for a card — stable across sessions, no randomness. */
export function cardBattleStats(card: HappyCard): CardBattleStats {
  const cached = statsCache.get(card.id);
  if (cached) return cached;
  const tier = tierForCard(card);
  const s = TIER_STATS[tier];
  const stats: CardBattleStats = {
    tier,
    hp: s.hp,
    attacks: [
      { nameKey: "Paw Swipe", min: s.basic[0], max: s.basic[1], accuracy: 1 },
      { nameKey: "Mega Zoomies", min: s.special[0], max: s.special[1], accuracy: s.specialAcc },
    ],
  };
  statsCache.set(card.id, stats);
  return stats;
}

export const BATTLE_CARD_COUNT = HAPPY_CARDS.length;