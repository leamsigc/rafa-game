import type { DogBreed } from "../../types/pet";
import type { MultiplayerClient } from "../multiplayer/mpClient";

/**
 * Every stage of the Airport → Racing Car Island story.
 * The flow is linear until the cockpit, then branches:
 *   garage → walkUp → cockpit → (nothing → fadeOut→home | racing → tunnel → flight → title → island)
 *   island ⇄ race / garageMenu
 */
export type AdventurePhase =
  | "garage"
  | "walkUp"
  | "cockpit"
  | "ticketCheck"
  | "fadeOut"
  | "tunnel"
  | "flight"
  | "title"
  | "island"
  | "race"
  | "garageMenu";

export interface RaceTrack {
  id: string;
  name: string;
  subtitle: string;
  color: number;
  hex: string;
  difficulty: "Easy" | "Medium" | "Hard";
  laps: number;
  voidColor: number;
  /** Environment look of this race (sky, ground, scenery, track surface). */
  theme: "tropical" | "futuristic" | "city" | "neon";
  /** Position of the starting arch on the island world. */
  position: [number, number, number];
}

export const RACE_TRACKS: RaceTrack[] = [
  {
    id: "tropical",
    name: "Tropical Coast",
    subtitle: "Palm-lined beach circuit",
    color: 0x14b8a6,
    hex: "#14b8a6",
    difficulty: "Easy",
    laps: 3,
    voidColor: 0x9fd8e8,
    theme: "tropical",
    position: [-21, 0, -21],
  },
  {
    id: "futuristic",
    name: "Future Circuit",
    subtitle: "Sleek maglev-style speedway",
    color: 0x38bdf8,
    hex: "#38bdf8",
    difficulty: "Hard",
    laps: 3,
    voidColor: 0x0c2230,
    theme: "futuristic",
    position: [21, 0, -21],
  },
  {
    id: "city",
    name: "Modern City",
    subtitle: "A lap through the downtown streets",
    color: 0xf59e0b,
    hex: "#f59e0b",
    difficulty: "Medium",
    laps: 3,
    voidColor: 0xa9bfd4,
    theme: "city",
    position: [21, 0, 21],
  },
  {
    id: "neon",
    name: "Neon Night",
    subtitle: "A glowing midnight drag",
    color: 0xa78bfa,
    hex: "#a78bfa",
    difficulty: "Medium",
    laps: 3,
    voidColor: 0x0b0620,
    theme: "neon",
    position: [-21, 0, 21],
  },
];

/** A single spray-paint mark on the car. Stored in localStorage. */
export interface SprayMark {
  x: number;
  y: number;
  r: number;
  color: string;
}

export interface CarDesign {
  body: string;
  accent: string;
  marks: SprayMark[];
}

export const DEFAULT_CAR_DESIGN: CarDesign = {
  body: "#ff2d55",
  accent: "#7dd3fc",
  marks: [],
};

export const CAR_DESIGN_KEY = "doghouse_racing_car_v1";

export function loadCarDesign(): CarDesign {
  try {
    const raw = localStorage.getItem(CAR_DESIGN_KEY);
    if (!raw) return { ...DEFAULT_CAR_DESIGN, marks: [] };
    const parsed = JSON.parse(raw) as Partial<CarDesign>;
    return {
      body: typeof parsed.body === "string" ? parsed.body : DEFAULT_CAR_DESIGN.body,
      accent: typeof parsed.accent === "string" ? parsed.accent : DEFAULT_CAR_DESIGN.accent,
      marks: Array.isArray(parsed.marks) ? parsed.marks.slice(0, 200) : [],
    };
  } catch {
    return { ...DEFAULT_CAR_DESIGN, marks: [] };
  }
}

export function saveCarDesign(design: CarDesign) {
  try {
    localStorage.setItem(CAR_DESIGN_KEY, JSON.stringify(design));
  } catch {
    /* storage disabled — the design still works for this session */
  }
}

export interface AirportAdventureProps {
  dogBreed: DogBreed;
  dogName: string;
  /** Where the player enters the story. */
  startPhase: AdventurePhase;
  onExit: (where: "home" | "city") => void;
  onRaceComplete: (score: number, coins: number) => void;
  /** Live group — when you fly to the island, friends get a race invite. */
  mpClient?: MultiplayerClient | null;
  mpMembers?: { id: string; dogName: string }[];
  groupTrackVote?: { from: string; trackId: string } | null;
  /** Tickets the player has bought at the Racing Cars shop. */
  racingTickets: number;
  onUseTicket: () => void;
}
