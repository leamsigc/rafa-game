/**
 * Garden Match — match-3 puzzle engine.
 *
 * Pure-ish board logic (board in, new board out) used by the Garden Match
 * mini-game: matching, specials, blockers, gravity/refill and level goals.
 */

export const BOARD_SIZE = 8;

export type PieceKind = "bone" | "ball" | "treat" | "star" | "gem" | "leaf";
export type SpecialKind = "rocketH" | "rocketV" | "bomb" | "rainbow" | "propeller";
export type BoardKind = PieceKind | "goldenBone";
export type OverlayKind = "grass" | "ice" | "chain";

export interface Tile {
  id: number;
  kind: BoardKind;
  special: SpecialKind | null;
}

export interface Cell {
  tile: Tile | null;
  /** Solid blockers occupy the cell and stop pieces from falling. */
  blocker: null | "crate" | "iceBlock";
  blockerHp: number;
  /** Thin layers under/over a piece. */
  overlay: OverlayKind | null;
}

export type Board = Cell[][];

export interface Coord {
  r: number;
  c: number;
}

export type GoalType = "grass" | "crate" | "ice" | "chain" | "collect" | "drop";

export interface MatchGoal {
  id: string;
  type: GoalType;
  target: number;
  kind?: PieceKind;
}

export interface LevelLayout {
  grass?: [number, number][];
  ice?: [number, number][];
  chains?: [number, number][];
  crates?: [number, number, number][];
  dropColumn?: number;
  /** Starting row for the falling golden bone (0 = top). */
  dropRow?: number;
}

export interface MatchLevel {
  id: number;
  name: string;
  subtitle: string;
  moves: number;
  colors: PieceKind[];
  goals: MatchGoal[];
  layout: LevelLayout;
}

export interface Run {
  dir: "h" | "v";
  kind: PieceKind;
  cells: Coord[];
}

export interface Creation {
  r: number;
  c: number;
  special: SpecialKind;
}

export interface MatchAnalysis {
  runs: Run[];
  matched: Set<string>;
  creations: Creation[];
}

export interface ClearEvents {
  grass: number;
  crate: number;
  ice: number;
  chain: number;
  drop: number;
  created: number;
  score: number;
  collected: Partial<Record<PieceKind, number>>;
}

export interface ClearResult {
  board: Board;
  clearedCells: Coord[];
  events: ClearEvents;
}

export interface SettleResult {
  board: Board;
  drops: number;
  newTiles: number;
}

export const PIECE_EMOJI: Record<BoardKind, string> = {
  bone: "🦴",
  ball: "🎾",
  treat: "🍖",
  star: "⭐",
  gem: "💎",
  leaf: "🍃",
  goldenBone: "🦴",
};

export const PIECE_LABEL: Record<PieceKind, string> = {
  bone: "Bone",
  ball: "Tennis ball",
  treat: "Treat",
  star: "Star",
  gem: "Gem",
  leaf: "Leaf",
};

export const GOAL_META: Record<GoalType, { icon: string; label: string }> = {
  grass: { icon: "🌿", label: "Clear grass" },
  crate: { icon: "📦", label: "Break crates" },
  ice: { icon: "❄️", label: "Melt ice" },
  chain: { icon: "🔗", label: "Free chains" },
  drop: { icon: "🦴", label: "Drop golden bones" },
  collect: { icon: "🫧", label: "Collect pieces" },
};

