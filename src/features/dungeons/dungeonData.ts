import type { DogBreed } from "../../types/pet";

/**
 * Happy & Dungeons — data definitions for the little turn-based crawl.
 * Kept in its own module so the mode can grow without touching the overworld.
 */

export type RoomTheme = "stone" | "moss" | "ice" | "lava" | "throne";

export interface DungeonEnemy {
  id: string;
  name: string;
  emoji: string;
  color: number;
  hex: string;
  maxHp: number;
  attack: number;
  coins: number;
  xp: number;
  boss?: boolean;
  /** Short line the enemy "says" when it appears. */
  taunt: string;
}

export interface DungeonFloor {
  theme: RoomTheme;
  name: string;
  rooms: number;
  enemies: DungeonEnemy[];
}

const e = (
  id: string,
  name: string,
  emoji: string,
  color: number,
  hex: string,
  maxHp: number,
  attack: number,
  coins: number,
  xp: number,
  taunt: string,
  boss = false
): DungeonEnemy => ({ id, name, emoji, color, hex, maxHp, attack, coins, xp, taunt, boss });

export const DUNGEON_FLOORS: DungeonFloor[] = [
  {
    theme: "stone",
    name: "The Forgotten Kennel",
    rooms: 3,
    enemies: [
      e("rat", "Cellar Rat", "🐀", 0x8d6e63, "#8d6e63", 14, 4, 6, 8, "Squeak! This is my bone."),
      e("bat", "Cave Bat", "🦇", 0x6b5b95, "#6b5b95", 12, 6, 8, 10, "Screech! The dark is mine."),
      e("slime", "Green Slime", "🟢", 0x66bb6a, "#66bb6a", 18, 4, 9, 11, "Gloop! You look tasty."),
    ],
  },
  {
    theme: "moss",
    name: "Mossy Catacombs",
    rooms: 3,
    enemies: [
      e("spider", "Cave Spider", "🕷️", 0x5d4037, "#5d4037", 20, 7, 12, 14, "I spin webs for guests... forever."),
      e("zombie", "Sleepy Zombie", "🧟", 0x7cb342, "#7cb342", 24, 6, 14, 16, "Braaains... or biscuits?"),
      e("mush", "Spore Cap", "🍄", 0xd81b60, "#d81b60", 22, 8, 15, 18, "A cloud of spores! Achoo!"),
    ],
  },
  {
    theme: "ice",
    name: "Frosty Hollow",
    rooms: 3,
    enemies: [
      e("wolf", "Ice Wolf", "🐺", 0x81d4fa, "#81d4fa", 26, 9, 18, 20, "Your fur won't keep you warm."),
      e("yet", "Frost Pup", "❄️", 0xb3e5fc, "#b3e5fc", 30, 8, 20, 22, "Brrrr! Let's play freeze tag!"),
      e("ghost", "Cold Ghost", "👻", 0xe1f5fe, "#e1f5fe", 24, 11, 22, 24, "Whooo dares disturb my nap?"),
    ],
  },
  {
    theme: "lava",
    name: "Ember Deep",
    rooms: 3,
    enemies: [
      e("lava", "Lava Lizard", "🦎", 0xff7043, "#ff7043", 32, 11, 26, 28, "It's getting hot in here."),
      e("imp", "Cinder Imp", "👹", 0xe53935, "#e53935", 30, 13, 28, 30, "I'll roast those treats!"),
      e("fire", "Fire Hound", "🔥", 0xffa726, "#ffa726", 34, 12, 30, 32, "Grr-owl! You smell like cookies."),
    ],
  },
  {
    theme: "throne",
    name: "The Bone Throne",
    rooms: 1,
    enemies: [
      e("king", "The Bone King", "👑", 0xffd54f, "#ffd54f", 60, 14, 90, 100, "A tiny crown for a goodest boy? Mine!", true),
    ],
  },
];

/** Floor colour palette used by the 3D room renderer. */
export const THEME_COLORS: Record<RoomTheme, { wall: number; floor: number; fog: number; light: number }> = {
  stone: { wall: 0x5d5f63, floor: 0x4a4c4f, fog: 0x10131a, light: 0xffb74d },
  moss: { wall: 0x4e5d45, floor: 0x3d4a35, fog: 0x0d160d, light: 0xaed581 },
  ice: { wall: 0x78909c, floor: 0x607d8b, fog: 0x101c26, light: 0x81d4fa },
  lava: { wall: 0x5d3429, floor: 0x4e2a20, fog: 0x1c0e0a, light: 0xff7043 },
  throne: { wall: 0x4a3f5c, floor: 0x3a3149, fog: 0x0f0a18, light: 0xffd54f },
};

/** Breed-tinted body colours so the little dungeon dog looks like Happy. */
export const BREED_COATS: Record<DogBreed, number> = {
  golden: 0xd99a4a,
  chocolate: 0x6d4c41,
  husky: 0x9e9e9e,
  dalmatian: 0xf5f5f5,
  corgi: 0xe08a3c,
};

/** How much max HP Happy gets per trainer level (gentle scaling). */
export function heroMaxHp(level: number): number {
  return 30 + Math.min(60, level * 3);
}

/** Damage range for one bark-bite, slightly scaled by level. */
export function heroDamage(level: number): [number, number] {
  const bonus = Math.min(8, Math.floor(level / 3));
  return [6 + bonus, 10 + bonus];
}
