import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  X, Swords, RotateCcw, Coins, Sparkles,
  Bone, Heart, Flag,
} from "lucide-react";
import { TouchJoystick } from "../../components/TouchJoystick";
import type { DogBreed } from "../../types/pet";
import { sound } from "../../utils/audio";
import { useT, type TranslateFn } from "../i18n/I18nContext";
import { DungeonIslandWorld, type DungeonWorldId, type NearbySpot } from "./DungeonIslandWorld";
import { GoldenBoneCutscene } from "./GoldenBoneCutscene";
import { SIDE_QUESTS, SIDE_QUEST_TOTAL, type SideQuestDef } from "./sideQuests";

type Phase = "slots" | "launching" | "title" | "world" | "flying" | "ending";
type QuestId = "boss" | "sneaky" | "cow";
type SaveSlot = 1 | 2 | 3;

const DUNGEON_SLOT_KEY = "doghouse_dungeon_slot_v1";

interface SlotInfo {
  lastPlayed?: number;
  bestQuests?: number;
  bestWorld?: DungeonWorldId;
}

const slotStorageKey = (n: SaveSlot) => `doghouse_dungeon_slot_${n}_v1`;

function readSlotInfo(n: SaveSlot): SlotInfo {
  try {
    const raw = localStorage.getItem(slotStorageKey(n));
    return raw ? (JSON.parse(raw) as SlotInfo) : {};
  } catch {
    return {};
  }
}

function writeSlotInfo(n: SaveSlot, info: SlotInfo) {
  try {
    localStorage.setItem(slotStorageKey(n), JSON.stringify(info));
  } catch {
    // Storage disabled — the slot still works for this session.
  }
}

function readActiveSlot(): SaveSlot {
  try {
    const n = Number(localStorage.getItem(DUNGEON_SLOT_KEY));
    return n === 2 || n === 3 ? n : 1;
  } catch {
    return 1;
  }
}

function formatSlotDate(ts: number | undefined, t: TranslateFn): string {
  if (!ts) return t("New adventure");
  try {
    return t("Last played {date}", {
      date: new Date(ts).toLocaleDateString(undefined, { month: "short", day: "numeric" }),
    });
  } catch {
    return t("New adventure");
  }
}

interface DungeonAdventureProps {
  dogName: string;
  dogBreed: DogBreed;
  collarColor?: string;
  level: number;
  onExit: () => void;
  onRewards: (coins: number, xp: number) => void;
  /** First flight to the Snow Village pays out the Hero Shield + coins. */
  onFlightReward?: (coins: number, accessoryId: string) => void;
}

const QUEST_INFO: Record<DungeonWorldId, Record<QuestId, { title: string; giver: string; hint: string }>> = {
  green: {
    boss: { title: "Save your brother", giver: "The guarding pup", hint: "Cross the bridge into the cave and defeat the Cave Golem." },
    sneaky: { title: "Find the sneaky pup", giver: "The nervous pup", hint: "Chase the little dog through the trees." },
    cow: { title: "Milk the cow", giver: "Farmer Biscuit", hint: "Visit the farm and milk Bessie." },
  },
  snow: {
    boss: { title: "Defeat the Snow Golem", giver: "The shivering pup", hint: "Cross the ice bridge into the frosty cave." },
    sneaky: { title: "Find the lost snow pup", giver: "The nervous pup", hint: "Chase him through the snowy pines." },
    cow: { title: "Warm the village fire", giver: "Farmer Frost", hint: "Light the magic fire at the farm." },
  },
};

const hintsFor = (world: DungeonWorldId): Record<string, { name: string; lines: string[] }> => ({
  npc_boss: world === "snow"
    ? { name: "Shivering pup", lines: ["The Snow Golem took my brother into the ice cave!", "Cross the bridge — jump on him when he slams the ground!"] }
    : { name: "Guarding pup", lines: ["My brother was kidnapped by the Cave Golem!", "He's across the long bridge, inside the cave. Jump on his back when he smashes the ground!"] },
  npc_sneaky: world === "snow"
    ? { name: "Nervous pup", lines: ["A little snow pup vanished between the pines...", "Catch him and he'll give you a golden bone!"] }
    : { name: "Nervous pup", lines: ["I saw a tiny pup darting between the trees...", "Catch him and he'll reward you with a golden bone!"] },
  npc_farmer: world === "snow"
    ? { name: "Farmer Frost", lines: ["Brrr! The village fire's gone out.", "Light the magic fire by the farm fence to warm everyone up!"] }
    : { name: "Farmer Biscuit", lines: ["Mornin'! Bessie's been waitin' to be milked.", "Pop over to the fence and give her a try."] },
  npc_town1: { name: "Park pup", lines: ["Seven golden bones, chained together, open the Sky Kennel!", "Each quest gives you one. Don't forget to pick them up."] },
  npc_town2: world === "snow"
    ? { name: "Curious pup", lines: ["The Snow Golem spins faster in his second phase.", "Mind the icy edges of the battlefield!"] }
    : { name: "Curious pup", lines: ["The Cave Golem gets faster in his second phase.", "Watch out — he'll spin and bounce off the cave walls!"] },
  npc_town3: { name: "Sleepy pup", lines: ["*yawn* Press A or Space to jump... *zzz*", "The farm is just past the trees, near the fence."] },
});

/**
 * Happy & Dungeons — the full island adventure.
 * The world and quests are self-contained; rewards flow back to the pet stats.
 */