export const MATCH_LEVELS: MatchLevel[] = [
  {
    id: 1,
    name: "Garden Rescue",
    subtitle: "Clear the overgrown lawn and gather bones for Happy.",
    moves: 20,
    colors: ["bone", "ball", "treat", "star", "leaf"],
    goals: [
      { id: "grass", type: "grass", target: 4 },
      { id: "collect-bone", type: "collect", kind: "bone", target: 10 },
    ],
    layout: {
      grass: [
        [7, 0],
        [7, 2],
        [7, 4],
        [7, 6],
        [6, 1],
        [6, 5],
      ],
    },
  },
  {
    id: 2,
    name: "Crate Camp",
    subtitle: "Smash the picnic crates and fetch every tennis ball.",
    moves: 20,
    colors: ["bone", "ball", "treat", "star", "gem", "leaf"],
    goals: [
      { id: "crate", type: "crate", target: 5 },
      { id: "collect-ball", type: "collect", kind: "ball", target: 16 },
    ],
    layout: {
      crates: [
        [4, 2, 1],
        [3, 5, 1],
        [5, 3, 2],
        [2, 1, 1],
        [6, 6, 1],
      ],
    },
  },
  {
    id: 3,
    name: "Frost & Chains",
    subtitle: "Melt the frost, unlock the chains and drop the golden bone.",
    colors: ["bone", "ball", "treat", "star", "gem", "leaf"],
    goals: [
      { id: "ice", type: "ice", target: 3 },
      { id: "chain", type: "chain", target: 3 },
      { id: "drop", type: "drop", target: 1 },
    ],
    moves: 24,
    layout: {
      ice: [
        [5, 1],
        [5, 4],
        [6, 3],
      ],
      chains: [
        [4, 0],
        [4, 3],
        [5, 6],
      ],
      dropColumn: 4,
      dropRow: 3,
    },
  },
];

let tileId = 1;
function makeTile(kind: BoardKind, special: SpecialKind | null = null): Tile {
  return { id: tileId++, kind, special };
}

export function keyOf(r: number, c: number): string {
  return `${r},${c}`;
}

function parseKey(key: string): Coord {
  const [r, c] = key.split(",").map(Number);
  return { r, c };
}

export function isMatchable(tile: Tile | null): tile is Tile & { kind: PieceKind } {
  return !!tile && tile.kind !== "goldenBone";
}

function cloneBoard(board: Board): Board {
  return board.map((row) =>
    row.map((cell) => ({
      tile: cell.tile ? { ...cell.tile } : null,
      blocker: cell.blocker,
      blockerHp: cell.blockerHp,
      overlay: cell.overlay,
    }))
  );
}

function randomKind(colors: PieceKind[]): PieceKind {
  return colors[Math.floor(Math.random() * colors.length)];
}

function emptyEvents(): ClearEvents {
  return {
    grass: 0,
    crate: 0,
    ice: 0,
    chain: 0,
    drop: 0,
    created: 0,
    score: 0,
    collected: {},
  };
}

function damageBlocker(cell: Cell, events: ClearEvents) {
  if (!cell.blocker) return;
  cell.blockerHp -= 1;
  if (cell.blockerHp > 0) return;
  if (cell.blocker === "crate") events.crate += 1;
  else events.ice += 1;
  events.score += 20;
  cell.blocker = null;
  cell.blockerHp = 0;
}

function blastCells(special: SpecialKind, r: number, c: number, kind: BoardKind, board: Board): Coord[] {
  const cells: Coord[] = [];
  const push = (rr: number, cc: number) => {
    if (rr >= 0 && rr < BOARD_SIZE && cc >= 0 && cc < BOARD_SIZE) cells.push({ r: rr, c: cc });
  };
  switch (special) {
    case "rocketH":
      for (let cc = 0; cc < BOARD_SIZE; cc++) push(r, cc);
      break;
    case "rocketV":
      for (let rr = 0; rr < BOARD_SIZE; rr++) push(rr, c);
      break;
    case "bomb":
      for (let rr = r - 1; rr <= r + 1; rr++) for (let cc = c - 1; cc <= c + 1; cc++) push(rr, cc);
      break;
    case "propeller": {
      for (let rr = r - 1; rr <= r + 1; rr++) for (let cc = c - 1; cc <= c + 1; cc++) push(rr, cc);
      for (let n = 0; n < 4; n++) push(Math.floor(Math.random() * BOARD_SIZE), Math.floor(Math.random() * BOARD_SIZE));
      break;
    }
    case "rainbow": {
      if (kind === "goldenBone") break;
      for (let rr = 0; rr < BOARD_SIZE; rr++) {
        for (let cc = 0; cc < BOARD_SIZE; cc++) {
          if (board[rr][cc].tile?.kind === kind) push(rr, cc);
        }
      }
      break;
    }
  }
  return cells;
}

