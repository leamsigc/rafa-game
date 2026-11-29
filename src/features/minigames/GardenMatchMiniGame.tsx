import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import confetti from "canvas-confetti";
import { ArrowLeft, HelpCircle, Info, Sparkles, Star, Trophy, X } from "lucide-react";
import { sound } from "../../utils/audio";
import { useT } from "../i18n/I18nContext";
import {
  BOARD_SIZE,
  GOAL_META,
  MATCH_LEVELS,
  PIECE_LABEL,
  activateSpecialAt,
  createBoard,
  ensurePlayable,
  findMatches,
  hasValidMove,
  isSpecialSwap,
  keyOf,
  resolveMatch,
  resolveSpecialSwap,
  settle,
  specialSwapLabel,
  swapTiles,
  type Board,
  type Cell,
  type ClearEvents,
  type Coord,
  type MatchAnalysis,
  type MatchGoal,
  type PieceKind,
  type SpecialKind,
  type Tile,
} from "./gardenMatchEngine";
import { GardenSprite } from "./GardenSprite";
import {
  PIECE_SPRITE,
  SPECIAL_SPRITE,
  preloadGardenSprites,
  type GardenSpriteId,
} from "./gardenSprites";
import {
  getCachedGardenBackdrop,
  getGardenBackdrop,
  isPortraitViewport,
} from "./gardenBackdrop";

interface GardenMatchMiniGameProps {
  dogName: string;
  onClose: () => void;
  onGameComplete: (score: number, coinsEarned: number, energyUsed: number) => void;
}

type Phase = "intro" | "playing" | "won" | "lost";

const PROGRESS_KEY = "happy_garden_match_level_v1";

