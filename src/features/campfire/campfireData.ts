/**
 * Campfire streak — one lit fire per day you play with Happy.
 * The fire starts as cold sticks; the first completed activity lights it,
 * and every consecutive day you play makes it burn hotter.
 */

const STORAGE_KEY = "doghouse_campfire_v1";

/** One-time coin payouts for reaching a streak day. */
export const CAMPFIRE_MILESTONES: Record<number, number> = {
  3: 100,
  30: 500,
  365: 1_000_000,
};

export interface CampfireState {
  /** Last calendar day an activity was completed (YYYY-MM-DD). */
  date: string;
  /** Consecutive days with at least one completed activity. */
  streak: number;
  /** Milestone days that have already paid out. */
  claimed: number[];
  /** Activities completed today — makes the flames a little livelier. */
  todayActivities: number;
  /** Whether Happy has ever lit the fire. */
  lit: boolean;
}

function dateKey(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function yesterdayKey(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return dateKey(d);
}

function empty(): CampfireState {
  return { date: "", streak: 0, claimed: [], todayActivities: 0, lit: false };
}

export function getCampfireState(): CampfireState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return empty();
    const p = JSON.parse(raw) as Partial<CampfireState>;
    return {
      date: typeof p.date === "string" ? p.date : "",
      streak: typeof p.streak === "number" ? p.streak : 0,
      claimed: Array.isArray(p.claimed) ? p.claimed.filter((n) => typeof n === "number") : [],
      todayActivities: typeof p.todayActivities === "number" ? p.todayActivities : 0,
      lit: Boolean(p.lit),
    };
  } catch {
    return empty();
  }
}

function save(s: CampfireState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
  } catch {
    /* storage disabled — the streak still works for this session */
  }
}

export interface CampfireActivityResult {
  state: CampfireState;
  /** First activity ever — the sticks are about to catch fire. */
  justLit: boolean;
  /** This was the first activity on a new (possibly consecutive) day. */
  newDay: boolean;
  reward: { coins: number; day: number } | null;
}

/** Call after ANY completed activity with Happy. Safe to call many times a day. */
export function registerCampfireActivity(): CampfireActivityResult {
  const s = getCampfireState();
  const today = dateKey();
  let newDay = false;

  if (s.date !== today) {
    newDay = true;
    s.streak = s.date === yesterdayKey() ? s.streak + 1 : 1;
    s.date = today;
    s.todayActivities = 0;
  }

  const justLit = !s.lit;
  s.todayActivities += 1;
  s.lit = true;

  let reward: CampfireActivityResult["reward"] = null;
  const bonus = CAMPFIRE_MILESTONES[s.streak];
  if (bonus && !s.claimed.includes(s.streak)) {
    s.claimed.push(s.streak);
    reward = { coins: bonus, day: s.streak };
  }

  save(s);
  return { state: s, justLit, newDay, reward };
}

/** 0..1 — drives flame height, colour and particle count in the 3D scene. */
export function campfireHeat(s: CampfireState): number {
  if (!s.lit) return 0;
  return Math.min(1, 0.28 + Math.min(s.streak, 30) / 30 * 0.52 + Math.min(s.todayActivities, 5) * 0.04);
}

export const CAMPFIRE_FIRST_LIGHT_LINE =
  "Oh, the fire lit up! Every time you play, your streak goes longer — and the longer your streak is, the hotter the fire is!";