function clearCoords(
  board: Board,
  initial: Coord[],
  combo: number,
  adjacentFrom?: Coord[]
): ClearResult {
  const events = emptyEvents();
  const queue: Coord[] = [...initial];
  const seen = new Set<string>();
  const cleared: Coord[] = [];
  let guard = 0;

  while (queue.length > 0 && guard++ < 2000) {
    const { r, c } = queue.shift()!;
    if (r < 0 || r >= BOARD_SIZE || c < 0 || c >= BOARD_SIZE) continue;
    const key = keyOf(r, c);
    if (seen.has(key)) continue;
    seen.add(key);
    const cell = board[r][c];

    if (cell.blocker) {
      damageBlocker(cell, events);
      continue;
    }
    const tile = cell.tile;
    if (!tile) continue;
    // Golden drop pieces are immune to blasts — they only leave via the goal.
    if (tile.kind === "goldenBone") continue;

    if (tile.special) {
      blastCells(tile.special, r, c, tile.kind, board).forEach((coord) => queue.push(coord));
    }

    if (cell.overlay) {
      if (cell.overlay === "grass") events.grass += 1;
      else if (cell.overlay === "ice") events.ice += 1;
      else if (cell.overlay === "chain") events.chain += 1;
      cell.overlay = null;
    }

    events.collected[tile.kind] = (events.collected[tile.kind] || 0) + 1;
    events.score += 10 * Math.max(1, combo);
    cell.tile = null;
    cleared.push({ r, c });
  }

  // Matches crack neighbouring solid blockers.
  if (adjacentFrom) {
    const hit = new Set<string>();
    adjacentFrom.forEach(({ r, c }) => {
      ([
        [r + 1, c],
        [r - 1, c],
        [r, c + 1],
        [r, c - 1],
      ] as [number, number][]).forEach(([rr, cc]) => {
        if (rr < 0 || rr >= BOARD_SIZE || cc < 0 || cc >= BOARD_SIZE) return;
        const target = board[rr][cc];
        if (!target.blocker) return;
        const k = keyOf(rr, cc);
        if (hit.has(k)) return;
        hit.add(k);
        damageBlocker(target, events);
      });
    });
  }

  return { board, clearedCells: cleared, events };
}