export const DungeonAdventure: React.FC<DungeonAdventureProps> = ({
  dogName, dogBreed, collarColor = "#e11d48", level, onExit, onRewards, onFlightReward,
}) => {
  const t = useT();
  const [phase, setPhase] = useState<Phase>("slots");
  const [launchingSlot, setLaunchingSlot] = useState<SaveSlot | null>(null);
  const [activeSlot, setActiveSlot] = useState<SaveSlot>(() => readActiveSlot());
  const [focusedSlot, setFocusedSlot] = useState<SaveSlot>(() => readActiveSlot());
  const [worldId, setWorldId] = useState<DungeonWorldId>("green");
  const [nearby, setNearby] = useState<NearbySpot | null>(null);
  const [dialogue, setDialogue] = useState<{ name: string; lines: string[]; index: number } | null>(null);
  const [quests, setQuests] = useState<Record<QuestId, "available" | "active" | "done">>({
    boss: "available", sneaky: "available", cow: "available",
  });
  const [bones, setBones] = useState(0);
  const [collected, setCollected] = useState(0);
  const [hearts, setHearts] = useState(3);
  const [bossHp, setBossHp] = useState(3);
  const [bossPhase, setBossPhase] = useState<1 | 2>(1);
  const [bossIntro, setBossIntro] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [planeInfo, setPlaneInfo] = useState<string | null>(null);
  const [loadingBones, setLoadingBones] = useState(false);
  const [sideDone, setSideDone] = useState<string[]>([]);
  const [sideCoins, setSideCoins] = useState(0);
  const [showJobs, setShowJobs] = useState(false);
  const [flightStage, setFlightStage] = useState(0);
  /** Set while the close-up golden-bone cutscene is playing (found count). */
  const [goldenBoneShow, setGoldenBoneShow] = useState<number | null>(null);
  const mountRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<DungeonIslandWorld | null>(null);
  const keys = useRef<Record<string, boolean>>({});
  const joystick = useRef({ x: 0, y: 0 });
  const paid = useRef(false);
  const questsRef = useRef(quests);
  questsRef.current = quests;
  const bonesRef = useRef(bones);
  bonesRef.current = bones;
  const collectedRef = useRef(collected);
  collectedRef.current = collected;
  const bossIntroRef = useRef(bossIntro);
  bossIntroRef.current = bossIntro;
  const loadingRef = useRef(loadingBones);
  loadingRef.current = loadingBones;
  const sideDoneRef = useRef<string[]>(sideDone);
  sideDoneRef.current = sideDone;
  const swipeStart = useRef<number | null>(null);
  const swiped = useRef(false);
  const goldenBoneShowRef = useRef(false);

  const flash = useCallback((text: string) => {
    setToast(text);
    window.setTimeout(() => setToast(null), 2600);
  }, []);

  /** Close-up golden-bone showcase — pauses world input while it plays. */
  const showGoldenBone = useCallback((found: number) => {
    goldenBoneShowRef.current = true;
    setGoldenBoneShow(found);
  }, []);
  const hideGoldenBone = useCallback(() => {
    goldenBoneShowRef.current = false;
    setGoldenBoneShow(null);
  }, []);

  /**
   * Pick a save file. The Switch-style animation plays on the tapped card
   * (it rises, grows and blurs away) before the world-select title appears.
   */
  const chooseSlot = useCallback((n: SaveSlot) => {
    if (launchingSlot !== null) return;
    sound.playSelectDing();
    setActiveSlot(n);
    setLaunchingSlot(n);
    setPhase("launching");
    try {
      localStorage.setItem(DUNGEON_SLOT_KEY, String(n));
    } catch {
      // ignore
    }
    window.setTimeout(() => {
      const info = readSlotInfo(n);
      writeSlotInfo(n, { ...info, lastPlayed: Date.now() });
      setLaunchingSlot(null);
      setPhase("title");
    }, 1080);
  }, [launchingSlot]);

  const slotInfos: Record<SaveSlot, SlotInfo> = {
    1: readSlotInfo(1),
    2: readSlotInfo(2),
    3: readSlotInfo(3),
  };

  /** Finish one of the fifteen dock jobs (only once per island run). */
  const completeSideQuest = useCallback((quest: SideQuestDef) => {
    if (sideDoneRef.current.includes(quest.id)) return;
    const next = [...sideDoneRef.current, quest.id];
    sideDoneRef.current = next;
    setSideDone(next);
    setSideCoins((c) => c + quest.reward);
    sound.playRewardFanfare();
    flash(t("📋 Dock job done: {title} (+{coins} coins)", { title: t(quest.title), coins: quest.reward }));
  }, [flash, t]);

  /* Arrow keys slide the focus across the three save squares. */
  useEffect(() => {
    if (phase !== "slots" && phase !== "launching") return;
    const onKey = (e: KeyboardEvent) => {
      if (launchingSlot !== null) return;
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        sound.playButtonTap();
        const dir = e.key === "ArrowLeft" ? -1 : 1;
        setFocusedSlot((prev) => Math.min(3, Math.max(1, prev + dir)) as SaveSlot);
      } else if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        chooseSlot(focusedSlot);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, launchingSlot, focusedSlot, chooseSlot]);

  const handleSlotPointerDown = (e: React.PointerEvent) => {
    swipeStart.current = e.clientX;
    swiped.current = false;
  };

  const handleSlotPointerUp = (e: React.PointerEvent) => {
    if (swipeStart.current === null) return;
    const dx = e.clientX - swipeStart.current;
    swipeStart.current = null;
    if (Math.abs(dx) > 44) {
      swiped.current = true;
      sound.playButtonTap();
      setFocusedSlot((prev) => Math.min(3, Math.max(1, prev + (dx < 0 ? 1 : -1))) as SaveSlot);
    }
  };

  /** One tap selects a square, a second tap on the selected square opens it. */
  const handleSlotClick = (n: SaveSlot) => {
    if (swiped.current) {
      swiped.current = false;
      return;
    }
    if (launchingSlot !== null) return;
    if (n !== focusedSlot) {
      sound.playButtonTap();
      setFocusedSlot(n);
      return;
    }
    chooseSlot(n);
  };

  /* ------------------------------------------------------------ 3D lifecycle */
  useEffect(() => {
    if (phase !== "world" || !mountRef.current) return;
    const world = new DungeonIslandWorld(mountRef.current, dogBreed, collarColor, worldId);
    worldRef.current = world;
    let lastNearby = "";
    const scan = window.setInterval(() => {
      const n = world.nearby();
      const key = n ? `${n.id}:${n.label}` : "";
      if (key !== lastNearby) { lastNearby = key; setNearby(n); }
      // Stepping off the bridge into the arena starts the golem cinematic.
      if (world.inBossArena() && questsRef.current.boss === "active" && !bossIntroRef.current) {
        bossIntroRef.current = true;
        setBossIntro(true);
        world.bossEntrance();
        setBossHp(3);
        setBossPhase(1);
        window.setTimeout(() => {
          say(worldId === "snow" ? "The Snow Golem" : "The Cave Golem", [
            "I will destroy you.",
            "You will never free your son.",
          ]);
        }, 2300);
      }
      // Boss strike while grounded costs a heart.
      if (world.bossStrike()) {
        const now = Date.now();
        if (!worldRef.current || (worldRef.current as any)._lastHit > now - 1200) return;
        (worldRef.current as any)._lastHit = now;
        setHearts((h) => Math.max(0, h - 1));
      }
      // Landing on the stunned golem damages it automatically (no B press).
      if (world.consumeBossHit()) {
        const hp = world.hitBoss();
        setBossHp(hp);
        setBossPhase(world.bossStage);
        sound.playBark("high");
        if (hp <= 0) {
          world.bossDefeated();
          setQuests((q) => ({ ...q, boss: "done" }));
          grantBone();
          if (worldId === "snow") {
            // The Snow Golem's crown drops one FREE golden bone on top of
            // the quest reward — the seventh link of the chain.
            const crown = bonesRef.current + 1;
            bonesRef.current = crown;
            setBones(crown);
            sound.playRewardFanfare();
            flash(t("👑 Free crown bone! {found} chained — the Sky Kennel awaits!", { found: crown }));
          }
          window.setTimeout(() => {
            say("Your brother", [
              "You did it! The golem is gone!",
              "Thank you for saving me — I'll run back to my brother's place!",
              "Take this golden bone from the king's crown!",
            ]);
          }, 2600);
        } else {
          setToast(t("💥 Stomp! {hits} hits left — wait for it to fall again!", { hits: hp }));
          window.setTimeout(() => setToast(null), 2200);
        }
      }
    }, 140);
    return () => {
      window.clearInterval(scan);
      world.dispose();
      worldRef.current = null;
    };
  }, [phase, dogBreed, collarColor, worldId]);

  /* --------------------------------------------------------------- movement */
  useEffect(() => {
    if (phase !== "world") return;
    const onKey = (e: KeyboardEvent) => {
      if (goldenBoneShowRef.current) return;
      const k = e.key.toLowerCase();
      keys.current[k] = true;
      if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
      if (k === " ") worldRef.current?.jump();
      if (k === "e" || k === "b" || k === "enter") interact();
    };
    const up = (e: KeyboardEvent) => { keys.current[e.key.toLowerCase()] = false; };
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", up);
    const loop = window.setInterval(() => {
      if (goldenBoneShowRef.current) {
        worldRef.current?.setInput(0, 0);
        return;
      }
      const right = keys.current.d || keys.current.arrowright ? 1 : 0;
      const left = keys.current.a || keys.current.arrowleft ? 1 : 0;
      const forward = keys.current.w || keys.current.arrowup ? 1 : 0;
      const back = keys.current.s || keys.current.arrowdown ? 1 : 0;
      worldRef.current?.setInput(joystick.current.x || right - left, joystick.current.y || forward - back);
    }, 40);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", up);
      window.clearInterval(loop);
    };
  }, [phase]);

  /* -------------------------------------------------------------- dialogues */
  const say = (name: string, lines: string[]) => setDialogue({ name, lines, index: 0 });
  const nextLine = () => {
    if (!dialogue) return;
    if (dialogue.index + 1 < dialogue.lines.length) {
      setDialogue({ ...dialogue, index: dialogue.index + 1 });
    } else setDialogue(null);
  };

  const grantBone = () => {
    const next = bonesRef.current + 1;
    setBones(next);
    bonesRef.current = next;
    // The chain never resets between lands; each grant reveals the next
    // bone mesh waiting on this island's ground.
    worldRef.current?.showNextBone();
    sound.playRewardFanfare();
    flash(t("🦴 Golden bone! {found} chained — pick it up from the ground.", { found: next }));
    showGoldenBone(next);
  };

  /** Load collected bones into the plane; takes off when the island is done. */
  const loadPlaneAndFly = () => {
    const w = worldRef.current;
    if (!w || collectedRef.current <= 0 || loadingRef.current) return;
    loadingRef.current = true;
    setLoadingBones(true);
    w.playPlaneLoading(() => {
      loadingRef.current = false;
      setLoadingBones(false);
      const loaded = collectedRef.current;
      collectedRef.current = 0;
      setCollected(0);
      const allDone = Object.values(questsRef.current).every((q) => q === "done");
      if (worldId === "green" && allDone && loaded >= 3) {
        setPlaneInfo(t("✈️ Plane upgraded with {bones} golden bones! Taking off for the Snow Village...", { bones: loaded }));
        sound.playRewardFanfare();
        window.setTimeout(flyToSnow, 1100);
      } else if (worldId === "snow" && allDone && loaded >= 3) {
        // Seven chained bones — the plane is ready for the Sky Kennel.
        setPlaneInfo(t("👑 Seven golden bones chained! The Sky Kennel awaits — adventure complete!"));
        sound.playRewardFanfare();
        window.setTimeout(finish, 2400);
      } else if (allDone) {
        // Quests finished, but some bones never made it into the bag —
        // hand the loaded ones back so the next load can be complete.
        collectedRef.current += loaded;
        setCollected(collectedRef.current);
        // The carry-gag hid a mesh for the flight; put the missing bones
        // back on the ground so the island can never run dry.
        w.restoreBoneMeshes(collectedRef.current);
        setPlaneInfo(t("✈️ Quests all done! Some golden bones are still on the ground — pick them up and load the plane again."));
        sound.playRewardFanfare();
      } else {
        setPlaneInfo(
          t("✈️ Plane upgraded! {bones} chained. {n} more golden bones open the Sky Kennel.", {
            bones: bonesRef.current,
            n: Math.max(0, 7 - bonesRef.current),
          })
        );
        sound.playRewardFanfare();
        flash(t("✈️ The plane roars to life!"));
      }
    });
  };

  /* --------------------------------------------------------------- interact */
  const interact = () => {
    if (goldenBoneShowRef.current) return;
    const w = worldRef.current;
    const n = w?.nearby();
    if (!n || !w) return;
    const id = n.id;

    // Dock jobs: any landmark / dock / NPC with a matching target completes
    // the job automatically the first time it is used.
    const sideJob = SIDE_QUESTS.find((q) => q.target === id);
    if (sideJob) completeSideQuest(sideJob);

    if (id === "quest_board") {
      sound.playButtonTap();
      setShowJobs(true);
      return;
    }

    if (id.startsWith("npc_")) {
      const info = hintsFor(worldId)[id];
      if (info) say(info.name, info.lines);
      if (id === "npc_boss" && questsRef.current.boss === "available") {
        setQuests((q) => ({ ...q, boss: "active" }));
        flash(t("📜 New quest: Save your brother! Cross the bridge."));
      }
      if (id === "npc_sneaky" && questsRef.current.sneaky === "available") {
        setQuests((q) => ({ ...q, sneaky: "active" }));
        w.showSneaky(true);
        flash(t("📜 New quest: Find the sneaky pup in the trees!"));
      }
      if (id === "npc_farmer" && questsRef.current.cow === "available") {
        setQuests((q) => ({ ...q, cow: "active" }));
        flash(t("📜 New quest: Milk the cow at the farm!"));
      }
      return;
    }

    if (id === "boss") {
      if (questsRef.current.boss !== "active") {
        flash(t("Talk to the guarding pup at spawn first!"));
        return;
      }
      if (!bossIntroRef.current) {
        bossIntroRef.current = true;
        setBossIntro(true);
        w.bossEntrance();
        setBossHp(3);
        setBossPhase(1);
        window.setTimeout(() => {
          say(worldId === "snow" ? "The Snow Golem" : "The Cave Golem", [
            "I will destroy you.",
            "You will never free your son.",
          ]);
        }, 2300);
        return;
      }
      flash(t("Wait for the golem to fall, then jump on it! (Space / A)"));
      return;
    }

    if (id.startsWith("lm_") || id.startsWith("dock_")) {
      // Landmarks and docks are exploration jobs; the completion toast above
      // is the whole interaction.
      if (!sideJob) flash(t("📍 {label}", { label: t(n.label) }));
      return;
    }

    if (id === "sneaky_dog") {
      if (questsRef.current.sneaky !== "active") { flash(t("Talk to the nervous pup first!")); return; }
      w.showSneaky(false);
      setQuests((q) => ({ ...q, sneaky: "done" }));
      grantBone();
      say("Sneaky pup", ["Eep! You caught me!", "Here — a shiny golden bone for your trouble!"]);
      return;
    }

    if (id === "cow") {
      if (questsRef.current.cow !== "active") { flash(t("Ask Farmer Biscuit about the cow first!")); return; }
      setQuests((q) => ({ ...q, cow: "done" }));
      grantBone();
      say(worldId === "snow" ? "Farmer Frost" : "Farmer Biscuit", worldId === "snow"
        ? ["The fire's roaring again — thank you!", "Warm golden bones for a warm hero!"]
        : ["That's a fine milking, partner!", "Bessie says thanks — here's a golden bone!"]);
      return;
    }

    if (id.startsWith("bone_")) {
      // Bone spots are numbered per island (bone_1..bone_3); hide that mesh.
      const meshIdx = Number(id.slice("bone_".length)) - 1;
      w.hideBone(meshIdx);
      collectedRef.current += 1;
      setCollected(collectedRef.current);
      sound.playRewardFanfare();
      flash(t("🦴 Golden bone added to your bag! ({found} chained)", { found: bonesRef.current }));
      showGoldenBone(bonesRef.current);
      if (worldId === "green" && collectedRef.current >= 3) {
        flash(t("🦴 All three bones! Happy runs to the plane — next stop, the Snow Village!"));
        window.setTimeout(loadPlaneAndFly, 1500);
      }
      return;
    }

    if (id === "plane") {
      if (collectedRef.current <= 0) { flash(t("Collect a golden bone first, then load the plane!")); return; }
      loadPlaneAndFly();
    }
  };

  /* ---------------------------------------------------------- world travel */
  const resetForNextWorld = () => {
    setQuests({ boss: "available", sneaky: "available", cow: "available" });
    // The golden-bone chain carries on across islands: only the per-island
    // bag, quests and dock jobs reset — the chained bone count does not.
    setCollected(0); setHearts(3); setBossHp(3); setBossPhase(1);
    collectedRef.current = 0; bossIntroRef.current = false; loadingRef.current = false;
    setBossIntro(false); setDialogue(null); setPlaneInfo(null); setNearby(null);
    sideDoneRef.current = [];
    setSideDone([]);
    setSideCoins(0);
    setShowJobs(false);
    setFlightStage(0);
    paid.current = false;
  };

  /** Finish Green Island by flying the upgraded plane to Snow Island. */
  const flyToSnow = () => {
    sound.playWhistle();
    setPhase("flying");
    setFlightStage(0);
    onFlightReward?.(100, "shield");
    window.setTimeout(() => setFlightStage(1), 650);
    window.setTimeout(() => setFlightStage(2), 1750);
    window.setTimeout(() => setFlightStage(3), 2850);
    window.setTimeout(() => {
      resetForNextWorld();
      setWorldId("snow");
      setPhase("world");
      flash(t("❄️ Welcome to the Snow Village! New quests, new golem — {n} more chained bones open the Sky Kennel.", { n: 7 - bonesRef.current }));
    }, 4100);
  };

  /* ---------------------------------------------------------------- rewards */
  const finish = () => {
    if (paid.current) return;
    paid.current = true;
    const done = Object.values(quests).filter((q) => q === "done").length;
    const coins = done * 45 + bones * 10 + sideCoins;
    const xp = done * 30 + bones * 5 + sideDone.length * 4 + (level > 0 ? 5 : 0);
    onRewards(coins, xp);
    const info = readSlotInfo(activeSlot);
    writeSlotInfo(activeSlot, {
      ...info,
      lastPlayed: Date.now(),
      bestQuests: Math.max(info.bestQuests || 0, done),
      bestWorld: worldId,
    });
    setPhase("ending");
  };

  const retry = () => {
    setPhase("slots");
    setQuests({ boss: "available", sneaky: "available", cow: "available" });
    setBones(0); setCollected(0); setHearts(3); setBossHp(3); setBossPhase(1);
    bonesRef.current = 0; collectedRef.current = 0; bossIntroRef.current = false; loadingRef.current = false;
    setBossIntro(false); setDialogue(null); setPlaneInfo(null);
    // A fresh run starts with a clean job board too.
    sideDoneRef.current = [];
    setSideDone([]);
    setSideCoins(0);
    setShowJobs(false);
    paid.current = false;
  };

  /** Pick an island from the title map and dive in. */
  const startWorld = (world: DungeonWorldId) => {
    sound.playWhistle();
    setWorldId(world);
    setPhase("world");
  };

  /* ------------------------------------------------------------------- view */
  return (
    <div className="fixed inset-0 z-[72] bg-[#060a12] text-[#F2E8CF] select-none">
      <div className="relative flex h-full w-full flex-col overflow-hidden">

        {/* Close always available */}
        <button
          onClick={onExit}
          className="absolute top-3 right-3 z-30 rounded-full bg-black/40 p-2 hover:bg-black/70 active:scale-95 transition-all cursor-pointer"
          aria-label={t("Leave Happy and Dungeons")}
        >
          <X className="w-4 h-4" />
        </button>

        {/* ---- 1. SAVE FILES (Nintendo Switch-style launch) ---- */}
        {(phase === "slots" || phase === "launching") && (
          <>
            <div
              className={`pointer-events-none absolute inset-0 z-0 bg-black transition-opacity duration-500 ${
                launchingSlot !== null ? "opacity-60" : "opacity-0"
              }`}
            />
            <div className="relative z-10 flex min-h-0 flex-1 flex-col items-center justify-center bg-[radial-gradient(ellipse_at_top,_#17293b_0%,_#0a1220_55%,_#060a12_100%)] px-5 py-10">
              <div className={`flex flex-col items-center text-center transition-all ${launchingSlot !== null ? "slot-dimmed" : ""}`}>
                <div className="flex items-center gap-3">
                  <Swords className="h-8 w-8 rotate-[-25deg] text-amber-300" />
                  <h2 className="text-3xl font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-b from-amber-100 via-yellow-300 to-amber-500 sm:text-4xl">
                    Happy &amp; Dungeons
                  </h2>
                  <Swords className="h-8 w-8 rotate-[25deg] text-amber-300" />
                </div>
                <p className="mt-2 text-xs font-black uppercase tracking-[0.28em] text-amber-200/80">
                  {t("Choose a save file")}
                </p>
              </div>

              <div className="mt-7 flex w-full max-w-3xl items-center justify-center gap-2 sm:gap-5">
                <button
                  onClick={() => {
                    sound.playButtonTap();
                    setFocusedSlot((prev) => Math.max(1, prev - 1) as SaveSlot);
                  }}
                  disabled={focusedSlot === 1 || launchingSlot !== null}
                  aria-label={t("Previous save file")}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/10 text-xl font-black text-white/80 transition-all hover:bg-white/20 active:scale-90 disabled:opacity-25 cursor-pointer disabled:cursor-default"
                >
                  ‹
                </button>

                <div
                  className="flex flex-1 justify-center gap-3 sm:gap-5"
                  onPointerDown={handleSlotPointerDown}
                  onPointerUp={handleSlotPointerUp}
                >
                  {([1, 2, 3] as SaveSlot[]).map((n) => {
                    const info = slotInfos[n];
                    const isLaunching = launchingSlot === n;
                    const isDimmed = launchingSlot !== null && !isLaunching;
                    const isFocused = focusedSlot === n;
                    const themes = [
                      { icon: "🐾", ring: "border-emerald-300/60", glow: "from-emerald-500/45 via-emerald-700/25 to-[#081b12]", chip: "bg-emerald-400/25 text-emerald-100" },
                      { icon: "🦴", ring: "border-sky-300/60", glow: "from-sky-500/45 via-sky-700/25 to-[#07161f]", chip: "bg-sky-400/25 text-sky-100" },
                      { icon: "⭐", ring: "border-amber-300/60", glow: "from-amber-500/45 via-orange-700/25 to-[#1f1207]", chip: "bg-amber-400/25 text-amber-100" },
                    ][n - 1];
                    return (
                      <button
                        key={n}
                        onClick={() => handleSlotClick(n)}
                        disabled={launchingSlot !== null}
                        aria-label={t("Selection {n}", { n })}
                        aria-pressed={isFocused}
                        className={`group relative flex aspect-square w-full max-w-[190px] flex-col items-center justify-center gap-1.5 overflow-hidden rounded-3xl border-2 ${themes.ring} bg-gradient-to-br ${themes.glow} p-3 text-center shadow-xl transition-all duration-300 cursor-pointer ${
                          isLaunching
                            ? "slot-launching"
                            : isDimmed
                            ? "slot-dimmed"
                            : isFocused
                            ? "scale-[1.05] ring-4 ring-amber-300/70 brightness-110"
                            : "opacity-65 hover:opacity-95 hover:brightness-105 active:scale-[0.98]"
                        }`}
                      >
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/20 bg-black/30 text-2xl shadow-inner sm:h-16 sm:w-16 sm:text-3xl">
                          {themes.icon}
                        </div>
                        <p className="text-sm font-black tracking-wide text-white sm:text-lg">{t("Selection {n}", { n })}</p>
                        <p className="w-full truncate text-[9px] font-bold text-white/60 sm:text-[10px]">
                          {formatSlotDate(info.lastPlayed, t)}
                        </p>
                        <span className={`rounded-full px-2 py-0.5 text-[9px] font-black uppercase tracking-widest ${themes.chip}`}>
                          {info.lastPlayed ? t("Continue") : t("New")}
                        </span>
                        {isFocused && launchingSlot === null && (
                          <span className="absolute inset-x-0 bottom-1.5 text-[8px] font-black uppercase tracking-widest text-amber-200/90 sm:text-[9px]">
                            {t("Tap again to open")}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                <button
                  onClick={() => {
                    sound.playButtonTap();
                    setFocusedSlot((prev) => Math.min(3, prev + 1) as SaveSlot);
                  }}
                  disabled={focusedSlot === 3 || launchingSlot !== null}
                  aria-label={t("Next save file")}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/10 text-xl font-black text-white/80 transition-all hover:bg-white/20 active:scale-90 disabled:opacity-25 cursor-pointer disabled:cursor-default"
                >
                  ›
                </button>
              </div>

              <div className={`mt-7 max-w-md text-center transition-all ${launchingSlot !== null ? "slot-dimmed" : ""}`}>
                <p className="text-[11px] font-bold leading-relaxed text-white/45">
                  {t(
                    "{arrows} arrows or swipe to move the highlight. Click / tap a square once to select it, then again to open it.",
                    { arrows: "← →" }
                  )}
                </p>
              </div>
            </div>
          </>
        )}

        {/* ---- 3. TITLE SCREEN: island map + world select ---- */}
        {phase === "title" && (
          <div className="relative flex min-h-0 flex-1 flex-col items-center justify-center overflow-y-auto px-4 py-8 text-center">
            <button
              onClick={() => { sound.playButtonTap(); setPhase("slots"); }}
              className="absolute left-3 top-3 z-30 flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-2 text-[11px] font-black text-white/80 hover:bg-white/20 active:scale-95 transition-all cursor-pointer"
            >
              ◀ {t("Save files")}
            </button>
            <span className="absolute left-3 top-14 rounded-full bg-amber-400/15 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-amber-200">
              {t("Selection {n}", { n: activeSlot })}
            </span>

            <div className="flex items-center gap-3 sm:gap-4">
              <Swords className="hidden h-8 w-8 rotate-[-25deg] text-amber-300 sm:block" />
              <h1 className="text-3xl font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-b from-amber-100 via-yellow-300 to-amber-500 drop-shadow-lg sm:text-5xl">
                Happy and the Dungeons
              </h1>
              <Swords className="hidden h-8 w-8 rotate-[25deg] text-amber-300 sm:block" />
            </div>
            <p className="mt-2 max-w-md text-xs text-white/65 sm:text-sm">
              {t("A little island, a dock, and one bridge that splits two ways. Pick a land and press to start.")}
            </p>

            {/* The picture of the island: dock + forking bridge + two lands */}
            <div className="mt-4 w-full max-w-4xl">
              <DungeonWorldMap onSelect={startWorld} />
            </div>

            <div className="mt-4 flex flex-col items-center gap-3 sm:flex-row">
              <button
                onClick={() => startWorld("green")}
                className="flex items-center gap-2 rounded-2xl border-b-4 border-emerald-800 bg-emerald-500 px-7 py-3.5 font-black text-base text-[#052e16] shadow-xl hover:brightness-110 active:scale-95 transition-all cursor-pointer sm:text-lg"
              >
                🌳 {t("Green Island")}
              </button>
              <button
                onClick={() => startWorld("snow")}
                className="flex items-center gap-2 rounded-2xl border-b-4 border-sky-800 bg-sky-400 px-7 py-3.5 font-black text-base text-[#082f49] shadow-xl hover:brightness-110 active:scale-95 transition-all cursor-pointer sm:text-lg"
              >
                ❄️ {t("Snow Village")}
              </button>
            </div>
            <p className="mt-3 text-[11px] text-white/40">{t("Tap an island on the map or use the buttons · WASD to move · Space to jump · E to interact")}</p>
          </div>
        )}

        {/* ---- 4. THE WORLD ---- */}
        {phase === "world" && (
          <div className="absolute inset-0 overflow-hidden bg-black">
            {/* The island fills the whole screen — every bit of HUD floats on top. */}
            <div ref={mountRef} className="absolute inset-0" />
            {/* Top-left status + missions stack */}
            <div className="absolute left-2 top-2 flex w-44 flex-col items-stretch gap-1.5">
              <div className="pointer-events-none rounded-xl bg-black/55 px-3 py-1.5 text-xs font-black backdrop-blur-sm flex items-center gap-2">
                <span className="text-rose-400">{Array.from({ length: 3 }, (_, i) => <Heart key={i} className={`inline w-3.5 h-3.5 ${i < hearts ? "fill-rose-500 text-rose-500" : "text-white/30"}`} />)}</span>
              </div>
              <div className="pointer-events-none rounded-xl bg-black/55 px-3 py-1.5 text-xs font-black backdrop-blur-sm flex items-center gap-2 text-amber-300">
                <Bone className="w-3.5 h-3.5" /> {t("{bones}/7 chained · {collected} in bag", { bones, collected })}
              </div>
              <button
                onClick={() => { sound.playButtonTap(); setShowJobs(true); }}
                className="rounded-xl bg-black/55 px-3 py-1.5 text-xs font-black backdrop-blur-sm flex items-center gap-2 text-emerald-300 hover:bg-black/75 active:scale-95 transition-all cursor-pointer"
              >
                📋 {t("Dock jobs {done}/{total}", { done: sideDone.length, total: SIDE_QUEST_TOTAL })}
              </button>
              <div className="pointer-events-none rounded-xl bg-black/55 p-2 backdrop-blur-sm">
                <p className="mb-1 text-[9px] font-black uppercase tracking-widest text-amber-300">{t("Main missions")}</p>
                <div className="flex flex-col gap-1">
                  {(Object.keys(QUEST_INFO[worldId]) as QuestId[]).map((id) => (
                    <div key={id} className={`truncate rounded-lg border px-2 py-1 text-[10px] font-bold ${
                      quests[id] === "done" ? "border-emerald-400/50 bg-emerald-500/20 text-emerald-200" :
                      quests[id] === "active" ? "border-amber-300/50 bg-amber-400/15 text-amber-200" :
                      "border-white/10 bg-white/5 text-white/50"
                    }`}>
                      {quests[id] === "done" ? "✅" : quests[id] === "active" ? "🎯" : "📜"} {t(QUEST_INFO[worldId][id].title)}
                    </div>
                  ))}
                </div>
                {planeInfo && <p className="mt-1 text-[10px] font-bold text-sky-300">{planeInfo}</p>}
              </div>
              <div className="flex items-center justify-between gap-1.5">
                {worldId === "green" && Object.values(quests).every((q) => q === "done") && (
                  <button
                    onClick={flyToSnow}
                    className="rounded-xl border-b-2 border-sky-800 bg-sky-500 px-2 py-1.5 text-[10px] font-black text-[#082f49] hover:brightness-110 active:scale-95 cursor-pointer"
                  >
                    ✈️ {t("Fly to Snow Island")}
                  </button>
                )}
                <button
                  onClick={() => { sound.playButtonTap(); finish(); }}
                  className="ml-auto rounded-xl border border-white/20 bg-black/55 px-2.5 py-1.5 text-[10px] font-black text-white/90 backdrop-blur-sm hover:bg-black/75 active:scale-95 cursor-pointer"
                >
                  <Flag className="mr-1 inline w-3 h-3" /> {t("Finish run")}
                </button>
              </div>
            </div>
              {/* Boss health */}
              {bossIntro && bossHp > 0 && (
                <div className="absolute left-1/2 top-2 -translate-x-1/2 w-48 rounded-xl bg-black/60 px-3 py-1.5 backdrop-blur-sm">
                  <p className="text-[10px] font-black text-center text-rose-300">
                    {worldId === "snow" ? t("❄️ THE SNOW GOLEM") : t("🪨 THE CAVE GOLEM")} · {t("PHASE {n}", { n: bossPhase })}
                  </p>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-white/10">
                    <div className="h-full bg-rose-500 transition-all" style={{ width: `${(bossHp / 3) * 100}%` }} />
                  </div>
                </div>
              )}
              {/* Interaction prompt */}
              {nearby && !dialogue && (
                <button
                  onClick={interact}
                  className="absolute bottom-36 left-1/2 -translate-x-1/2 rounded-2xl border-2 border-amber-300/60 bg-black/70 px-4 py-2 text-xs font-black backdrop-blur-sm active:scale-95 cursor-pointer hover:bg-black/90"
                >
                  <span className="mr-2 rounded bg-white/20 px-1.5 py-0.5">B</span> {t(nearby.label)}
                </button>
              )}
              {/* Toast */}
              {toast && (
                <div className="absolute left-1/2 top-16 -translate-x-1/2 rounded-full bg-amber-400 px-4 py-1.5 text-xs font-black text-[#3b2405] shadow-xl">
                  {toast}
                </div>
              )}
              {/* Dialogue */}
              {dialogue && (
                <div className="absolute inset-x-3 bottom-36 rounded-2xl border-2 border-amber-300/50 bg-[#F2E8CF] p-3 text-[#386641] shadow-2xl">
                  <p className="text-xs font-black uppercase tracking-widest text-[#6A994E]">{t(dialogue.name)} 🐾</p>
                  <p className="mt-1 text-sm font-bold">{t(dialogue.lines[dialogue.index])}</p>
                  <button onClick={nextLine} className="mt-2 ml-auto block rounded-lg bg-[#A7C957] px-3 py-1 text-[11px] font-black text-[#386641] cursor-pointer">
                    {dialogue.index + 1 < dialogue.lines.length ? t("Next ▶") : t("OK ✓")}
                  </button>
                </div>
              )}
            {/* Floating controls: thumb-stick left, A / B right */}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-end justify-between gap-3 p-3">
              <TouchJoystick
                className="pointer-events-auto"
                onChange={(x, y) => { joystick.current = { x, y }; }}
              />
              <div className="pointer-events-none hidden md:flex items-center gap-2 rounded-full bg-black/40 px-3 py-1.5 text-[11px] font-bold text-white/70 backdrop-blur-sm">
                <span className="rounded border border-white/25 px-1.5 py-0.5">W A S D</span> {t("move")}
                <span className="rounded border border-white/25 px-1.5 py-0.5">Space</span> {t("jump")}
                <span className="rounded border border-white/25 px-1.5 py-0.5">E</span> {t("interact")}
              </div>
              <div className="pointer-events-auto flex items-end gap-3">
                <button
                  onClick={interact}
                  className="flex h-16 w-16 flex-col items-center justify-center rounded-full border-2 border-rose-300/70 bg-rose-600/75 font-black text-white shadow-lg backdrop-blur-sm transition-transform active:scale-95 cursor-pointer"
                  title={t("B — Interact")}
                  aria-label={t("B — Interact")}
                >
                  <span className="text-xl leading-none">B</span>
                  <span className="mt-0.5 text-[8px] font-black uppercase tracking-wider text-white/85">{t("interact")}</span>
                </button>
                <button
                  onClick={() => worldRef.current?.jump()}
                  className="flex h-[4.5rem] w-[4.5rem] flex-col items-center justify-center rounded-full border-2 border-sky-300/70 bg-sky-600/75 font-black text-white shadow-lg backdrop-blur-sm transition-transform active:scale-95 cursor-pointer"
                  title={t("A — Jump")}
                  aria-label={t("A — Jump")}
                >
                  <span className="text-xl leading-none">A</span>
                  <span className="mt-0.5 text-[8px] font-black uppercase tracking-wider text-white/85">{t("jump")}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ---- 5. FLIGHT TO SNOW ISLAND (with the first-flight rewards) ---- */}
        {phase === "flying" && (
          <div className="flex min-h-0 flex-1 flex-col items-center justify-center px-6 text-center">
            <div className="text-6xl animate-bounce">✈️</div>
            <h2 className="mt-5 text-2xl font-black text-sky-200">{t("Flying to the Snow Village...")}</h2>
            <p className="mt-2 max-w-md text-sm text-white/60">
              {t("The golden bones power the plane north through the clouds.")}
            </p>

            {flightStage >= 1 && (
              <div className="mt-6 w-full max-w-sm overflow-hidden rounded-3xl border-2 border-amber-300/50 bg-gradient-to-br from-amber-400/20 via-amber-500/10 to-transparent p-4 shadow-2xl animate-in fade-in zoom-in-95 duration-300">
                <p className="text-[10px] font-black uppercase tracking-[0.3em] text-amber-300">{t("First-flight reward")}</p>
                <div className="mt-2 flex items-center gap-4">
                  <svg viewBox="0 0 64 72" className="h-16 w-14 shrink-0 drop-shadow-lg" aria-hidden="true">
                    <path d="M32 2 L60 12 V34 C60 52 48 64 32 70 C16 64 4 52 4 34 V12 Z" fill="#bfd3e0" stroke="#f2c14e" strokeWidth="3" />
                    <circle cx="32" cy="32" r="11" fill="#f2c14e" />
                    <circle cx="32" cy="32" r="5.5" fill="#bc4749" />
                    <path d="M32 24 v16 M24 32 h16" stroke="#fdf6df" strokeWidth="2" strokeLinecap="round" opacity="0.8" />
                  </svg>
                  <div className="min-w-0 text-left">
                    <p className="text-[10px] font-black uppercase tracking-widest text-emerald-300">{t("Item unlocked")}</p>
                    <h3 className="text-xl font-black text-white">{t("Hero Shield")}</h3>
                    <p className="text-[11px] font-bold leading-snug text-white/60">
                      {t("A napkin-tough little shield for Happy's paw. Wear it in the park!")}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {flightStage >= 2 && (
              <div className="mt-3 flex items-center gap-2 rounded-full border border-yellow-300/40 bg-yellow-400/15 px-5 py-2 text-sm font-black text-yellow-200 animate-in fade-in zoom-in-95 duration-300">
                <span className="text-lg">🪙</span> {t("+100 coins")}
              </div>
            )}

            {flightStage >= 3 && (
              <div className="mt-4 flex items-center gap-2 text-xs font-black tracking-widest text-sky-200">
                <span className="h-2.5 w-2.5 rounded-full bg-sky-300 animate-bounce" />
                {t("LANDING AT THE SNOW VILLAGE...")}
              </div>
            )}

            <div className="mt-6 flex items-center gap-3 text-3xl opacity-80">
              <Swords className="w-6 h-6 text-amber-300" /> ❄️ <Swords className="w-6 h-6 text-amber-300" />
            </div>
          </div>
        )}

        {/* ---- 6. ENDING ---- */}
        {phase === "ending" && (
          <div className="flex min-h-0 flex-1 flex-col items-center justify-center px-6 text-center">
            <div className="text-5xl">🏆</div>
            <h2 className="mt-3 text-3xl font-black text-amber-300">{t("Adventure complete!")}</h2>
            <p className="mt-2 max-w-sm text-sm text-white/70">
              {t("{done} of 3 quests finished · {bones} golden bones found.", {
                done: Object.values(quests).filter((q) => q === "done").length,
                bones,
              })}
            </p>
            <p className="mt-1 text-xs text-white/50">{t("{done}/{total} dock jobs done · {coins} bonus coins.", { done: sideDone.length, total: SIDE_QUEST_TOTAL, coins: sideCoins })}</p>
            <p className="mt-1 text-xs text-white/50">
              {bones >= 7
                ? t("World 2: The Sky Kennel — the 7-bone chain is complete. It awaits!")
                : t("World 2: The Sky Kennel — {n} more chained golden bones to go.", { n: 7 - bones })}
            </p>
            <div className="mt-5 flex gap-3">
              <button onClick={retry} className="flex items-center gap-2 rounded-2xl bg-amber-400 px-6 py-3 font-black text-[#3b2405] hover:brightness-110 active:scale-95 cursor-pointer">
                <RotateCcw className="w-4 h-4" /> {t("Play again")}
              </button>
              <button
                onClick={() => { retry(); setPhase("title"); }}
                className="rounded-2xl border border-sky-300/40 bg-sky-500/20 px-6 py-3 font-black text-sky-200 hover:bg-sky-500/30 active:scale-95 cursor-pointer"
              >
                {t("Other island")}
              </button>
              <button onClick={onExit} className="rounded-2xl border border-white/20 bg-white/10 px-6 py-3 font-black hover:bg-white/20 active:scale-95 cursor-pointer">
                {t("Back to Happy")}
              </button>
            </div>
            <div className="mt-4 flex gap-3 text-xs font-bold">
              <span className="flex items-center gap-1 text-amber-300"><Coins className="w-3.5 h-3.5" /> {t("earned coins")}</span>
              <span className="flex items-center gap-1 text-emerald-300"><Sparkles className="w-3.5 h-3.5" /> {t("earned XP")}</span>
            </div>
          </div>
        )}

        {/* ---- Dock jobs board (15 side quests from the harbour) ---- */}
        {showJobs && (
          <div
            className="fixed inset-0 z-[95] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
            onClick={() => setShowJobs(false)}
          >
            <div
              className="flex max-h-[84vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border-2 border-amber-300/35 bg-[#0b1420] text-white shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
                <div>
                  <p className="text-lg font-black text-amber-300">📋 {t("Dock Jobs")}</p>
                  <p className="text-[11px] font-bold text-white/55">
                    {t("{done}/{total} complete · {coins} coins earned", { done: sideDone.length, total: SIDE_QUEST_TOTAL, coins: sideCoins })}
                  </p>
                </div>
                <button
                  onClick={() => setShowJobs(false)}
                  className="rounded-full bg-white/10 p-2 text-white/80 hover:bg-white/20 active:scale-95 cursor-pointer"
                  aria-label={t("Close dock jobs")}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="flex-1 space-y-1.5 overflow-y-auto px-3 py-3">
                {SIDE_QUESTS.map((quest) => {
                  const done = sideDone.includes(quest.id);
                  return (
                    <div
                      key={quest.id}
                      className={`flex items-start gap-2.5 rounded-2xl border px-3 py-2 ${
                        done
                          ? "border-emerald-400/35 bg-emerald-500/10"
                          : "border-white/10 bg-white/5"
                      }`}
                    >
                      <span className="mt-0.5 text-sm">{done ? "✅" : "📜"}</span>
                      <div className="min-w-0 flex-1">
                        <p className={`text-xs font-black ${done ? "text-emerald-200" : "text-white"}`}>
                          {t(quest.title)}
                        </p>
                        <p className="text-[10px] font-semibold leading-snug text-white/50">{t(quest.hint)}</p>
                      </div>
                      <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-black ${
                        done ? "bg-emerald-400/20 text-emerald-200" : "bg-amber-400/15 text-amber-200"
                      }`}>
                        {done ? t("Done") : `+${quest.reward}c`}
                      </span>
                    </div>
                  );
                })}
              </div>
              <div className="border-t border-white/10 px-4 py-2.5 text-center">
                <p className="text-[10px] font-bold text-white/40">
                  {t("Jobs complete the moment you reach the right place or talk to the right pup.")}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Auto-advance icon → loading → title */}
      </div>

      {/* Close-up golden-bone showcase: Happy twirls his prize for the camera */}
      {goldenBoneShow !== null && (
        <GoldenBoneCutscene
          breed={dogBreed}
          collarColor={collarColor}
          found={goldenBoneShow}
          onDone={hideGoldenBone}
        />
      )}
    </div>
  );
};

/**
 * Little painted map on the dungeon title screen: a dock with a tiny castle,
 * and one bridge that forks to a big green land and a small stony isle.
 * Both lands are tappable.
 */
const DungeonWorldMap: React.FC<{ onSelect: (world: DungeonWorldId) => void }> = ({ onSelect }) => {
  const t = useT();
  const press = (world: DungeonWorldId) => (e: React.SyntheticEvent) => {
    e.preventDefault();
    onSelect(world);
  };
  const onKey = (world: DungeonWorldId) => (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onSelect(world);
    }
  };

  const Tree: React.FC<{ x: number; y: number; s?: number; snowy?: boolean }> = ({ x, y, s = 1, snowy = false }) => (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x={-2.2} y={-2} width={4.4} height={11} rx={1.4} fill="#6b4423" />
      <polygon points="0,-26 15,2 -15,2" fill={snowy ? "#dff3fb" : "#2f7d43"} />
      <polygon points="0,-14 12,8 -12,8" fill={snowy ? "#f4fbff" : "#388e3c"} />
    </g>
  );

  return (
    <svg
      viewBox="0 0 900 380"
      className="h-auto w-full select-none drop-shadow-[0_18px_30px_rgba(0,0,0,0.45)]"
      role="img"
      aria-label={t("Map of the island: a dock with a bridge that splits to the big green island and the little stony snow village")}
    >
      <defs>
        <linearGradient id="dgn-sea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#123449" />
          <stop offset="62%" stopColor="#0b2233" />
          <stop offset="100%" stopColor="#06131d" />
        </linearGradient>
        <radialGradient id="dgn-green" cx="38%" cy="30%" r="78%">
          <stop offset="0%" stopColor="#8fd96b" />
          <stop offset="52%" stopColor="#4fa844" />
          <stop offset="100%" stopColor="#236b33" />
        </radialGradient>
        <radialGradient id="dgn-stone" cx="42%" cy="26%" r="80%">
          <stop offset="0%" stopColor="#c8d3dc" />
          <stop offset="55%" stopColor="#8e9aa6" />
          <stop offset="100%" stopColor="#59636e" />
        </radialGradient>
        <linearGradient id="dgn-sand" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#e0c794" />
          <stop offset="100%" stopColor="#b08a52" />
        </linearGradient>
        <linearGradient id="dgn-roof" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#d15b5d" />
          <stop offset="100%" stopColor="#8d2f31" />
        </linearGradient>
      </defs>

      {/* Sea */}
      <rect x="0" y="0" width="900" height="380" rx="28" fill="url(#dgn-sea)" />
      <g stroke="#3d7c99" strokeWidth="2" strokeLinecap="round" opacity="0.45" fill="none">
        <path d="M60 348 q16 -9 32 0 t32 0" />
        <path d="M770 330 q16 -9 32 0 t32 0" />
        <path d="M80 96 q14 -8 28 0 t28 0" />
        <path d="M690 66 q14 -8 28 0 t28 0" />
        <path d="M360 76 q12 -7 24 0 t24 0" opacity="0.7" />
      </g>
      <g fill="#ffffff" opacity="0.06">
        <ellipse cx="210" cy="48" rx="70" ry="18" />
        <ellipse cx="270" cy="42" rx="42" ry="13" />
        <ellipse cx="690" cy="52" rx="56" ry="14" />
      </g>

      {/* The forking bridge from the dock */}
      <g fill="none" strokeLinecap="round">
        <path d="M450 318 C 424 282 352 250 258 208" stroke="#5c3a20" strokeWidth="18" />
        <path d="M450 318 C 424 282 352 250 258 208" stroke="#b07a45" strokeWidth="11" />
        <path d="M450 318 C 476 282 548 250 652 208" stroke="#5c3a20" strokeWidth="18" />
        <path d="M450 318 C 476 282 548 250 652 208" stroke="#b07a45" strokeWidth="11" />
        <path d="M450 318 C 424 282 352 250 258 208" stroke="#f2d6a8" strokeWidth="2" strokeDasharray="2 12" opacity="0.6" />
        <path d="M450 318 C 476 282 548 250 652 208" stroke="#f2d6a8" strokeWidth="2" strokeDasharray="2 12" opacity="0.6" />
      </g>

      {/* Green Island — big land */}
      <g
        role="button"
        tabIndex={0}
        aria-label={t("Green Island")}
        className="cursor-pointer outline-none transition-opacity hover:opacity-90 focus-visible:opacity-90"
        onClick={press("green")}
        onKeyDown={onKey("green")}
      >
        <ellipse cx="252" cy="145" rx="188" ry="108" fill="url(#dgn-green)" stroke="#c8f0a8" strokeOpacity="0.35" strokeWidth="2.5" />
        <ellipse cx="200" cy="112" rx="92" ry="42" fill="#a2e07b" opacity="0.28" />
        <ellipse cx="320" cy="178" rx="72" ry="28" fill="#1e5c31" opacity="0.35" />
        {/* meadow hills */}
        <ellipse cx="150" cy="176" rx="55" ry="20" fill="#6cc153" opacity="0.5" />
        <ellipse cx="352" cy="132" rx="44" ry="16" fill="#6cc153" opacity="0.45" />
        <Tree x={120} y={132} s={1.15} />
        <Tree x={164} y={108} s={0.9} />
        <Tree x={300} y={104} s={1.05} />
        <Tree x={350} y={146} s={0.85} />
        <Tree x={212} y={92} s={0.75} />
        {/* tiny farm house */}
        <g transform="translate(246 156)">
          <rect x="-14" y="-12" width="28" height="16" rx="2" fill="#f0e2c8" />
          <polygon points="-18,-12 0,-24 18,-12" fill="url(#dgn-roof)" />
          <rect x="-4" y="-4" width="8" height="8" fill="#6b4423" />
        </g>
        <rect x="130" y="212" width="244" height="52" rx="26" fill="#06150b" opacity="0.62" />
        <text x="252" y="236" textAnchor="middle" fontFamily="system-ui, sans-serif" fontSize="23" fontWeight="900" fill="#eaffdf" letterSpacing="1.5">
          {t("GREEN ISLAND")}
        </text>
        <text x="252" y="253" textAnchor="middle" fontFamily="system-ui, sans-serif" fontSize="11" fontWeight="700" fill="#b7e8a1" letterSpacing="2">
          {t("THE BIG GREEN LAND")}
        </text>
      </g>

      {/* Snow Village — small stony isle */}
      <g
        role="button"
        tabIndex={0}
        aria-label={t("Snow Village")}
        className="cursor-pointer outline-none transition-opacity hover:opacity-90 focus-visible:opacity-90"
        onClick={press("snow")}
        onKeyDown={onKey("snow")}
      >
        <ellipse cx="662" cy="150" rx="126" ry="86" fill="url(#dgn-stone)" stroke="#e8f6fb" strokeOpacity="0.55" strokeWidth="2.5" />
        <ellipse cx="662" cy="118" rx="112" ry="42" fill="#f2fbff" opacity="0.55" />
        {/* stony ridges */}
        <polygon points="604,136 626,100 650,136" fill="#78838f" />
        <polygon points="676,128 700,92 726,128" fill="#84909c" />
        <polygon points="580,150 596,128 614,150" fill="#6c7783" />
        <polygon points="716,158 732,138 748,158" fill="#6c7783" />
        <Tree x={604} y={140} s={0.95} snowy />
        <Tree x={700} y={132} s={1.05} snowy />
        <Tree x={650} y={110} s={0.8} snowy />
        {/* tiny cottage */}
        <g transform="translate(668 158)">
          <rect x="-12" y="-10" width="24" height="14" rx="2" fill="#8a5a3b" />
          <polygon points="-16,-10 0,-21 16,-10" fill="#f4fbff" />
          <rect x="-3" y="-3" width="7" height="7" fill="#ffcf7a" />
        </g>
        {/* snowman */}
        <g transform="translate(590 168)">
          <circle cx="0" cy="6" r="7" fill="#ffffff" />
          <circle cx="0" cy="-4" r="5" fill="#ffffff" />
          <circle cx="0" cy="-12" r="3.6" fill="#ffffff" />
          <circle cx="-1.2" cy="-13" r="0.7" fill="#1f2937" />
          <circle cx="1.2" cy="-13" r="0.7" fill="#1f2937" />
          <polygon points="0,-12 8,-11 0,-10" fill="#f97316" />
        </g>
        <rect x="560" y="212" width="204" height="52" rx="26" fill="#040d14" opacity="0.62" />
        <text x="662" y="236" textAnchor="middle" fontFamily="system-ui, sans-serif" fontSize="22" fontWeight="900" fill="#f2fbff" letterSpacing="1.5">
          {t("SNOW VILLAGE")}
        </text>
        <text x="662" y="253" textAnchor="middle" fontFamily="system-ui, sans-serif" fontSize="11" fontWeight="700" fill="#cfe6f2" letterSpacing="2">
          {t("A LITTLE STONY ISLE")}
        </text>
      </g>

      {/* Starting dock island with the tiny castle */}
      <ellipse cx="450" cy="320" rx="108" ry="44" fill="url(#dgn-sand)" stroke="#f3e3bb" strokeOpacity="0.5" strokeWidth="2" />
      <ellipse cx="450" cy="316" rx="88" ry="32" fill="#d9c49a" />
      <rect x="414" y="318" width="72" height="18" rx="5" fill="#7b4f2a" />
      <g stroke="#5c3a20" strokeWidth="1.6" opacity="0.8">
        <path d="M422 318 v18" /><path d="M436 318 v18" /><path d="M450 318 v18" />
        <path d="M464 318 v18" /><path d="M478 318 v18" />
      </g>
      {/* castle silhouette on the dock */}
      <g transform="translate(450 318)">
        <rect x="-34" y="-36" width="68" height="36" rx="3" fill="#e3d6b4" />
        <rect x="-44" y="-52" width="15" height="52" rx="2" fill="#d9c9a3" />
        <rect x="29" y="-52" width="15" height="52" rx="2" fill="#d9c9a3" />
        <rect x="-14" y="-58" width="28" height="58" rx="3" fill="#eadfbe" />
        <polygon points="-44,-52 -36.5,-70 -29,-52" fill="url(#dgn-roof)" />
        <polygon points="29,-52 36.5,-70 44,-52" fill="url(#dgn-roof)" />
        <polygon points="-14,-58 0,-78 14,-58" fill="url(#dgn-roof)" />
        <rect x="-7" y="-24" width="14" height="24" rx="2" fill="#5b3a24" />
        <rect x="-28" y="-27" width="8" height="10" rx="1.5" fill="#ffd98a" />
        <rect x="20" y="-27" width="8" height="10" rx="1.5" fill="#ffd98a" />
        <rect x="-3" y="-46" width="6" height="9" rx="1.5" fill="#ffe6ad" />
        <line x1="0" y1="-78" x2="0" y2="-92" stroke="#5c3a20" strokeWidth="2" />
        <polygon points="0,-92 18,-87 0,-82" fill="#f2c14e" />
      </g>
      <rect x="386" y="338" width="128" height="26" rx="13" fill="#040d14" opacity="0.6" />
      <text x="450" y="356" textAnchor="middle" fontFamily="system-ui, sans-serif" fontSize="12" fontWeight="900" fill="#f3e3bb" letterSpacing="2.5">
        {t("THE DOCK")}
      </text>
    </svg>
  );
};
