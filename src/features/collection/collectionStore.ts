import {
  CLASSIC_CARDS,
  HAPPY_CARDS,
  SPARKLY_CARDS,
  cardById,
  type HappyCard,
} from "./cardCatalog";

/**
 * Happy Collection persistence.
 *
 * Everything is stored locally in the browser (the game has no card backend),
 * which is exactly what makes the QR trades useful: two devices exchange the
 * card payloads directly.
 */

export const PACK_INTERVAL_MS = 60 * 60 * 1000;
export const PACK_SIZE = 3;
export const MAX_PACKS = 3;
export const SPARKLY_CHANCE = 0.07;

// Merged card-game economy: free daily pack, coin booster, grand prize.
export const DAILY_PACK_SIZE = 3;
export const DAILY_SPARKLY_CHANCE = 0.07;
export const BOOSTER_PACK_SIZE = 5;
export const BOOSTER_PRICE = 500;
export const BOOSTER_SPARKLY_CHANCE = 0.15;
export const COMPLETION_REWARD = 10000;

const STORAGE_KEY = "happy_collection_v1";
const EVENT_NAME = "happy-collection-change";

export interface PendingOffer {
  nonce: string;
  cardId: number;
  wantId: number | null;
  fromName: string;
  createdAt: number;
}

export interface CollectionState {
  counts: Record<string, number>;
  packs: number;
  lastPackAt: number;
  openedPacks: number;
  tradesDone: number;
  pendingOffer: PendingOffer | null;
  /** local YYYY-MM-DD of the last daily free pack claim ("" = never) */
  dailyClaimDay: string;
  /** the 10,000-coin completion prize was claimed */
  completionClaimed: boolean;
  wins: number;
  losses: number;
}

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof localStorage !== "undefined";
}

function makeDefaultState(now: number): CollectionState {
  return {
    counts: {},
    // A starter pack so the first visit is immediately rewarding.
    packs: 1,
    lastPackAt: now,
    openedPacks: 0,
    tradesDone: 0,
    pendingOffer: null,
    dailyClaimDay: "",
    completionClaimed: false,
    wins: 0,
    losses: 0,
  };
}

function normalize(raw: unknown): CollectionState | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Partial<CollectionState>;
  const counts: Record<string, number> = {};
  if (obj.counts && typeof obj.counts === "object") {
    Object.entries(obj.counts).forEach(([key, value]) => {
      const id = Number(key);
      const n = Number(value);
      if (Number.isInteger(id) && id >= 1 && id <= 100 && Number.isFinite(n) && n > 0) {
        counts[String(id)] = Math.floor(n);
      }
    });
  }
  const pending = obj.pendingOffer;
  return {
    counts,
    packs: Math.max(0, Math.floor(Number(obj.packs) || 0)),
    lastPackAt: Number(obj.lastPackAt) || 0,
    openedPacks: Math.max(0, Math.floor(Number(obj.openedPacks) || 0)),
    tradesDone: Math.max(0, Math.floor(Number(obj.tradesDone) || 0)),
    dailyClaimDay: typeof obj.dailyClaimDay === "string" ? obj.dailyClaimDay : "",
    completionClaimed: obj.completionClaimed === true,
    wins: Math.max(0, Math.floor(Number(obj.wins) || 0)),
    losses: Math.max(0, Math.floor(Number(obj.losses) || 0)),
    pendingOffer:
      pending &&
      Number.isInteger(pending.cardId) &&
      Number.isInteger(pending.createdAt) &&
      typeof pending.nonce === "string" &&
      pending.nonce.length >= 6
        ? {
            nonce: pending.nonce,
            cardId: pending.cardId,
            wantId: Number.isInteger(pending.wantId) ? pending.wantId : null,
            fromName: String(pending.fromName || "").slice(0, 24),
            createdAt: pending.createdAt,
          }
        : null,
  };
}

function readState(now: number): CollectionState {
  if (!isBrowser()) return makeDefaultState(now);
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return makeDefaultState(now);
    return normalize(JSON.parse(raw)) ?? makeDefaultState(now);
  } catch {
    return makeDefaultState(now);
  }
}

