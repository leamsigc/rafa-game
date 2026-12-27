/**
 * Persistence for the New Year countdown week (Dec 27–31).
 *
 * Deliberately tiny: only whether the invite prompt has been shown. Which
 * friends are in the park is SESSION state — close or reload the tab and the
 * visitors are gone, exactly like real guests who had to head home.
 */
import type { DogBreed } from "../../types/pet";

const NY_KEY = "happy_newyear_v1";

export interface NyState {
  /** The "want to invite friends?" prompt has been shown once. */
  promptShown: boolean;
}

export interface NyFriend {
  id: string;
  name: string;
  number: string;
  emoji: string;
  /** 3D identity for when the friend trots into the park. */
  breed: DogBreed;
  collar: string;
  /** What the friend says when they pick up. */
  reply: string;
}

/** The whole pack Happy can ring up from the hallway phone. */
export const NY_FRIENDS: NyFriend[] = [
  {
    id: "bella",
    name: "Bella",
    number: "555-PUP-1234",
    emoji: "🐕",
    breed: "husky",
    collar: "#0ea5e9",
    reply: "Woof! I'm grabbing treats and heading over! 🎉",
  },
  {
    id: "max",
    name: "Max",
    number: "555-BOW-5678",
    emoji: "🐶",
    breed: "chocolate",
    collar: "#f97316",
    reply: "Best New Year's ever — on my way!! 🎆",
  },
  {
    id: "coco",
    name: "Coco",
    number: "555-ZOOM-9012",
    emoji: "🦮",
    breed: "dalmatian",
    collar: "#a855f7",
    reply: "I'll bring the confetti! See you at midnight! 🕛",
  },
  {
    id: "rocky",
    name: "Rocky",
    number: "555-BOOP-3456",
    emoji: "🐕‍🦺",
    breed: "corgi",
    collar: "#22c55e",
    reply: "My tail hasn't stopped wagging since you called! 🎊",
  },
];

export function loadNyState(): NyState {
  try {
    const raw = localStorage.getItem(NY_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<NyState>;
      return {
        promptShown: !!parsed.promptShown,
      };
    }
  } catch {
    // ignore corrupted data
  }
  return { promptShown: false };
}

function saveNyState(state: NyState) {
  try {
    localStorage.setItem(NY_KEY, JSON.stringify(state));
  } catch {
    // ignore quota issues
  }
}

/** Remember that Happy's invite prompt has been shown (never nag twice). */
export function markNyPromptShown() {
  const state = loadNyState();
  state.promptShown = true;
  saveNyState(state);
}