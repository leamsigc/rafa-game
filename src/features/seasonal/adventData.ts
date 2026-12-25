/** Persistent state + rewards for Happy's Advent calendar. */

const STORAGE_KEY = "doghouse_advent_v1";

interface AdventSave {
  year: number;
  opened: number[];
}

export interface AdventReward {
  coins: number;
  xp: number;
  treatId: string | null;
  treatCount: number;
  surprise: string;
  /** A full outfit unlocked by this door (e.g. the Santa suit on the 24th). */
  outfitId?: string;
  /** A wearable accessory unlocked by this door. */
  accessoryId?: string;
  /** Pretty name + icon for the reveal card. */
  itemName?: string;
  itemIcon?: string;
}

export function readAdvent(): AdventSave {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { year: new Date().getFullYear(), opened: [] };
    const parsed = JSON.parse(raw) as Partial<AdventSave>;
    const year = new Date().getFullYear();
    return {
      year: parsed.year === year ? year : year,
      opened: Array.isArray(parsed.opened) ? parsed.opened.filter((d) => d >= 1 && d <= 25) : [],
    };
  } catch {
    return { year: new Date().getFullYear(), opened: [] };
  }
}

function writeAdvent(save: AdventSave) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
}

/** The Advent calendar runs December 1st – December 25th — no doors outside that window. */
export function availableAdventDay(date: Date = new Date()): number {
  const m = date.getMonth();
  const d = date.getDate();
  if (m !== 11 || d > 25) return 0;
  return Math.min(25, d);
}

export function isFestivePeriod(date: Date = new Date()): boolean {
  return availableAdventDay(date) > 0;
}

/** One special wearable behind each door — the 24th is the full Santa suit, the 25th a Christmas Day coin box. */
const ADVENT_GIFTS: Record<number, { outfitId?: string; accessoryId?: string; name: string; icon: string }> = {
  1: { accessoryId: "bell", name: "Golden Jingle Bell", icon: "🔔" },
  2: { accessoryId: "bowtie", name: "Crimson Bowtie", icon: "🎀" },
  3: { accessoryId: "scarf", name: "Cozy Winter Scarf", icon: "🧣" },
  4: { accessoryId: "sunglasses", name: "Cool Shades", icon: "🕶️" },
  5: { accessoryId: "tophat", name: "Aristocrat Top Hat", icon: "🎩" },
  6: { outfitId: "sweater", name: "Forest Knit Sweater", icon: "🧶" },
  7: { accessoryId: "bell", name: "Golden Jingle Bell", icon: "🔔" },
  8: { accessoryId: "bowtie", name: "Crimson Bowtie", icon: "🎀" },
  9: { accessoryId: "scarf", name: "Cozy Winter Scarf", icon: "🧣" },
  10: { accessoryId: "crown", name: "Royal Golden Crown", icon: "👑" },
  11: { outfitId: "sweater", name: "Forest Knit Sweater", icon: "🧶" },
  12: { accessoryId: "sunglasses", name: "Cool Shades", icon: "🕶️" },
  13: { accessoryId: "tophat", name: "Aristocrat Top Hat", icon: "🎩" },
  14: { accessoryId: "bell", name: "Golden Jingle Bell", icon: "🔔" },
  15: { accessoryId: "scarf", name: "Cozy Winter Scarf", icon: "🧣" },
  16: { outfitId: "superhero", name: "Superhero Cape", icon: "🦸" },
  17: { accessoryId: "bowtie", name: "Crimson Bowtie", icon: "🎀" },
  18: { accessoryId: "sunglasses", name: "Cool Shades", icon: "🕶️" },
  19: { accessoryId: "tophat", name: "Aristocrat Top Hat", icon: "🎩" },
  20: { accessoryId: "crown", name: "Royal Golden Crown", icon: "👑" },
  21: { accessoryId: "bell", name: "Golden Jingle Bell", icon: "🔔" },
  22: { accessoryId: "scarf", name: "Cozy Winter Scarf", icon: "🧣" },
  23: { outfitId: "superhero", name: "Superhero Cape", icon: "🦸" },
  24: { outfitId: "santasuit", name: "Complete Santa Outfit", icon: "🎅" },
  25: { name: "Christmas Day Gift Box", icon: "🎁" },
};

/** Exactly one reward per door, calculated from the day number. */
export function rewardForDay(day: number): AdventReward {
  const gift = ADVENT_GIFTS[day];
  return {
    coins: day === 25 ? 500 : 0,
    xp: 5 + day,
    treatId: null,
    treatCount: 0,
    surprise: day === 24
      ? "Christmas Eve! A complete Santa outfit is yours! 🎅"
      : day === 25
        ? "Merry Christmas Day! A gift box of 500 coins is yours! 🎁"
        : `A special gift: ${gift?.name ?? "a festive surprise"}!`,
    outfitId: gift?.outfitId,
    accessoryId: gift?.accessoryId,
    itemName: gift?.name,
    itemIcon: gift?.icon,
  };
}

/**
 * Open a door once. Returns null if the door is locked or already opened.
 * `preview` allows trying the calendar outside the season (still one-time).
 */
export function openAdventDoor(day: number, preview = false): AdventReward | null {
  if (!Number.isInteger(day) || day < 1 || day > 25) return null;
  const save = readAdvent();
  if (save.opened.includes(day)) return null;
  if (!preview && day > availableAdventDay()) return null;
  save.opened = [...save.opened, day].sort((a, b) => a - b);
  writeAdvent(save);
  return rewardForDay(day);
}
