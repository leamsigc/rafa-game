/**
 * December hearth table: four torches, one lightable per Sunday.
 * Each torch pays 25 coins; lighting the fourth pays a bonus 100.
 */

const STORAGE_KEY = "doghouse_xmas_table_v1";
export const TORCH_COINS = 25;
export const FOURTH_TORCH_BONUS = 100;
export const TOTAL_TORCHES = 4;

interface TableState {
  /** Calendar year this advent table belongs to. */
  year: number;
  /** Dates (YYYY-MM-DD) on which a torch was lit. */
  lit: string[];
}

function dateKey(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function load(): TableState {
  const year = new Date().getFullYear();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<TableState>;
      if (p.year === year && Array.isArray(p.lit)) {
        return { year, lit: p.lit.filter((s): s is string => typeof s === "string") };
      }
    }
  } catch {
    /* ignore */
  }
  return { year, lit: [] };
}

function save(s: TableState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
  } catch {
    /* ignore */
  }
}

/** The table and wreath only exist in December. */
export function isDecember(): boolean {
  return new Date().getMonth() === 11;
}

export function getChristmasTableState() {
  const s = load();
  const today = dateKey();
  const isSunday = new Date().getDay() === 0;
  return {
    litCount: Math.min(s.lit.length, TOTAL_TORCHES),
    litDates: s.lit,
    canLight: isDecember() && isSunday && s.lit.length < TOTAL_TORCHES && !s.lit.includes(today),
    isSunday,
  };
}

/** Light one torch. Returns null when it isn't available. */
export function lightChristmasTorch(): { coins: number; litCount: number; bonus: boolean } | null {
  if (!getChristmasTableState().canLight) return null;
  const s = load();
  s.lit.push(dateKey());
  save(s);
  const litCount = Math.min(s.lit.length, TOTAL_TORCHES);
  const bonus = litCount === TOTAL_TORCHES;
  return { coins: TORCH_COINS + (bonus ? FOURTH_TORCH_BONUS : 0), litCount, bonus };
}