/** Highlights every run and decides which specials the match creates. */
export function findMatches(board: Board, prefer?: Coord): MatchAnalysis | null {
  const runs: Run[] = [];

  for (let r = 0; r < BOARD_SIZE; r++) {
    let c = 0;
    while (c < BOARD_SIZE) {
      const tile = board[r][c].tile;
      if (!isMatchable(tile)) {
        c += 1;
        continue;
      }
      let end = c + 1;
      while (end < BOARD_SIZE) {
        const next = board[r][end].tile;
        if (!isMatchable(next) || next.kind !== tile.kind) break;
        end += 1;
      }
      if (end - c >= 3) {
        const cells: Coord[] = [];
        for (let cc = c; cc < end; cc++) cells.push({ r, c: cc });
        runs.push({ dir: "h", kind: tile.kind, cells });
      }
      c = end;
    }
  }

  for (let c = 0; c < BOARD_SIZE; c++) {
    let r = 0;
    while (r < BOARD_SIZE) {
      const tile = board[r][c].tile;
      if (!isMatchable(tile)) {
        r += 1;
        continue;
      }
      let end = r + 1;
      while (end < BOARD_SIZE) {
        const next = board[end][c].tile;
        if (!isMatchable(next) || next.kind !== tile.kind) break;
        end += 1;
      }
      if (end - r >= 3) {
        const cells: Coord[] = [];
        for (let rr = r; rr < end; rr++) cells.push({ r: rr, c });
        runs.push({ dir: "v", kind: tile.kind, cells });
      }
      r = end;
    }
  }

  const matched = new Set<string>();
  runs.forEach((run) => run.cells.forEach((cell) => matched.add(keyOf(cell.r, cell.c))));

  // 2×2 square matches → propeller.
  const squares: Coord[][] = [];
  for (let r = 0; r < BOARD_SIZE - 1; r++) {
    for (let c = 0; c < BOARD_SIZE - 1; c++) {
      const a = board[r][c].tile;
      const b = board[r][c + 1].tile;
      const d = board[r + 1][c].tile;
      const e = board[r + 1][c + 1].tile;
      if (!isMatchable(a) || !isMatchable(b) || !isMatchable(d) || !isMatchable(e)) continue;
      if (a.kind === b.kind && a.kind === d.kind && a.kind === e.kind) {
        const cells = [
          { r, c },
          { r, c: c + 1 },
          { r: r + 1, c },
          { r: r + 1, c: c + 1 },
        ];
        cells.forEach((cell) => matched.add(keyOf(cell.r, cell.c)));
        squares.push(cells);
      }
    }
  }

  if (matched.size === 0) return null;

  interface Candidate extends Creation {
    priority: number;
  }
  const candidates: Candidate[] = [];

  const choose = (cells: Coord[]): Coord => {
    if (prefer && cells.some((cell) => cell.r === prefer.r && cell.c === prefer.c)) return prefer;
    return cells[Math.floor(cells.length / 2)];
  };

  runs.forEach((run) => {
    if (run.cells.length >= 5) {
      const cell = choose(run.cells);
      candidates.push({ r: cell.r, c: cell.c, special: "rainbow", priority: 5 });
    } else if (run.cells.length === 4) {
      const cell = choose(run.cells);
      candidates.push({
        r: cell.r,
        c: cell.c,
        special: run.dir === "h" ? "rocketH" : "rocketV",
        priority: 3,
      });
    }
  });

  // Intersections of a horizontal and vertical run make a bomb.
  const horizontal = runs.filter((run) => run.dir === "h");
  const vertical = runs.filter((run) => run.dir === "v");
  horizontal.forEach((h) => {
    h.cells.forEach((cell) => {
      const inVertical = vertical.some((v) => v.cells.some((vc) => vc.r === cell.r && vc.c === cell.c));
      if (!inVertical) return;
      const target = prefer && prefer.r === cell.r && prefer.c === cell.c ? prefer : cell;
      candidates.push({ r: target.r, c: target.c, special: "bomb", priority: 4 });
    });
  });

  squares.forEach((cells) => {
    const target = choose(cells);
    candidates.push({ r: target.r, c: target.c, special: "propeller", priority: 2 });
  });

  candidates.sort((a, b) => b.priority - a.priority);
  const creations: Creation[] = [];
  const used = new Set<string>();
  candidates.forEach((candidate) => {
    if (creations.length >= 3) return;
    const key = keyOf(candidate.r, candidate.c);
    if (used.has(key)) return;
    // Never replace a golden drop with a special.
    if (board[candidate.r][candidate.c].tile?.kind === "goldenBone") return;
    used.add(key);
    creations.push({ r: candidate.r, c: candidate.c, special: candidate.special });
  });

  return { runs, matched, creations };
}

/** Applies a found match: clears runs, spawns specials and cracks blockers. */
export function resolveMatch(board: Board, analysis: MatchAnalysis, combo: number): ClearResult {
  const work = cloneBoard(board);
  const events = emptyEvents();

  const creations = new Set(analysis.creations.map((c) => keyOf(c.r, c.c)));
  analysis.creations.forEach((creation) => {
    const tile = work[creation.r][creation.c].tile;
    if (!tile || tile.kind === "goldenBone") return;
    work[creation.r][creation.c].tile = { ...tile, special: creation.special };
    events.created += 1;
    events.score += 60;
  });

  const initial: Coord[] = [];
  analysis.matched.forEach((key) => {
    if (!creations.has(key)) initial.push(parseKey(key));
  });

  const result = clearCoords(work, initial, combo, Array.from(analysis.matched).map(parseKey));
  result.events.created += events.created;
  result.events.score += events.score;
  return result;
}