function readSavedLevel(): number {
  try {
    const n = Number(localStorage.getItem(PROGRESS_KEY));
    return Number.isInteger(n) && n >= 0 && n < MATCH_LEVELS.length ? n : 0;
  } catch {
    return 0;
  }
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function goalSprite(goal: MatchGoal): GardenSpriteId {
  if (goal.type === "collect" && goal.kind) return PIECE_SPRITE[goal.kind];
  if (goal.type === "drop") return "goldenBone";
  if (goal.type === "grass") return "grass";
  if (goal.type === "crate") return "crate";
  if (goal.type === "ice") return "ice";
  if (goal.type === "chain") return "chain";
  return PIECE_SPRITE.bone;
}

function goalLabel(goal: MatchGoal, t: (s: string, vars?: Record<string, string | number>) => string): string {
  if (goal.type === "collect" && goal.kind) return t(PIECE_LABEL[goal.kind]);
  return t(GOAL_META[goal.type].label);
}

function powerUpText(special: SpecialKind | null): string {
  switch (special) {
    case "rocketH":
    case "rocketV":
      return "Rocket fired!";
    case "bomb":
      return "Bomb dropped!";
    case "propeller":
      return "Propeller spin!";
    case "rainbow":
      return "Rainbow unleashed!";
    default:
      return "Power-up used!";
  }
}

/**
 * Garden Match — a Township/Candy-Crush-style match-3 puzzle.
 *
 * Swap adjacent pieces, match 3+, create rockets/propellers/bombs/rainbows,
 * combine power-ups and clear level goals before the moves run out.
 */
export const GardenMatchMiniGame: React.FC<GardenMatchMiniGameProps> = ({
  dogName,
  onClose,
  onGameComplete,
}) => {
  const t = useT();
  const [levelIndex, setLevelIndex] = useState<number>(() => readSavedLevel());
  const level = MATCH_LEVELS[levelIndex];

  const [board, setBoard] = useState<Board>(() => createBoard(MATCH_LEVELS[readSavedLevel()]));
  const [phase, setPhase] = useState<Phase>("intro");
  const [moves, setMoves] = useState(level.moves);
  const [score, setScore] = useState(0);
  const [progress, setProgress] = useState<Record<string, number>>({});
  const [selected, setSelected] = useState<Coord | null>(null);
  const [clearing, setClearing] = useState<Set<string>>(new Set());
  const [settling, setSettling] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [showHelp, setShowHelp] = useState(false);
  const [result, setResult] = useState<{ won: boolean; coins: number; stars: number } | null>(null);
  const [portrait, setPortrait] = useState<boolean>(() => isPortraitViewport());
  const [backdrop, setBackdrop] = useState<string | null>(
    () => getCachedGardenBackdrop(isPortraitViewport()) ?? null
  );

  const boardRef = useRef<Board>(board);
  const phaseRef = useRef<Phase>("intro");
  const movesRef = useRef(level.moves);
  const scoreRef = useRef(0);
  const progressRef = useRef<Record<string, number>>({});
  const busyRef = useRef(false);
  const rewardedRef = useRef(false);
  const noticeTimer = useRef<number | null>(null);

  const flash = useCallback((message: string) => {
    setNotice(message);
    if (noticeTimer.current) window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice(null), 1900);
  }, []);

  const putBoard = useCallback((next: Board) => {
    boardRef.current = next;
    setBoard(next);
  }, []);

  const beginLevel = useCallback(
    (index: number) => {
      const safe = Math.min(MATCH_LEVELS.length - 1, Math.max(0, index));
      const def = MATCH_LEVELS[safe];
      const nextBoard = createBoard(def);
      const zero: Record<string, number> = {};
      def.goals.forEach((goal) => {
        zero[goal.id] = 0;
      });
      setLevelIndex(safe);
      putBoard(nextBoard);
      progressRef.current = zero;
      setProgress(zero);
      movesRef.current = def.moves;
      setMoves(def.moves);
      scoreRef.current = 0;
      setScore(0);
      setSelected(null);
      setClearing(new Set());
      setSettling(false);
      busyRef.current = false;
      setBusy(false);
      rewardedRef.current = false;
      setResult(null);
      setNotice(null);
      setShowHelp(false);
      phaseRef.current = "intro";
      setPhase("intro");
      try {
        localStorage.setItem(PROGRESS_KEY, String(safe));
      } catch {
        // ignore storage failures
      }
    },
    [putBoard]
  );

  useEffect(() => {
    beginLevel(readSavedLevel());
    getGardenBackdrop(isPortraitViewport())
      .catch(() => undefined)
      .finally(() => {
        void preloadGardenSprites();
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let alive = true;
    setBackdrop(getCachedGardenBackdrop(portrait) ?? null);
    getGardenBackdrop(portrait)
      .then((url) => {
        if (alive) setBackdrop(url);
      })
      .catch(() => {
        // The CSS garden gradient stays as a fallback.
      });
    const onResize = () => {
      const next = isPortraitViewport();
      if (next !== portrait) setPortrait(next);
    };
    window.addEventListener("resize", onResize);
    return () => {
      alive = false;
      window.removeEventListener("resize", onResize);
    };
  }, [portrait]);

  useEffect(() => {
    return () => {
      if (noticeTimer.current) window.clearTimeout(noticeTimer.current);
    };
  }, []);

  const goalsDone = useCallback(() => {
    if (!level) return false;
    return level.goals.every((goal) => (progressRef.current[goal.id] || 0) >= goal.target);
  }, [level]);

  const finishLevel = useCallback(
    (won: boolean) => {
      if (phaseRef.current !== "playing") return;
      phaseRef.current = won ? "won" : "lost";
      setPhase(won ? "won" : "lost");
      busyRef.current = false;
      setBusy(false);
      const levelDef = MATCH_LEVELS[levelIndex];
      const finalScore = scoreRef.current;
      const movesLeft = movesRef.current;
      const coins = won
        ? 8 + levelIndex * 4 + Math.floor(finalScore / 250)
        : 2 + Math.floor(finalScore / 400);
      const stars = won ? 1 + (movesLeft >= Math.ceil(levelDef.moves * 0.18) ? 1 : 0) + (finalScore >= levelDef.moves * 140 ? 1 : 0) : 0;
      setResult({ won, coins, stars });
      if (!rewardedRef.current) {
        rewardedRef.current = true;
        onGameComplete(finalScore, coins, 6);
      }
      if (won) {
        sound.playRewardFanfare();
        confetti({
          particleCount: 90,
          spread: 75,
          origin: { y: 0.62 },
          colors: ["#fde047", "#f59e0b", "#f472b6", "#22c55e", "#38bdf8"],
        });
        try {
          const unlocked = Math.max(readSavedLevel(), Math.min(MATCH_LEVELS.length - 1, levelIndex + 1));
          localStorage.setItem(PROGRESS_KEY, String(unlocked));
        } catch {
          // ignore
        }
      } else {
        sound.playBark("low");
      }
    },
    [levelIndex, onGameComplete]
  );

  const applyClearEvents = useCallback((events: ClearEvents) => {
    const def = MATCH_LEVELS[levelIndex];
    const next = { ...progressRef.current };
    def.goals.forEach((goal) => {
      let add = 0;
      if (goal.type === "collect" && goal.kind) add = events.collected[goal.kind] || 0;
      else if (goal.type === "grass") add = events.grass;
      else if (goal.type === "crate") add = events.crate;
      else if (goal.type === "ice") add = events.ice;
      else if (goal.type === "chain") add = events.chain;
      else if (goal.type === "drop") add = events.drop;
      if (add > 0) next[goal.id] = Math.min(goal.target, (next[goal.id] || 0) + add);
    });
    progressRef.current = next;
    setProgress(next);
    if (events.score > 0) {
      scoreRef.current += events.score;
      setScore(scoreRef.current);
    }
  }, [levelIndex]);

  const applyDropGoal = useCallback((drops: number) => {
    if (drops <= 0) return;
    const def = MATCH_LEVELS[levelIndex];
    const next = { ...progressRef.current };
    let changed = false;
    def.goals.forEach((goal) => {
      if (goal.type !== "drop") return;
      next[goal.id] = Math.min(goal.target, (next[goal.id] || 0) + drops);
      changed = true;
    });
    if (changed) {
      progressRef.current = next;
      setProgress(next);
      sound.playRewardFanfare();
      flash(t("🦴 Golden bone delivered!"));
    }
  }, [flash, levelIndex, t]);

  const runCascade = useCallback(
    async (
      startBoard: Board,
      firstAnalysis: MatchAnalysis | null,
      special: { a: Coord; b: Coord } | null,
      activation: Coord | null = null
    ) => {
      let working = startBoard;
      let analysis: MatchAnalysis | null = firstAnalysis;
      let combo = 0;
      let specialTurn = !!special;
      let activationTurn = activation;

      while (phaseRef.current === "playing") {
        let result: ReturnType<typeof resolveMatch> | null = null;
        if (activationTurn) {
          combo = 1;
          const kind = working[activationTurn.r][activationTurn.c].tile?.special ?? null;
          result = activateSpecialAt(working, activationTurn, combo);
          flash(t(powerUpText(kind)));
          sound.playSelectDing();
          activationTurn = null;
          analysis = null;
        } else if (specialTurn && special) {
          combo = 1;
          const comboResult = resolveSpecialSwap(working, special.a, special.b, combo);
          result = comboResult.result;
          flash(t(comboResult.label));
          sound.playSelectDing();
          specialTurn = false;
          analysis = null;
        } else if (analysis) {
          combo += 1;
          result = resolveMatch(working, analysis, combo);
          if (combo === 1) sound.playSqueak();
          analysis = null;
        }
        if (!result) break;

        setClearing(new Set(result.clearedCells.map((cell) => keyOf(cell.r, cell.c))));
        await delay(180);
        working = result.board;
        putBoard(working);
        applyClearEvents(result.events);
        setClearing(new Set());
        await delay(55);

        const settled = settle(working, MATCH_LEVELS[levelIndex].colors);
        working = settled.board;
        setSettling(true);
        putBoard(working);
        applyDropGoal(settled.drops);
        await delay(210);
        setSettling(false);
        await delay(45);

        if (goalsDone()) break;
        analysis = findMatches(working);
      }

      if (phaseRef.current === "playing" && !hasValidMove(working)) {
        const playable = ensurePlayable(working, MATCH_LEVELS[levelIndex].colors);
        working = playable.board;
        putBoard(working);
        flash(t("No moves left — the garden shuffled itself!"));
      }

      busyRef.current = false;
      setBusy(false);
      if (goalsDone()) finishLevel(true);
      else if (movesRef.current <= 0) finishLevel(false);
    },
    [applyClearEvents, applyDropGoal, finishLevel, flash, goalsDone, levelIndex, putBoard, t]
  );

  const attemptSwap = useCallback(
    async (a: Coord, b: Coord) => {
      if (busyRef.current || phaseRef.current !== "playing") return;
      const current = boardRef.current;
      const cellA = current[a.r][a.c];
      const cellB = current[b.r][b.c];
      if (!cellA.tile || !cellB.tile) return;
      if (cellA.overlay === "chain" || cellB.overlay === "chain") {
        flash(t("That piece is chained — match it to break the chain!"));
        setSelected(null);
        return;
      }

      const special = isSpecialSwap(cellA.tile, cellB.tile);
      const dropSwap = cellA.tile.kind === "goldenBone" || cellB.tile.kind === "goldenBone";
      const swapped = swapTiles(current, a, b);
      const analysis = special ? null : findMatches(swapped, b);
      sound.playButtonTap();

      if (!special && !dropSwap && !analysis) {
        putBoard(swapped);
        await delay(135);
        putBoard(current);
        flash(t("No match — try another swap."));
        setSelected(null);
        return;
      }

      busyRef.current = true;
      setBusy(true);
      setSelected(null);
      const nextMoves = movesRef.current - 1;
      movesRef.current = nextMoves;
      setMoves(nextMoves);
      putBoard(swapped);
      await delay(140);

      if (special) {
        flash(t(specialSwapLabel(cellA.tile, cellB.tile) || "Power-up combo!"));
      } else if (dropSwap) {
        flash(t("Golden bone shuffled — drop it to the bottom row!"));
      }

      if (dropSwap && !special && !analysis) {
        const settled = settle(swapped, MATCH_LEVELS[levelIndex].colors);
        setSettling(true);
        putBoard(settled.board);
        applyDropGoal(settled.drops);
        await delay(210);
        setSettling(false);
        busyRef.current = false;
        setBusy(false);
        if (goalsDone()) finishLevel(true);
        else if (movesRef.current <= 0) finishLevel(false);
        return;
      }

      await runCascade(swapped, analysis, special ? { a, b } : null);
    },
    [applyDropGoal, finishLevel, flash, goalsDone, levelIndex, putBoard, runCascade, t]
  );

  /** Tap a power-up tile to fire it immediately. */
  const usePowerUp = useCallback(
    async (coord: Coord) => {
      if (busyRef.current || phaseRef.current !== "playing") return;
      const cell = boardRef.current[coord.r][coord.c];
      if (!cell.tile?.special) return;
      if (cell.overlay === "chain") {
        flash(t("Chained power-ups must be freed first!"));
        return;
      }
      busyRef.current = true;
      setBusy(true);
      setSelected(null);
      const nextMoves = movesRef.current - 1;
      movesRef.current = nextMoves;
      setMoves(nextMoves);
      sound.playButtonTap();
      await runCascade(boardRef.current, null, null, coord);
    },
    [flash, runCascade, t]
  );

  const handleSwipe = useCallback(
    (r: number, c: number, dr: number, dc: number) => {
      if (busyRef.current || phaseRef.current !== "playing") return;
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nr >= BOARD_SIZE || nc < 0 || nc >= BOARD_SIZE) return;
      const cell = boardRef.current[r][c];
      if (!cell.tile) return;
      setSelected(null);
      void attemptSwap({ r, c }, { r: nr, c: nc });
    },
    [attemptSwap]
  );

  const handleCellClick = (r: number, c: number) => {
    if (phaseRef.current !== "playing" || busyRef.current) return;
    const cell = board[r][c];
    if (!cell.tile) return;
    if (selected) {
      if (selected.r === r && selected.c === c) {
        setSelected(null);
        return;
      }
      const adjacent = Math.abs(selected.r - r) + Math.abs(selected.c - c) === 1;
      if (adjacent) {
        void attemptSwap(selected, { r, c });
        return;
      }
    }
    // Direct tap on a power-up fires it (tap-swap still works when selected).
    if (cell.tile.special) {
      void usePowerUp({ r, c });
      return;
    }
    setSelected({ r, c });
    sound.playButtonTap();
  };

  const startPlaying = () => {
    phaseRef.current = "playing";
    setPhase("playing");
    sound.playWhistle();
  };

  const starsForDisplay = useMemo(() => {
    const levelDef = MATCH_LEVELS[levelIndex];
    if (!result?.won) return 0;
    return result.stars;
  }, [levelIndex, result]);

  const goals = level?.goals ?? [];

  return (
    <div className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-[#4e9a44] text-[#F2E8CF] select-none">
      {/* Rendered garden: grass, tree, flowers and a plate of cookies. */}
      <div className="pointer-events-none absolute inset-0 z-0">
        <div className="absolute inset-0 bg-[linear-gradient(180deg,#8fd0ef_0%,#cde9b5_46%,#5fa84b_100%)]" />
        <div
          className="absolute inset-0 bg-cover bg-center transition-opacity duration-700"
          style={{
            backgroundImage: backdrop ? `url("${backdrop}")` : undefined,
            backgroundPosition: portrait ? "center 55%" : "center 58%",
            opacity: backdrop ? 1 : 0,
          }}
        />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(3,20,10,0.62)_0%,rgba(3,20,10,0.04)_32%,rgba(3,20,10,0.12)_62%,rgba(3,20,10,0.58)_100%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_34%,rgba(2,14,7,0.4)_100%)]" />
      </div>

      {/* Header */}
      <header className="relative z-20 shrink-0 border-b border-white/10 bg-[#081c15]/80 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-3xl items-center gap-2 px-3 py-2.5 sm:px-4">
          <button
            onClick={onClose}
            className="rounded-xl bg-white/10 p-2 text-white/80 hover:bg-white/20 active:scale-95 transition cursor-pointer"
            aria-label={t("Close Garden Match")}
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <GardenSprite id="leaf" className="h-5 w-5" />
              <h2 className="truncate text-sm font-black tracking-tight text-white sm:text-base">
                {t("Garden Match")}
              </h2>
              <span className="rounded-full bg-emerald-400/20 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-emerald-200">
                {t("Level {n}", { n: levelIndex + 1 })}
              </span>
            </div>
            <p className="truncate text-[10px] font-bold text-emerald-100/60">
              {t(level.name)} · {t(level.subtitle)}
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            <div className="rounded-xl border border-white/10 bg-white/5 px-2 py-1 text-center">
              <p className="text-[8px] font-black uppercase tracking-wider text-white/50">{t("Score")}</p>
              <p className="text-sm font-black tabular-nums text-amber-200">{score}</p>
            </div>
            <div className="rounded-xl border border-amber-300/40 bg-gradient-to-b from-amber-300 to-amber-500 px-2.5 py-1 text-center text-amber-950 shadow-lg">
              <p className="text-[8px] font-black uppercase tracking-wider">{t("Moves")}</p>
              <p className={`text-base font-black tabular-nums ${moves <= 3 ? "text-rose-700" : ""}`}>{moves}</p>
            </div>
            <button
              onClick={() => setShowHelp(true)}
              className="rounded-xl bg-white/10 p-2 text-amber-200 hover:bg-white/20 active:scale-95 transition cursor-pointer"
              aria-label={t("How to play")}
            >
              <HelpCircle className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Goals */}
        <div className="mx-auto flex w-full max-w-3xl gap-1.5 overflow-x-auto px-3 pb-2 sm:px-4">
          {goals.map((goal) => {
            const value = Math.min(goal.target, progress[goal.id] || 0);
            const done = value >= goal.target;
            return (
              <div
                key={goal.id}
                className={`flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-black transition ${
                  done
                    ? "border-emerald-300/60 bg-emerald-400/25 text-emerald-100"
                    : "border-white/10 bg-white/5 text-white/80"
                }`}
                title={goalLabel(goal, t)}
              >
                <span className="shrink-0">
                  {done ? (
                    <span className="text-sm">✅</span>
                  ) : (
                    <GardenSprite id={goalSprite(goal)} alt={goalLabel(goal, t)} className="h-6 w-6" />
                  )}
                </span>
                <span className="tabular-nums">
                  {value}/{goal.target}
                </span>
              </div>
            );
          })}
          <div className="flex shrink-0 items-center gap-1 rounded-full border border-fuchsia-300/25 bg-fuchsia-500/10 px-2.5 py-1 text-[10px] font-black text-fuchsia-100/80">
            <Sparkles className="h-3 w-3" /> {t("Combine power-ups!")}
          </div>
        </div>
      </header>

      {/* Board area */}
      <div className="relative z-10 flex min-h-0 flex-1 items-center justify-center px-2 py-2 sm:py-4">
        <div className="w-full max-w-[min(94vw,560px)]">
          <div className="rounded-[26px] border border-emerald-300/20 bg-[#0b2a1c]/90 p-1.5 shadow-[0_24px_60px_rgba(0,0,0,0.55)] sm:p-2">
            <div className="grid grid-cols-8 gap-1 touch-none select-none sm:gap-1.5">
              {board.map((row, r) =>
                row.map((cell, c) => (
                  <BoardCell
                    key={`${r}-${c}`}
                    r={r}
                    c={c}
                    cell={cell}
                    selected={!!selected && selected.r === r && selected.c === c}
                    clearing={clearing.has(keyOf(r, c))}
                    settling={settling}
                    disabled={phase !== "playing" || busy}
                    onClick={() => handleCellClick(r, c)}
                    onSwipe={(dr, dc) => handleSwipe(r, c, dr, dc)}
                  />
                ))
              )}
            </div>
          </div>
          <p className="mx-auto mt-2 block w-fit rounded-full bg-[#081c15]/60 px-3 py-1 text-center text-[9px] font-bold text-emerald-50/80">
            {t("Swipe or tap two neighbours to swap · tap a power-up to fire it.")}
          </p>
        </div>

        {notice && (
          <div className="pointer-events-none absolute bottom-4 left-1/2 z-30 -translate-x-1/2 rounded-full border border-amber-300/40 bg-[#081c15]/95 px-4 py-1.5 text-center text-[11px] font-black text-amber-200 shadow-xl">
            {notice}
          </div>
        )}
      </div>

      {/* Intro */}
      {phase === "intro" && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-md rounded-3xl border border-emerald-300/30 bg-[#0b2418] p-5 text-center shadow-2xl">
            <button
              onClick={onClose}
              className="absolute right-3 top-3 rounded-full bg-white/10 p-1.5 text-white/70 hover:bg-white/20 cursor-pointer"
              aria-label={t("Close Garden Match")}
            >
              <X className="h-4 w-4" />
            </button>
            <div className="flex items-center justify-center gap-2">
              <GardenSprite id="leaf" className="h-11 w-11" />
              <GardenSprite id="goldenBone" className="h-11 w-11" />
              <Sparkles className="h-8 w-8 text-amber-300" />
            </div>
            <p className="mt-2 text-[10px] font-black uppercase tracking-[0.3em] text-emerald-300/80">
              {t("Level {n}", { n: levelIndex + 1 })}
            </p>
            <h2 className="mt-1 text-2xl font-black text-white">{t(level.name)}</h2>
            <p className="mt-1 text-xs font-bold text-emerald-100/70">{t(level.subtitle)}</p>

            <div className="mt-4 grid grid-cols-2 gap-2">
              {goals.map((goal) => (
                <div key={goal.id} className="flex items-center gap-2 rounded-2xl bg-white/5 px-3 py-2 text-left">
                  <GardenSprite id={goalSprite(goal)} alt={goalLabel(goal, t)} className="h-9 w-9 shrink-0" />
                  <div className="min-w-0">
                    <p className="truncate text-[10px] font-black text-white/90">{goalLabel(goal, t)}</p>
                    <p className="text-[10px] font-bold text-emerald-200/70">{t("Goal: {n}", { n: goal.target })}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-4 rounded-2xl bg-emerald-950/70 p-3 text-left">
              <p className="mb-1.5 flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-emerald-300/80">
                <Info className="h-3 w-3" /> {t("Make power-ups")}
              </p>
              <ul className="space-y-1 text-[10px] font-bold text-emerald-100/70">
                <li className="flex items-center gap-1.5">
                  <GardenSprite id="rocket" className="h-7 w-7 shrink-0" /> {t("4 in a row → Rocket (clears a line)")}
                </li>
                <li className="flex items-center gap-1.5">
                  <GardenSprite id="propeller" className="h-7 w-7 shrink-0" /> {t("2×2 square → Propeller (clears a 3×3)")}
                </li>
                <li className="flex items-center gap-1.5">
                  <GardenSprite id="bomb" className="h-7 w-7 shrink-0" /> {t("L / T shape → Bomb (clears a 3×3)")}
                </li>
                <li className="flex items-center gap-1.5">
                  <GardenSprite id="rainbow" className="h-7 w-7 shrink-0" /> {t("5 in a row → Rainbow (clears a colour)")}
                </li>
                <li className="flex items-center gap-1.5 text-amber-200/80">
                  <Sparkles className="h-4 w-4 shrink-0" /> {t("Swap two power-ups to combine them!")}
                </li>
              </ul>
            </div>

            <div className="mt-4 flex items-center justify-center gap-2 text-[11px] font-black text-amber-200">
              <Trophy className="h-4 w-4" /> {t("{moves} moves to finish every goal", { moves: level.moves })}
            </div>
            <p className="mt-1 text-center text-[10px] font-bold text-emerald-200/60">
              {t("Swipe to swap · tap a power-up to use it")}
            </p>

            <button
              onClick={startPlaying}
              className="mt-4 w-full rounded-2xl bg-gradient-to-r from-emerald-500 to-lime-500 px-4 py-3 text-sm font-black text-emerald-950 shadow-lg active:scale-95 transition cursor-pointer"
            >
              {t("Start matching, {dog}!", { dog: dogName })}
            </button>
          </div>
        </div>
      )}

      {/* Results */}
      {phase !== "intro" && result && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-3xl border border-amber-300/30 bg-[#0b2418] p-5 text-center shadow-2xl">
            <div className="text-4xl">{result.won ? "🏆🌿" : "🥺🌱"}</div>
            <h2 className="mt-2 text-xl font-black text-white">
              {result.won ? t("Garden cleared!") : t("Out of moves!")}
            </h2>
            <p className="mt-1 text-xs font-bold text-emerald-100/70">
              {result.won
                ? t("{dog} is so proud of that tidy garden!", { dog: dogName })
                : t("Almost — the weeds win this round. Try again!")}
            </p>

            {result.won && (
              <div className="mt-3 flex items-center justify-center gap-1">
                {[0, 1, 2].map((i) => (
                  <Star
                    key={i}
                    className={`h-8 w-8 ${i < starsForDisplay ? "fill-amber-300 text-amber-300" : "text-white/15"}`}
                  />
                ))}
              </div>
            )}

            <div className="mt-3 grid grid-cols-2 gap-2 text-left">
              <div className="rounded-2xl bg-white/5 px-3 py-2">
                <p className="text-[9px] font-black uppercase tracking-wider text-white/40">{t("Score")}</p>
                <p className="text-lg font-black tabular-nums text-amber-200">{score}</p>
              </div>
              <div className="rounded-2xl bg-white/5 px-3 py-2">
                <p className="text-[9px] font-black uppercase tracking-wider text-white/40">{t("Reward")}</p>
                <p className="text-lg font-black text-amber-200">🪙 +{result.coins}</p>
              </div>
            </div>

            <div className="mt-4 space-y-2">
              {result.won && levelIndex < MATCH_LEVELS.length - 1 && (
                <button
                  onClick={() => beginLevel(levelIndex + 1)}
                  className="w-full rounded-2xl bg-gradient-to-r from-emerald-500 to-lime-500 px-4 py-2.5 text-sm font-black text-emerald-950 shadow-lg active:scale-95 transition cursor-pointer"
                >
                  {t("Next level →")}
                </button>
              )}
              <button
                onClick={() => beginLevel(result.won && levelIndex >= MATCH_LEVELS.length - 1 ? 0 : levelIndex)}
                className="w-full rounded-2xl border border-white/15 bg-white/10 px-4 py-2.5 text-xs font-black text-white hover:bg-white/15 active:scale-95 transition cursor-pointer"
              >
                {result.won ? t("Replay this level") : t("Try again")}
              </button>
              <button
                onClick={onClose}
                className="w-full rounded-2xl px-4 py-2 text-[11px] font-black text-white/50 hover:text-white/80 transition cursor-pointer"
              >
                {t("Back to the park")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Help */}
      {showHelp && (
        <div
          className="absolute inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
          onClick={() => setShowHelp(false)}
        >
          <div
            className="w-full max-w-sm rounded-3xl border border-emerald-300/30 bg-[#0b2418] p-5 text-left shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-white">🌿 {t("How to play")}</h3>
              <button
                onClick={() => setShowHelp(false)}
                className="rounded-full bg-white/10 p-1.5 text-white/70 hover:bg-white/20 cursor-pointer"
                aria-label={t("Close help")}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <ul className="mt-3 space-y-1.5 text-[11px] font-bold leading-relaxed text-emerald-100/75">
              <li>{t("• Swipe a piece or tap two neighbours to swap them.")}</li>
              <li>{t("• Tap a power-up to fire it immediately — no match needed.")}</li>
              <li>{t("• Swipe a power-up onto another to combine their blasts.")}</li>
              <li>{t("• Match 3 or more to clear pieces and refill the board.")}</li>
              <li>{t("• 4 in a row makes a Rocket; 2×2 makes a Propeller.")}</li>
              <li>{t("• L/T shapes make Bombs; 5 in a row makes a Rainbow.")}</li>
              <li>{t("• Grass, ice, chains and crates clear when matched or blasted.")}</li>
              <li>{t("• Golden bones fall to the bottom row to be collected — you can swap them sideways too.")}</li>
              <li>{t("• Finish every goal before the moves run out.")}</li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
};

/* ------------------------------------------------------------------ cell */

interface BoardCellProps {
  r: number;
  c: number;
  cell: Cell;
  selected: boolean;
  clearing: boolean;
  settling: boolean;
  disabled: boolean;
  onClick: () => void;
  onSwipe: (dr: number, dc: number) => void;
}

const BoardCell: React.FC<BoardCellProps> = ({
  r,
  c,
  cell,
  selected,
  clearing,
  settling,
  disabled,
  onClick,
  onSwipe,
}) => {
  const t = useT();
  const tile = cell.tile;
  const special = tile?.special ?? null;
  const overlay = cell.overlay;
  const pointerStart = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);
  const cellTint =
    tile?.kind === "goldenBone"
      ? "from-[#fff1b8] to-[#e9b949]"
      : special
      ? "from-[#fff3c8] to-[#e8c27b]"
      : "from-[#fbf1d9] to-[#d9bc86]";

  return (
    <button
      type="button"
      onClick={() => {
        if (swiped.current) {
          swiped.current = false;
          return;
        }
        onClick();
      }}
      onPointerDown={(event) => {
        pointerStart.current = { x: event.clientX, y: event.clientY };
        swiped.current = false;
        try {
          event.currentTarget.setPointerCapture(event.pointerId);
        } catch {
          // Pointer capture is best-effort.
        }
      }}
      onPointerUp={(event) => {
        const start = pointerStart.current;
        pointerStart.current = null;
        if (!start) return;
        const dx = event.clientX - start.x;
        const dy = event.clientY - start.y;
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 16) return;
        swiped.current = true;
        const horizontal = Math.abs(dx) >= Math.abs(dy);
        onSwipe(horizontal ? 0 : dy > 0 ? 1 : -1, horizontal ? (dx > 0 ? 1 : -1) : 0);
      }}
      onPointerCancel={() => {
        pointerStart.current = null;
      }}
      disabled={disabled}
      aria-label={
        cell.blocker
          ? t("Crate")
          : tile
          ? `${t("Row {r}, column {c}", { r: r + 1, c: c + 1 })}: ${t(PIECE_LABEL[tile.kind as PieceKind] || "Golden bone")}`
          : t("Empty garden plot")
      }
      className={`group relative aspect-square touch-none rounded-lg outline-none transition-transform ${
        selected ? "z-10 ring-4 ring-amber-300 ring-offset-1 ring-offset-[#0b2a1c]" : ""
      } ${clearing ? "gm-pop" : ""} ${settling && !clearing ? "gm-settle" : ""} ${
        disabled ? "cursor-default" : "cursor-pointer active:scale-95"
      }`}
    >
      {cell.blocker ? (
        <div className="relative flex h-full w-full items-center justify-center rounded-lg bg-gradient-to-br from-[#6b4423] to-[#3a2411] p-[2px] shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_2px_5px_rgba(0,0,0,0.4)]">
          <GardenSprite id="crate" alt={t("Crate")} className="h-full w-full" />
          {cell.blockerHp > 1 && (
            <span className="absolute right-0.5 top-0.5 rounded bg-amber-200 px-1 text-[8px] font-black leading-4 text-amber-950">
              {cell.blockerHp}
            </span>
          )}
        </div>
      ) : tile ? (
        <div
          className={`relative flex h-full w-full items-center justify-center overflow-hidden rounded-lg bg-gradient-to-br shadow-[inset_0_1px_0_rgba(255,255,255,0.6),0_2px_4px_rgba(0,0,0,0.28)] ${cellTint} ${
            tile.kind === "goldenBone" ? "gm-golden" : ""
          }`}
        >
          {tile.kind === "goldenBone" && (
            <span className="pointer-events-none absolute inset-0 rounded-lg bg-[radial-gradient(circle,rgba(255,224,138,0.9)_0%,rgba(255,183,3,0)_68%)]" />
          )}
          <GardenSprite
            id={tile.special ? SPECIAL_SPRITE[tile.special] : PIECE_SPRITE[tile.kind]}
            alt={tile.special ? tile.special : PIECE_LABEL[tile.kind as PieceKind]}
            className={`relative z-10 h-full w-full drop-shadow-[0_3px_3px_rgba(0,0,0,0.32)] ${
              tile.special === "rocketH" ? "rotate-90" : ""
            } ${tile.kind === "goldenBone" ? "gm-float" : ""}`}
          />
          {special && (
            <span className="pointer-events-none absolute inset-0 rounded-lg ring-2 ring-amber-200/70" />
          )}
        </div>
      ) : (
        <div className="h-full w-full rounded-lg border border-emerald-300/10 bg-emerald-950/60" />
      )}

      {/* Grass overlay — tufts creeping over the piece */}
      {overlay === "grass" && (
        <>
          <span className="pointer-events-none absolute inset-0 rounded-lg bg-emerald-500/15 ring-2 ring-inset ring-emerald-400/70" />
          <GardenSprite
            id="grass"
            alt={t("Grass")}
            className="pointer-events-none absolute -bottom-1 left-0 h-[58%] w-[58%] drop-shadow-[0_2px_2px_rgba(0,0,0,0.3)]"
          />
          <GardenSprite
            id="grass"
            alt={t("Grass")}
            className="pointer-events-none absolute -bottom-1 right-0 h-[48%] w-[48%] -scale-x-100 opacity-90"
          />
        </>
      )}
      {/* Ice overlay — translucent frost slab */}
      {overlay === "ice" && (
        <GardenSprite
          id="ice"
          alt={t("Ice")}
          className="pointer-events-none absolute inset-0 h-full w-full opacity-90 drop-shadow-[0_1px_2px_rgba(14,165,233,0.4)]"
        />
      )}
      {/* Chain overlay — metal links locking the piece */}
      {overlay === "chain" && (
        <GardenSprite
          id="chain"
          alt={t("Chain")}
          className="pointer-events-none absolute inset-0 h-full w-full drop-shadow-[0_2px_2px_rgba(0,0,0,0.55)]"
        />
      )}
    </button>
  );
};