function writeState(state: CollectionState) {
  if (!isBrowser()) return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage may be full or blocked — keep the in-memory state usable.
  }
  window.dispatchEvent(new CustomEvent(EVENT_NAME));
}

/** Accrues one pack per elapsed hour (the bank caps at MAX_PACKS). */
function applyClock(input: CollectionState, now: number): { state: CollectionState; changed: boolean } {
  const state: CollectionState = { ...input, counts: { ...input.counts } };
  let changed = false;

  if (!Number.isFinite(state.lastPackAt) || state.lastPackAt <= 0) {
    state.lastPackAt = now;
    state.packs = Math.max(1, state.packs);
    changed = true;
  }

  const elapsed = now - state.lastPackAt;
  if (elapsed >= PACK_INTERVAL_MS) {
    const due = Math.floor(elapsed / PACK_INTERVAL_MS);
    const nextPacks = Math.min(MAX_PACKS, state.packs + due);
    if (nextPacks !== state.packs) changed = true;
    state.packs = nextPacks;
    state.lastPackAt += due * PACK_INTERVAL_MS;
    changed = true;
  }

  return { state, changed };
}

export function getCollectionState(): CollectionState {
  const now = Date.now();
  const { state, changed } = applyClock(readState(now), now);
  if (changed) writeState(state);
  return state;
}

/** Applies elapsed hours and persists. Called by the modal's timer. */
export function refreshCollectionPacks(): CollectionState {
  const now = Date.now();
  const { state, changed } = applyClock(readState(now), now);
  if (changed) {
    writeState(state);
    return state;
  }
  return state;
}

export function subscribeCollection(cb: () => void): () => void {
  if (!isBrowser()) return () => undefined;
  const handler = () => cb();
  window.addEventListener(EVENT_NAME, handler);
  const storageHandler = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) cb();
  };
  window.addEventListener("storage", storageHandler);
  return () => {
    window.removeEventListener(EVENT_NAME, handler);
    window.removeEventListener("storage", storageHandler);
  };
}

export function getCount(state: CollectionState, cardId: number): number {
  return state.counts[String(cardId)] || 0;
}

export function getOwnedIds(state: CollectionState): number[] {
  return Object.entries(state.counts)
    .filter(([, n]) => n > 0)
    .map(([id]) => Number(id))
    .filter((id) => Number.isInteger(id));
}

export function getDuplicateIds(state: CollectionState): number[] {
  return Object.entries(state.counts)
    .filter(([, n]) => n >= 2)
    .map(([id]) => Number(id));
}

export function getDuplicateCards(state: CollectionState): HappyCard[] {
  return getDuplicateIds(state)
    .map((id) => cardById(id))
    .filter((card): card is HappyCard => !!card);
}

export function getOwnedCards(state: CollectionState): HappyCard[] {
  return getOwnedIds(state)
    .map((id) => cardById(id))
    .filter((card): card is HappyCard => !!card);
}

export function nextPackAt(state: CollectionState): number {
  return state.lastPackAt + PACK_INTERVAL_MS;
}

function randomNonce(): string {
  try {
    const bytes = new Uint8Array(9);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(36).padStart(2, "0")).join("").slice(0, 14);
  } catch {
    return Math.random().toString(36).slice(2, 16);
  }
}

function pickRandom<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

function drawOne(
  state: CollectionState,
  used: Set<number>,
  forceNew: boolean,
  sparklyChance: number = SPARKLY_CHANCE
): HappyCard {
  const owned = (card: HappyCard) => getCount(state, card.id) > 0;
  const available = HAPPY_CARDS.filter((card) => !used.has(card.id));
  const fresh = available.filter((card) => !owned(card));

  if (forceNew && fresh.length > 0) {
    return pickRandom(fresh);
  }

  const wantSparkly = Math.random() < sparklyChance;
  const pool = (wantSparkly ? SPARKLY_CARDS : CLASSIC_CARDS).filter(
    (card) => !used.has(card.id)
  );
  if (pool.length > 0) return pickRandom(pool);
  return pickRandom(available.length > 0 ? available : HAPPY_CARDS);
}