/** Fires a single power-up directly (tap-to-use). */
export function activateSpecialAt(board: Board, coord: Coord, combo = 1): ClearResult {
  const work = cloneBoard(board);
  return clearCoords(work, [coord], combo);
}

export function specialSwapLabel(a: Tile, b: Tile): string | null {
  const sa = a.special;
  const sb = b.special;
  if (sa === "rainbow" && sb === "rainbow") return "Rainbow + Rainbow!";
  if (sa === "rainbow" || sb === "rainbow") {
    const other = sa === "rainbow" ? sb : sa;
    if (other === "rocketH" || other === "rocketV") return "Rainbow + Rocket!";
    if (other === "bomb") return "Rainbow + Bomb!";
    if (other === "propeller") return "Rainbow + Propeller!";
    return "Rainbow blast!";
  }
  if (sa === "bomb" && sb === "bomb") return "Double bomb!";
  if ((sa === "rocketH" || sa === "rocketV") && (sb === "rocketH" || sb === "rocketV")) return "Rocket + Rocket!";
  if (
    (sa === "bomb" && (sb === "rocketH" || sb === "rocketV")) ||
    (sb === "bomb" && (sa === "rocketH" || sa === "rocketV"))
  ) {
    return "Rocket + Bomb!";
  }
  if (sa && sb) return "Power-up combo!";
  return null;
}

/** Rainbow with any tile, or two specials, activate without needing a match. */
export function isSpecialSwap(a: Tile, b: Tile): boolean {
  return a.special === "rainbow" || b.special === "rainbow" || (!!a.special && !!b.special);
}

export function resolveSpecialSwap(
  board: Board,
  a: Coord,
  b: Coord,
  combo: number
): { result: ClearResult; label: string } {
  const work = cloneBoard(board);
  const tileA = work[a.r][a.c].tile;
  const tileB = work[b.r][b.c].tile;
  if (!tileA || !tileB) {
    return { result: clearCoords(work, [], combo), label: "Power-up!" };
  }
  const label = specialSwapLabel(tileA, tileB) || "Power-up combo!";
  const extra: Coord[] = [a, b];

  const addAllOfKind = (kind: BoardKind) => {
    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        if (work[r][c].tile?.kind === kind) extra.push({ r, c });
      }
    }
  };

  const rainbowA = tileA.special === "rainbow";
  const rainbowB = tileB.special === "rainbow";
  const other = rainbowA ? tileB : tileA;
  const otherSpecial = other.special;

  if (rainbowA && rainbowB) {
    for (let r = 0; r < BOARD_SIZE; r++) for (let c = 0; c < BOARD_SIZE; c++) extra.push({ r, c });
  } else if (rainbowA || rainbowB) {
    addAllOfKind(other.kind);
    const center = rainbowA ? a : b;
    if (otherSpecial === "rocketH" || otherSpecial === "rocketV") {
      for (let i = 0; i < BOARD_SIZE; i++) {
        extra.push({ r: center.r, c: i });
        extra.push({ r: i, c: center.c });
      }
    } else if (otherSpecial === "bomb") {
      for (let rr = center.r - 2; rr <= center.r + 2; rr++) {
        for (let cc = center.c - 2; cc <= center.c + 2; cc++) extra.push({ r: rr, c: cc });
      }
    }
  } else {
    const rocket = tileA.special && tileA.special.startsWith("rocket") ? a : b;
    const bomb = tileA.special === "bomb" ? a : b;
    const bothRockets =
      (tileA.special === "rocketH" || tileA.special === "rocketV") &&
      (tileB.special === "rocketH" || tileB.special === "rocketV");
    const rocketBomb =
      (tileA.special === "bomb" && (tileB.special === "rocketH" || tileB.special === "rocketV")) ||
      (tileB.special === "bomb" && (tileA.special === "rocketH" || tileA.special === "rocketV"));

    if (bothRockets) {
      for (let i = 0; i < BOARD_SIZE; i++) {
        extra.push({ r: a.r, c: i });
        extra.push({ r: i, c: a.c });
        extra.push({ r: b.r, c: i });
        extra.push({ r: i, c: b.c });
      }
    } else if (rocketBomb) {
      for (let rr = bomb.r - 1; rr <= bomb.r + 1; rr++) {
        for (let cc = 0; cc < BOARD_SIZE; cc++) extra.push({ r: rr, c: cc });
      }
      for (let cc = bomb.c - 1; cc <= bomb.c + 1; cc++) {
        for (let rr = 0; rr < BOARD_SIZE; rr++) extra.push({ r: rr, c: cc });
      }
      for (let rr = rocket.r - 1; rr <= rocket.r + 1; rr++) {
        for (let cc = 0; cc < BOARD_SIZE; cc++) extra.push({ r: rr, c: cc });
      }
      for (let cc = rocket.c - 1; cc <= rocket.c + 1; cc++) {
        for (let rr = 0; rr < BOARD_SIZE; rr++) extra.push({ r: rr, c: cc });
      }
    }
  }

  const result = clearCoords(work, extra, combo);
  return { result, label };
}

