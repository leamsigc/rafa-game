import React, { useCallback, useEffect, useRef, useState } from "react";
import { Bot, Heart, Swords, Trophy, Users, RefreshCw } from "lucide-react";
import { useT } from "../i18n/I18nContext";
import { sound } from "../../utils/audio";
import type { HappyCard } from "./cardCatalog";
import { CARD_TIER, cardBattleStats, tierForCard, type CardAttack } from "./cardBattle";
import { HappyCardView } from "./HappyCardView";
import { recordBattle } from "./collectionStore";

type BattleMode = "computer" | "friend";
type Phase = "mode" | "pick" | "handoff" | "battle" | "result";
type Side = 0 | 1;

interface Floater {
  id: number;
  side: Side;
  text: string;
  kind: "damage" | "crit" | "miss";
}

interface CollectionBattleProps {
  ownedCards: HappyCard[];
  onEarnCoins: (n: number) => void;
}

const WIN_COINS = 50;
const CONSOLATION_COINS = 10;

function randInt(min: number, max: number): number {
  return min + Math.floor(Math.random() * (max - min + 1));
}

interface RollResult {
  miss: boolean;
  dmg: number;
  crit: boolean;
}

function rollAttack(attack: CardAttack): RollResult {
  if (Math.random() > attack.accuracy) return { miss: true, dmg: 0, crit: false };
  let dmg = randInt(attack.min, attack.max);
  const crit = Math.random() < 0.1;
  if (crit) dmg = Math.round(dmg * 1.5);
  return { miss: false, dmg, crit };
}

/**
 * Turn-based 1-card duels with the 100 Happy Cards: pick a card, trade
 * attacks with basic + special moves, KO the other card to win. Play against
 * the computer or a friend on the same screen.
 */