/**
 * Opens one pack. The first card is guaranteed to be a card the player does not
 * own yet (when the collection is incomplete), the other two can duplicate —
 * duplicates are the currency of the trading system.
 */
export function openPack(): { cards: HappyCard[]; newIds: number[] } | null {
  const now = Date.now();
  const { state } = applyClock(readState(now), now);
  if (state.packs <= 0) return null;

  const counts = { ...state.counts };
  const used = new Set<number>();
  const drawn: HappyCard[] = [];
  const newIds: number[] = [];

  for (let i = 0; i < PACK_SIZE; i++) {
    const alreadyOwned = getOwnedIds({ ...state, counts }).length;
    const forceNew = i === 0 && alreadyOwned < HAPPY_CARDS.length;
    const card = drawOne({ ...state, counts }, used, forceNew);
    used.add(card.id);
    drawn.push(card);
    if (!counts[String(card.id)]) newIds.push(card.id);
    counts[String(card.id)] = (counts[String(card.id)] || 0) + 1;
  }

  const next: CollectionState = {
    ...state,
    counts,
    packs: state.packs - 1,
    openedPacks: state.openedPacks + 1,
  };
  writeState(next);
  return { cards: drawn, newIds };
}

// ── Merged card-game packs: daily free + coin booster ─────────────────────