export function swapTiles(board: Board, a: Coord, b: Coord): Board {
  const work = cloneBoard(board);
  const temp = work[a.r][a.c].tile;
  work[a.r][a.c].tile = work[b.r][b.c].tile;
  work[b.r][b.c].tile = temp;
  return work;
}

function compactColumn(work: Board, c: number): number {
  let write = BOARD_SIZE - 1;
  for (let r = BOARD_SIZE - 1; r >= 0; r--) {
    const cell = work[r][c];
    if (cell.blocker) {
      write = r - 1;
      continue;
    }
    if (cell.tile) {
      if (write !== r) {
        work[write][c].tile = cell.tile;
        cell.tile = null;
      }
      write -= 1;
    }
  }
  return write;
}

/** Gravity, drop-goal collection and refill. */
export function settle(board: Board, colors: PieceKind[]): SettleResult {
  const work = cloneBoard(board);
  let newTiles = 0;

  for (let c = 0; c < BOARD_SIZE; c++) compactColumn(work, c);

  // Golden drop pieces are collected when they reach the bottom row.
  let drops = 0;
  for (let c = 0; c < BOARD_SIZE; c++) {
    const cell = work[BOARD_SIZE - 1][c];
    if (cell.tile?.kind === "goldenBone") {
      cell.tile = null;
      drops += 1;
    }
  }

  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      const cell = work[r][c];
      if (!cell.blocker && !cell.tile) {
        cell.tile = makeTile(randomKind(colors));
        newTiles += 1;
      }
    }
  }

  return { board: work, drops, newTiles };
}

/** Checks whether any swap would create a match (or trigger a special combo). */
export function hasValidMove(board: Board): boolean {
  const trySwap = (a: Coord, b: Coord) => {
    const ta = board[a.r][a.c].tile;
    const tb = board[b.r][b.c].tile;
    if (!ta || !tb) return false;
    if (board[a.r][a.c].overlay === "chain" || board[b.r][b.c].overlay === "chain") return false;
    if (ta.kind === "goldenBone" || tb.kind === "goldenBone") return true;
    if (isSpecialSwap(ta, tb)) return true;
    const swapped = swapTiles(board, a, b);
    return !!findMatches(swapped);
  };

  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (!board[r][c].tile) continue;
      if (c + 1 < BOARD_SIZE && trySwap({ r, c }, { r, c: c + 1 })) return true;
      if (r + 1 < BOARD_SIZE && trySwap({ r, c }, { r: r + 1, c })) return true;
    }
  }
  return false;
}

