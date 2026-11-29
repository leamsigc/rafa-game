/**
 * Day Journal — tracks everything the player does with their dog today.
 * Powers the Voice Journal recap (Gemini summarizes these events) and
 * lifetime counters used by the Achievements system.
 */

import { translateText } from "../i18n/localeRegistry";

const JOURNAL_KEY = "doghouse_journal_v1";

export interface DayJournal {
  date: string; // YYYY-MM-DD
  counts: Record<string, number>;
  /** Short highlight strings, e.g. "Won Bone Rush with a 92 point score". */
  notable: string[];
}

export interface JournalStore {
  today: DayJournal;
  lifetime: Record<string, number>;
}

const DAY_KEYS = [
  "feeds",
  "fetches",
  "miniGames",
  "wins",
  "trainingSessions",
  "pets",
  "chatMessages",
  "tricksPerformed",
  "photosTaken",
  "journalListens",
  "secretCodes",
  "carRides",
  "sleeps",
  "supermarketTrips",
  "gymSessions",
  "digs",
] as const;

function todayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function emptyDay(): DayJournal {
  return { date: todayKey(), counts: {}, notable: [] };
}

function loadStore(): JournalStore {
  try {
    const raw = localStorage.getItem(JOURNAL_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as JournalStore;
      const today = parsed.today?.date === todayKey() ? parsed.today : emptyDay();
      return { today, lifetime: parsed.lifetime || {} };
    }
  } catch {
    // ignore corrupted data
  }
  return { today: emptyDay(), lifetime: {} };
}

let store: JournalStore = typeof window !== "undefined" ? loadStore() : { today: emptyDay(), lifetime: {} };

function save() {
  try {
    localStorage.setItem(JOURNAL_KEY, JSON.stringify(store));
  } catch {
    // ignore quota issues
  }
}

/** Log a counted day event (and a matching lifetime counter of the same name). */
export function logDayEvent(kind: (typeof DAY_KEYS)[number] | string, detail?: string) {
  if (store.today.date !== todayKey()) store.today = emptyDay();
  store.today.counts[kind] = (store.today.counts[kind] || 0) + 1;
  store.lifetime[kind] = (store.lifetime[kind] || 0) + 1;
  if (detail && store.today.notable.length < 20) {
    store.today.notable.push(detail);
  }
  save();
}

/** Bump a lifetime-only counter (e.g. lifetimeCoinsEarned, lifetimeXpEarned). */
export function bumpLifetime(key: string, amount: number) {
  store.lifetime[key] = (store.lifetime[key] || 0) + amount;
  save();
}

/** Keep a lifetime "high score" (e.g. best streak) — only rises. */
export function setLifetimeMax(key: string, value: number) {
  if (value > (store.lifetime[key] || 0)) {
    store.lifetime[key] = value;
    save();
  }
}

export function getLifetime(): Record<string, number> {
  return store.lifetime;
}

export function getToday(): DayJournal {
  if (store.today.date !== todayKey()) {
    store.today = emptyDay();
    save();
  }
  return store.today;
}

/** Human-readable digest of the day, shown next to the recap player. */
export function todaySummaryText(dogName: string, language = "en-US"): string {
  const t = (key: string, vars?: Record<string, string | number>) => translateText(language, key, vars);
  const day = getToday();
  const c = day.counts;
  const bits: string[] = [];
  if (c.feeds) bits.push(t("{n} treat(s) eaten", { n: c.feeds }));
  if (c.fetches) bits.push(t("{n} fetch ball(s) thrown", { n: c.fetches }));
  if (c.miniGames) bits.push(t("{n} mini-game(s) played", { n: c.miniGames }));
  if (c.trainingSessions) bits.push(t("{n} training session(s)", { n: c.trainingSessions }));
  if (c.pets) bits.push(t("{n} cuddle(s)", { n: c.pets }));
  if (c.chatMessages) bits.push(t("{n} chat message(s)", { n: c.chatMessages }));
  if (c.photosTaken) bits.push(t("{n} photo(s) taken", { n: c.photosTaken }));
  if (c.carRides) bits.push(t("{n} car ride(s)", { n: c.carRides }));
  if (c.sleeps) bits.push(t("{n} nap(s)", { n: c.sleeps }));
  if (!bits.length) return t("The day is still young — nothing logged yet. Play with {name} and come back tonight! 🐾", { name: dogName });
  return t("Today so far: {list}.", { list: bits.join(" • ") });
}

/** Structured payload for the Gemini journal endpoint. */
export function journalPayload() {
  const day = getToday();
  return {
    counts: day.counts,
    notable: day.notable,
  };
}