/** Local YYYY-MM-DD key used for the once-per-day free pack. */
export function todayKey(): string {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

export function canClaimDaily(state: CollectionState): boolean {
  return state.dailyClaimDay !== todayKey();
}

/**
 * Shared draw: `size` cards, the first guaranteed new while the collection is
 * incomplete, sparkly rolls at `sparklyChance`.
 */
function drawPackCards(
  state: CollectionState,
  size: number,
  sparklyChance: number
): { cards: HappyCard[]; newIds: number[]; counts: Record<string, number> } {
  const counts = { ...state.counts };
  const used = new Set<number>();
  const drawn: HappyCard[] = [];
  const newIds: number[] = [];

  for (let i = 0; i < size; i++) {
    const alreadyOwned = Object.values(counts).filter((n) => n > 0).length;
    const forceNew = i === 0 && alreadyOwned < HAPPY_CARDS.length;
    const card = drawOne({ ...state, counts }, used, forceNew, sparklyChance);
    used.add(card.id);
    drawn.push(card);
    if (!counts[String(card.id)]) newIds.push(card.id);
    counts[String(card.id)] = (counts[String(card.id)] || 0) + 1;
  }
  return { cards: drawn, newIds, counts };
}

/** Claim the once-per-day free pack. Returns null when already claimed today. */
export function claimDailyPack(): { cards: HappyCard[]; newIds: number[] } | null {
  const now = Date.now();
  const { state } = applyClock(readState(now), now);
  if (!canClaimDaily(state)) return null;

  const { cards, newIds, counts } = drawPackCards(state, DAILY_PACK_SIZE, DAILY_SPARKLY_CHANCE);
  writeState({ ...state, counts, dailyClaimDay: todayKey(), openedPacks: state.openedPacks + 1 });
  return { cards, newIds };
}

/**
 * Grant one 500-coin booster pack. The caller spends the coins first (coin
 * balance lives in the app state, not here); this only validates the pack and
 * records the draw.
 */
export function grantBoosterPack(): { cards: HappyCard[]; newIds: number[] } {
  const now = Date.now();
  const { state } = applyClock(readState(now), now);
  const { cards, newIds, counts } = drawPackCards(state, BOOSTER_PACK_SIZE, BOOSTER_SPARKLY_CHANCE);
  writeState({ ...state, counts, openedPacks: state.openedPacks + 1 });
  return { cards, newIds };
}

// ── Completion prize + battle record ──────────────────────────────────────

export function isCollectionComplete(state: CollectionState): boolean {
  return getOwnedIds(state).length >= HAPPY_CARDS.length;
}

export function canClaimCompletion(state: CollectionState): boolean {
  return isCollectionComplete(state) && !state.completionClaimed;
}

export function canClaimCompletionNow(): boolean {
  return canClaimCompletion(getCollectionState());
}

/** Claim the 10,000-coin completion prize. Returns false when not eligible. */
export function markCompletionClaimed(): boolean {
  const now = Date.now();
  const { state } = applyClock(readState(now), now);
  if (!canClaimCompletion(state)) return false;
  writeState({ ...state, completionClaimed: true });
  return true;
}

export function recordBattle(won: boolean) {
  const now = Date.now();
  const { state } = applyClock(readState(now), now);
  writeState({
    ...state,
    wins: state.wins + (won ? 1 : 0),
    losses: state.losses + (won ? 0 : 1),
  });
}

/** Reserves a duplicate for a trade. The card is only removed on completion. */
export function createPendingOffer(
  cardId: number,
  wantId: number | null,
  fromName: string
): PendingOffer | null {
  const state = getCollectionState();
  if (getCount(state, cardId) < 2) return null;
  if (!cardById(cardId)) return null;

  const offer: PendingOffer = {
    nonce: randomNonce(),
    cardId,
    wantId: cardById(wantId) ? wantId : null,
    fromName: fromName.slice(0, 24),
    createdAt: Date.now(),
  };
  writeState({ ...state, pendingOffer: offer });
  return offer;
}

export function cancelPendingOffer() {
  const state = getCollectionState();
  if (!state.pendingOffer) return;
  writeState({ ...state, pendingOffer: null });
}

/**
 * Receiver side of a swap: bank the offered card and give away one duplicate.
 * `giveId` 0 means the receiver is accepting a gift and sends nothing back.
 */
export function applyFriendSwap(giveId: number, receiveId: number): boolean {
  const state = getCollectionState();
  const receive = cardById(receiveId);
  if (!receive) return false;

  const counts = { ...state.counts };
  if (giveId > 0) {
    if (getCount(state, giveId) < 2) return false;
    counts[String(giveId)] = (counts[String(giveId)] || 0) - 1;
    if (counts[String(giveId)] <= 0) delete counts[String(giveId)];
  }
  counts[String(receiveId)] = (counts[String(receiveId)] || 0) + 1;

  writeState({ ...state, counts, tradesDone: state.tradesDone + 1 });
  return true;
}

/**
 * Sender side: scan the friend's return QR to finish the swap. Removes one copy
 * of the offered duplicate and banks the returned card (0 = gift, no return).
 */
export function completePendingOffer(returnedCardId: number): {
  ok: boolean;
  offered?: HappyCard;
  returned?: HappyCard;
} {
  const state = getCollectionState();
  const pending = state.pendingOffer;
  if (!pending) return { ok: false };
  const offered = cardById(pending.cardId);
  if (!offered || getCount(state, pending.cardId) < 1) return { ok: false };

  const returned = returnedCardId > 0 ? cardById(returnedCardId) : undefined;
  if (returnedCardId > 0 && !returned) return { ok: false };

  const counts = { ...state.counts };
  counts[String(pending.cardId)] = (counts[String(pending.cardId)] || 0) - 1;
  if (counts[String(pending.cardId)] <= 0) delete counts[String(pending.cardId)];
  if (returned) {
    counts[String(returned.id)] = (counts[String(returned.id)] || 0) + 1;
  }

  writeState({
    ...state,
    counts,
    tradesDone: state.tradesDone + 1,
    pendingOffer: null,
  });
  return { ok: true, offered, returned };
}

/** Test/debug helper: add a copy without going through a pack. */
export function addCardCopy(cardId: number) {
  if (!cardById(cardId)) return;
  const state = getCollectionState();
  const counts = { ...state.counts };
  counts[String(cardId)] = (counts[String(cardId)] || 0) + 1;
  writeState({ ...state, counts });
}