/** Re-shuffles normal piece colours until a move exists. Layout stays intact. */
export function ensurePlayable(board: Board, colors: PieceKind[]): { board: Board; shuffled: boolean } {
  if (hasValidMove(board)) return { board, shuffled: false };
  for (let attempt = 0; attempt < 30; attempt++) {
    const work = cloneBoard(board);
    const coords: Coord[] = [];
    work.forEach((row, r) =>
      row.forEach((cell, c) => {
        if (cell.tile && cell.tile.kind !== "goldenBone" && !cell.tile.special) coords.push({ r, c });
      })
    );
    const kinds = coords.map(({ r, c }) => work[r][c].tile!.kind as PieceKind);
    for (let i = kinds.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [kinds[i], kinds[j]] = [kinds[j], kinds[i]];
    }
    coords.forEach(({ r, c }, i) => {
      work[r][c].tile = { ...work[r][c].tile!, kind: kinds[i] };
    });
    if (!findMatches(work) && hasValidMove(work)) return { board: work, shuffled: true };
  }
  return { board, shuffled: false };
}

function fillAvoidingMatches(cellKind: (r: number, c: number) => void, colors: PieceKind[]) {
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      cellKind(r, c);
    }
  }
}

export function createBoard(level: MatchLevel): Board {
  for (let attempt = 0; attempt < 20; attempt++) {
    const board: Board = Array.from({ length: BOARD_SIZE }, () =>
      Array.from({ length: BOARD_SIZE }, () => ({
        tile: null,
        blocker: null,
        blockerHp: 0,
        overlay: null,
      })) as Cell[]
    );

    fillAvoidingMatches(
      (r, c) => {
        let kind = randomKind(level.colors);
        let guard = 0;
        while (guard++ < 40) {
          const left1 = c >= 1 ? board[r][c - 1].tile : null;
          const left2 = c >= 2 ? board[r][c - 2].tile : null;
          const up1 = r >= 1 ? board[r - 1][c].tile : null;
          const up2 = r >= 2 ? board[r - 2][c].tile : null;
          const badRow = left1 && left2 && left1.kind === kind && left2.kind === kind;
          const badCol = up1 && up2 && up1.kind === kind && up2.kind === kind;
          if (!badRow && !badCol) break;
          kind = randomKind(level.colors);
        }
        board[r][c].tile = makeTile(kind);
      },
      level.colors
    );

    (level.layout.grass || []).forEach(([r, c]) => {
      if (board[r][c].tile) board[r][c].overlay = "grass";
    });
    (level.layout.ice || []).forEach(([r, c]) => {
      if (board[r][c].tile) board[r][c].overlay = "ice";
    });
    (level.layout.chains || []).forEach(([r, c]) => {
      if (board[r][c].tile) board[r][c].overlay = "chain";
    });
    (level.layout.crates || []).forEach(([r, c, hp]) => {
      board[r][c].tile = null;
      board[r][c].overlay = null;
      board[r][c].blocker = "crate";
      board[r][c].blockerHp = Math.max(1, hp);
    });

    if (level.layout.dropColumn !== undefined) {
      const c = Math.min(BOARD_SIZE - 1, Math.max(0, level.layout.dropColumn));
      const startRow = Math.min(BOARD_SIZE - 1, Math.max(0, level.layout.dropRow ?? 0));
      let placed = false;
      for (let r = startRow; r < BOARD_SIZE; r++) {
        if (!board[r][c].blocker && !board[r][c].overlay) {
          board[r][c].tile = makeTile("goldenBone");
          placed = true;
          break;
        }
      }
      if (!placed) board[startRow][c].tile = makeTile("goldenBone");
    }

    const { board: playable } = ensurePlayable(board, level.colors);
    if (hasValidMove(playable)) return playable;
  }

  // Extremely unlikely fallback: a plain board with no goal layout.
  const fallback: Board = Array.from({ length: BOARD_SIZE }, () =>
    Array.from({ length: BOARD_SIZE }, () => ({
      tile: makeTile(randomKind(level.colors)),
      blocker: null,
      blockerHp: 0,
      overlay: null,
    })) as Cell[]
  );
  return fallback;
}