export const CollectionBattle: React.FC<CollectionBattleProps> = ({
  ownedCards,
  onEarnCoins,
}) => {
  const t = useT();
  const [mode, setMode] = useState<BattleMode>("computer");
  const [phase, setPhase] = useState<Phase>("mode");
  const [picking, setPicking] = useState<Side>(0);
  const [picks, setPicks] = useState<[HappyCard | null, HappyCard | null]>([null, null]);
  const [hp, setHp] = useState<[number, number]>([0, 0]);
  // Mirror of `hp` for the attack callback: keeps the KO check out of the
  // setHp updater (updater functions must stay pure — StrictMode runs them twice).
  const hpRef = useRef<[number, number]>([0, 0]);
  const [active, setActive] = useState<Side>(0);
  const [winner, setWinner] = useState<Side | null>(null);
  const [floaters, setFloaters] = useState<Floater[]>([]);
  const [log, setLog] = useState<string>("");
  const busyRef = useRef(false);
  const floaterId = useRef(0);

  const stats0 = picks[0] ? cardBattleStats(picks[0]!) : null;
  const stats1 = picks[1] ? cardBattleStats(picks[1]!) : null;

  const sideName = (side: Side): string => {
    if (mode === "computer") return side === 0 ? t("You") : t("Computer");
    return side === 0 ? t("Player 1") : t("Player 2");
  };

  const startPick = (nextMode: BattleMode) => {
    sound.playButtonTap();
    setMode(nextMode);
    setPicks([null, null]);
    setWinner(null);
    setPicking(0);
    setPhase("pick");
  };

  const addFloater = (side: Side, text: string, kind: Floater["kind"]) => {
    const id = ++floaterId.current;
    setFloaters((prev) => [...prev, { id, side, text, kind }]);
    window.setTimeout(() => {
      setFloaters((prev) => prev.filter((f) => f.id !== id));
    }, 1100);
  };

  const finishBattle = useCallback(
    (loser: Side) => {
      const winSide: Side = loser === 0 ? 1 : 0;
      setWinner(winSide);
      setPhase("result");
      if (mode === "computer") {
        recordBattle(winSide === 0);
        if (winSide === 0) {
          onEarnCoins(WIN_COINS);
          sound.playRewardFanfare();
        } else {
          onEarnCoins(CONSOLATION_COINS);
        }
      } else {
        sound.playRewardFanfare();
      }
    },
    [mode, onEarnCoins]
  );

  const attack = useCallback(
    (side: Side, attackIndex: 0 | 1) => {
      const attacker = picks[side];
      const defenderCard = picks[side === 0 ? 1 : 0];
      if (!attacker || !defenderCard || busyRef.current) return;
      if (phase !== "battle" || winner !== null || active !== side) return;
      const attackDef = cardBattleStats(attacker).attacks[attackIndex];
      const roll = rollAttack(attackDef);
      busyRef.current = true;
      sound.playButtonTap();

      const defender: Side = side === 0 ? 1 : 0;
      setLog(
        t("{name} uses {attack}!", {
          name: sideName(side),
          attack: t(attackDef.nameKey),
        })
      );

      if (roll.miss) {
        addFloater(defender, t("missed!"), "miss");
        sound.playBark("low");
      } else {
        addFloater(defender, `-${roll.dmg}${roll.crit ? "!" : ""}`, roll.crit ? "crit" : "damage");
        if (roll.crit) sound.playCrunch();
        else sound.playSelectDing();

        const next: [number, number] = [...hpRef.current] as [number, number];
        next[defender] = Math.max(0, next[defender] - roll.dmg);
        hpRef.current = next;
        setHp(next);
        if (next[defender] <= 0) {
          window.setTimeout(() => finishBattle(defender), 550);
        } else {
          window.setTimeout(() => setActive(defender), 420);
        }
      }

      window.setTimeout(() => {
        busyRef.current = false;
      }, 620);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [picks, phase, winner, active, finishBattle]
  );

  // Computer takes its turn automatically.
  useEffect(() => {
    if (phase !== "battle" || mode !== "computer" || active !== 1 || winner !== null) return;
    const id = window.setTimeout(() => {
      const card = picks[1];
      if (!card) return;
      const stats = cardBattleStats(card);
      // The computer mixes it up: mostly basic, sometimes the risky special.
      const idx: 0 | 1 = Math.random() < 0.35 ? 1 : 0;
      attack(1, idx);
    }, 950);
    return () => window.clearTimeout(id);
  }, [phase, mode, active, winner, picks, attack]);

  const handlePick = (card: HappyCard) => {
    sound.playSelectDing();
    if (mode === "computer") {
      if (picking === 0) {
        const aiCard = ownedCards[Math.floor(Math.random() * ownedCards.length)] ?? card;
        startBattle(card, aiCard);
      }
      return;
    }
    // Friend mode: P1 picks, then hand the device over for P2.
    if (picking === 0) {
      setPicks([card, null]);
      setPicking(1);
      setPhase("handoff");
    } else {
      startBattle(picks[0]!, card);
    }
  };

  const startBattle = (card0: HappyCard, card1: HappyCard) => {
    const s0 = cardBattleStats(card0);
    const s1 = cardBattleStats(card1);
    setPicks([card0, card1]);
    setHp([s0.hp, s1.hp]);
    hpRef.current = [s0.hp, s1.hp];
    setActive(0);
    setWinner(null);
    setFloaters([]);
    setLog(t("{name} starts! {card} — go!", { name: t("You"), card: card0.name }));
    setPhase("battle");
  };

  // ── Render ───────────────────────────────────────────────────────────────

  if (ownedCards.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 py-14 text-center">
        <Swords className="h-10 w-10 text-slate-300" />
        <p className="text-sm font-black text-slate-500">
          {t("Collect at least one card to start dueling!")}
        </p>
      </div>
    );
  }

  if (phase === "mode") {
    return (
      <div className="flex flex-col items-center gap-4 py-8">
        <Swords className="h-12 w-12 text-violet-400" />
        <h3 className="text-lg font-black text-slate-800">{t("Card Duels")}</h3>
        <p className="max-w-xs text-center text-[11px] font-bold text-slate-500">
          {t(
            "Every Happy Card can battle! Rarer cards hit harder — KO the other card to win. Win duels against the computer to earn coins."
          )}
        </p>
        <div className="flex w-full max-w-xs flex-col gap-2">
          <button
            onClick={() => startPick("computer")}
            className="flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-violet-600 to-fuchsia-500 px-4 py-3 text-sm font-black text-white shadow-lg cursor-pointer active:scale-95 transition"
          >
            <Bot className="h-5 w-5" /> {t("Battle the computer")}
          </button>
          <button
            onClick={() => startPick("friend")}
            className="flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-sky-500 to-emerald-500 px-4 py-3 text-sm font-black text-white shadow-lg cursor-pointer active:scale-95 transition"
          >
            <Users className="h-5 w-5" /> {t("Friend — one screen")}
          </button>
        </div>
      </div>
    );
  }

  if (phase === "handoff") {
    return (
      <div className="flex flex-col items-center gap-4 py-12 text-center">
        <Users className="h-12 w-12 text-sky-500" />
        <h3 className="text-lg font-black text-slate-800">{t("Pass the device!")}</h3>
        <p className="text-[11px] font-bold text-slate-500">
          {t("Player 1 picked in secret. Hand over to Player 2 for the secret pick.")}
        </p>
        <button
          onClick={() => {
            sound.playButtonTap();
            setPhase("pick");
          }}
          className="rounded-full bg-gradient-to-r from-sky-500 to-emerald-500 px-8 py-3 text-sm font-black text-white shadow-lg cursor-pointer active:scale-95 transition"
        >
          {t("I'm Player 2 — show my cards!")}
        </button>
      </div>
    );
  }

  if (phase === "pick") {
    return (
      <div className="flex min-h-0 flex-col gap-3 py-2">
        <p className="text-center text-sm font-black text-slate-800">
          {mode === "computer"
            ? t("Pick your card!")
            : picking === 0
            ? t("Player 1, pick your card!")
            : t("Player 2, pick your card!")}
        </p>
        <div className="grid max-h-[46vh] grid-cols-3 gap-2 overflow-y-auto pb-2 sm:grid-cols-4">
          {ownedCards.map((c) => (
            <HappyCardView
              key={c.id}
              card={c}
              owned
              count={0}
              showStats
              onClick={() => handlePick(c)}
            />
          ))}
        </div>
      </div>
    );
  }

  // battle + result share the arena layout
  const c0 = picks[0];
  const c1 = picks[1];
  if (!c0 || !c1 || !stats0 || !stats1) return null;

  const hpPct = (side: Side) => {
    const max = side === 0 ? stats0.hp : stats1.hp;
    return max > 0 ? Math.round((hp[side] / max) * 100) : 0;
  };

  const hpPanel = (side: Side) => {
    const card = side === 0 ? c0 : c1;
    const stats = side === 0 ? stats0 : stats1;
    const style = CARD_TIER[tierForCard(card)];
    return (
      <div
        className={`flex-1 rounded-2xl border-2 p-2 transition ${
          active === side && phase === "battle"
            ? "border-amber-400 bg-amber-50 shadow-lg"
            : "border-white/20 bg-white/10"
        }`}
      >
        <div className="flex items-center justify-between gap-1">
          <p className="truncate text-[10px] font-black text-white">{sideName(side)}</p>
          <span className={`rounded-full border px-1.5 py-px text-[8px] font-black ${style.chip}`}>
            {t(style.labelKey)}
          </span>
        </div>
        <p className="truncate text-[9px] font-bold text-white/70">{card.name}</p>
        <div className="mt-1 h-3 w-full overflow-hidden rounded-full bg-black/40">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              hpPct(side) > 50
                ? "bg-gradient-to-r from-lime-400 to-emerald-400"
                : hpPct(side) > 25
                ? "bg-gradient-to-r from-amber-400 to-orange-400"
                : "bg-gradient-to-r from-rose-500 to-red-500"
            }`}
            style={{ width: `${hpPct(side)}%` }}
          />
        </div>
        <p className="mt-0.5 flex items-center gap-1 text-[9px] font-black text-white/90">
          <Heart className="h-2.5 w-2.5 text-rose-400" />
          {hp[side]}/{stats.hp}
        </p>
      </div>
    );
  };

  const arenaCard = (side: Side) => {
    const card = side === 0 ? c0 : c1;
    const isAttacking = active === side && phase === "battle";
    return (
      <div className="relative w-24 sm:w-32">
        <HappyCardView card={card} owned showStats className="w-full" />
        {floaters
          .filter((f) => f.side === side)
          .map((f) => (
            <span
              key={f.id}
              className={`pointer-events-none absolute -top-3 left-1/2 -translate-x-1/2 animate-bounce text-lg font-black drop-shadow-lg ${
                f.kind === "crit"
                  ? "text-amber-300"
                  : f.kind === "miss"
                  ? "text-sky-300"
                  : "text-rose-400"
              }`}
            >
              {f.kind === "crit" ? `${f.text} ${t("CRIT!")}` : f.text}
            </span>
          ))}
        {isAttacking && (
          <span className="pointer-events-none absolute -inset-1 rounded-2xl ring-4 ring-amber-300/70 animate-pulse" />
        )}
      </div>
    );
  };

  const turnCard = active === 0 ? c0 : c1;
  const turnStats = active === 0 ? stats0 : stats1;
  const canAct =
    phase === "battle" &&
    winner === null &&
    (mode === "friend" || active === 0) &&
    !busyRef.current;

  return (
    <div className="flex flex-col gap-3 py-2">
      {/* HP bars up top */}
      <div className="flex items-stretch gap-2">
        {hpPanel(0)}
        <div className="flex items-center px-1 text-white/60">
          <Swords className="h-4 w-4" />
        </div>
        {hpPanel(1)}
      </div>

      {/* Arena */}
      <div className="relative flex items-center justify-between gap-2 rounded-3xl bg-gradient-to-b from-[#241a45] to-[#160f2e] px-3 py-4">
        {arenaCard(0)}
        <span className="text-xl">⚔️</span>
        {arenaCard(1)}
      </div>

      {/* Log line */}
      <p className="min-h-[16px] text-center text-[10px] font-black text-slate-500">{log}</p>

      {phase === "battle" && winner === null && (
        <div className="flex flex-col gap-2">
          <p className="text-center text-[10px] font-black uppercase tracking-widest text-violet-500">
            {mode === "computer" && active === 1
              ? t("Computer is thinking…")
              : mode === "computer"
              ? t("Your turn — pick an attack")
              : t("{name}'s turn — pick an attack", { name: sideName(active) })}
          </p>
          <div className="flex gap-2">
            {turnStats.attacks.map((att, i) => {
              const disabled = !canAct || (mode === "computer" && active === 1);
              return (
                <button
                  key={att.nameKey}
                  disabled={disabled}
                  onClick={() => attack(active, i as 0 | 1)}
                  className={`flex-1 rounded-2xl px-3 py-2.5 text-xs font-black shadow-lg transition cursor-pointer active:scale-95 ${
                    i === 0
                      ? "bg-gradient-to-r from-sky-500 to-indigo-500 text-white"
                      : "bg-gradient-to-r from-amber-400 to-orange-500 text-amber-950"
                  } ${disabled ? "opacity-40 cursor-not-allowed" : "hover:brightness-110"}`}
                >
                  <span className="flex items-center justify-center gap-1.5">
                    <Swords className="h-3.5 w-3.5" />
                    {t(att.nameKey)}
                  </span>
                  <span className="mt-0.5 block text-[9px] font-bold opacity-80">
                    {att.min}–{att.max} dmg
                    {att.accuracy < 1 ? ` · ${Math.round(att.accuracy * 100)}% hit` : ""}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {phase === "result" && winner !== null && (
        <div className="flex flex-col items-center gap-3 rounded-3xl bg-gradient-to-b from-amber-50 to-orange-50 border-2 border-amber-300 p-4 text-center">
          <Trophy className="h-10 w-10 text-amber-500" />
          <h4 className="text-base font-black text-slate-800">
            {mode === "computer"
              ? winner === 0
                ? t("You win the duel!")
                : t("The computer wins this time!")
              : t("Player {n} wins the duel!", { n: winner + 1 })}
          </h4>
          {mode === "computer" && (
            <p className="text-[11px] font-black text-amber-700">
              {winner === 0
                ? t("+{coins} coins!", { coins: WIN_COINS })
                : t("+{coins} coins for trying!", { coins: CONSOLATION_COINS })}
            </p>
          )}
          <div className="flex w-full max-w-xs gap-2">
            <button
              onClick={() => {
                sound.playButtonTap();
                setPicks([null, null]);
                setWinner(null);
                setPicking(0);
                setPhase("pick");
              }}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-500 px-4 py-2.5 text-xs font-black text-white shadow-lg cursor-pointer active:scale-95 transition"
            >
              <RefreshCw className="h-3.5 w-3.5" /> {t("Rematch")}
            </button>
            <button
              onClick={() => {
                sound.playButtonTap();
                setPhase("mode");
              }}
              className="flex-1 rounded-xl bg-white px-4 py-2.5 text-xs font-black text-slate-600 border border-slate-200 cursor-pointer active:scale-95 transition"
            >
              {t("Change mode")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
