import React, { useEffect, useRef, useState } from "react";
import confetti from "canvas-confetti";
import { ParkScene, RoomLayout, TimeOfDay, WeatherType } from "./features/dog3d/ParkScene";
import {
  BedColors,
  DogAction,
  DogBreed,
  HolidayId,
  HouseRoom,
  HouseViewMode,
  LinkedAccount,
  MiniGameType,
  PetStats,
  Recipe,
  SkillNode,
  TreatItem,
} from "./types/pet";
import { CookingModal, COOK_TIME_SECONDS, formatCookCountdown } from "./features/cooking/CookingModal";
import { SoupReadyModal } from "./features/cooking/SoupReadyModal";
import { MemoryAlbumModal } from "./features/album/MemoryAlbumModal";
import { HappyCollectionModal } from "./features/collection/HappyCollectionModal";
import { ALL_INGREDIENTS, ALL_RECIPES, DEFAULT_INGREDIENTS } from "./features/cooking/ingredientsData";
import { CookingJob, MemoryPhoto } from "./types/pet";
import { deriveEmotion, getEmotionMeta } from "./features/emotions/emotion";
import { TRAINABLE_TRICKS, TrickId, trainSuccessChance, trainGain, trickTierFor } from "./features/training/trainingData";
import { TrainingModal, TrainResult } from "./features/training/TrainingModal";
import { PetActionButtons } from "./features/hud/PetActionButtons";
import { TreatsTray } from "./features/treats/TreatsTray";
import { PetChatModal } from "./features/chat/PetChatModal";
import { MiniGameSelectorModal } from "./features/minigames/MiniGameSelectorModal";
import { ArcadeMenu } from "./features/minigames/ArcadeMenu";
import { AgilityMiniGame } from "./features/minigames/AgilityMiniGame";
import { TreatCatchMiniGame } from "./features/minigames/TreatCatchMiniGame";
import { FetchMiniGame } from "./features/minigames/FetchMiniGame";
import { BoneRushRunner } from "./features/minigames/BoneRushRunner";
import { CarRaceMiniGame } from "./features/minigames/CarRaceMiniGame";
import { BoneRushStore } from "./features/minigames/BoneRushStore";
import { PawShuffleMiniGame } from "./features/minigames/PawShuffleMiniGame";
import { BackyardDiggerMiniGame } from "./features/minigames/BackyardDiggerMiniGame";
import { SupermarketMiniGame } from "./features/minigames/SupermarketMiniGame";
import { GymMiniGame } from "./features/minigames/GymMiniGame";
import { TrickRecallMiniGame } from "./features/minigames/TrickRecallMiniGame";
import { TugOfWarMiniGame } from "./features/minigames/TugOfWarMiniGame";
import { GardenMatchMiniGame } from "./features/minigames/GardenMatchMiniGame";
import { PetCustomizerModal } from "./features/hud/PetCustomizerModal";
import { SettingsModal } from "./features/hud/SettingsModal";
import { SkillTreeModal } from "./features/skills/SkillTreeModal";
import { HouseShopModal } from "./features/shop/HouseShopModal";
import { PlaygroundShopModal } from "./features/shop/PlaygroundShopModal";
import { getPlaygroundItem, type PlaygroundItemId } from "./features/dog3d/playgroundModels";
import { ToolShopModal } from "./features/tools/ToolShopModal";
import { getClothingItem } from "./features/clothing/clothingData";
import { SleepOverlay } from "./features/hud/SleepOverlay";
import { IrisTransition, IrisPhase } from "./features/hud/IrisTransition";
import { CartoonTransition, CartoonPhase } from "./features/transitions/CartoonTransition";
import { EditModeBar } from "./features/hud/EditModeBar";
import { PhotoMode } from "./features/photomode/PhotoMode";
import { PhotoReviewModal } from "./features/photomode/PhotoReviewModal";
import { SecretCodeModal } from "./features/secret/SecretCodeModal";
import { SECRET_CODES, SecretCodeDef } from "./features/secret/secretCodes";
import { BreedJournal } from "./features/journal/BreedJournal";
import { ScoreboardModal } from "./features/account/ScoreboardModal";
import { getAccount, linkAccount, saveAccount } from "./features/account/AccountService";
import { getCurrentHoliday, holidayBlurb, isNewYearCountdownActive } from "./features/seasonal/holidays";
import { PhoneModal } from "./features/newyear/PhoneModal";
import { NewYearInviteModal } from "./features/newyear/NewYearInviteModal";
import { CallIrisWipe } from "./features/newyear/CallIrisWipe";
import {
  FriendChatBubble,
  type FriendChat,
} from "./features/newyear/FriendChatBubble";
import { NewYearFinaleCredits } from "./features/newyear/NewYearFinaleCredits";
import { NewYearCountdown } from "./features/newyear/NewYearCountdown";
import { NewYearFullscreenTimer } from "./features/newyear/NewYearFullscreenTimer";
import { PartyCountdown } from "./features/newyear/PartyCountdown";
import { loadNyState, markNyPromptShown, type NyFriend } from "./features/newyear/nyStore";
import { HalloweenTrickOrTreat } from "./features/seasonal/HalloweenTrickOrTreat";
import { HalloweenCandyUnpack, type CandyLine } from "./features/seasonal/HalloweenCandyUnpack";
import {
  registerCampfireActivity,
  getCampfireState,
  campfireHeat,
  CAMPFIRE_FIRST_LIGHT_LINE,
} from "./features/campfire/campfireData";
import {
  getChristmasTableState,
  lightChristmasTorch,
} from "./features/seasonal/christmasTableData";
import { NoticeBoardModal } from "./features/missions/NoticeBoardModal";
import { DailyMissionsModal } from "./features/missions/DailyMissionsModal";
import { type MissionDef } from "./features/missions/dailyMissions";
import { BirthdaySalonModal } from "./features/birthday/BirthdaySalonModal";
import { TutorialModal } from "./features/city/TutorialModal";
import { getLevelInfo, levelFromXp, MAX_LEVEL } from "./features/leveling/leveling";
import { MultiplayerManager, type MpStage } from "./features/multiplayer/MultiplayerManager";
import { MultiplayerClient, type MpSnapshot, type RaceInvitePayload } from "./features/multiplayer/mpClient";
import { AVAILABLE_TREATS } from "./features/treats/treatsData";
import { CafeMenuModal, type CafeItemDef } from "./features/cafe/CafeMenuModal";
import { CafeServiceCutscene } from "./features/cafe/CafeServiceCutscene";
import { CarSatNavModal, CarDestination } from "./features/car/CarSatNavModal";
import { AirportAdventure } from "./features/airport/AirportAdventure";
import type { AdventurePhase } from "./features/airport/types";
import { RacingTicketModal, TICKET_PRICE } from "./features/airport/RacingTicketModal";
import {
  BirthdayDate,
  isBirthdayToday,
  loadBirthday,
  saveBirthday,
  formatBirthday,
} from "./features/birthday/birthdayData";
import { logDayEvent, bumpLifetime, getLifetime, getToday } from "./features/journal/dayJournal";
import { ACHIEVEMENTS, evaluateAchievements } from "./features/achievements/achievementsData";
import { evaluateBadges, getBadge, BADGE_COIN_REWARD, BADGE_CASE } from "./features/achievements/badgeCaseData";
import { getBoneBalance } from "./features/bonerush/boneRushData";
import { MainMenu } from "./features/menu/MainMenu";
import { DungeonAdventure } from "./features/dungeons/DungeonAdventure";
import { AdventCalendarModal } from "./features/seasonal/AdventCalendarModal";
import { SiteIntro } from "./features/intro/SiteIntro";
import { readAdvent, type AdventReward } from "./features/seasonal/adventData";
import { FlagQuestionModal } from "./features/city/FlagQuestionModal";
import { HappyNewsModal } from "./features/news/HappyNewsModal";
import { HappyTVShow } from "./features/tvstudio/HappyTVShow";
import { CampfireStatusModal } from "./features/campfire/CampfireStatusModal";
import { LanguagePicker } from "./features/i18n/LanguagePicker";
import { loadLanguage, saveLanguage, translate, type LanguageId } from "./features/i18n/i18n";
import { translateText } from "./features/i18n/localeRegistry";
import { I18nProvider } from "./features/i18n/I18nContext";
import {
  clampHealth,
  getIllness,
  getMedicine,
  MEDICINES,
  medicineForIllness,
  NATURAL_HEAL_RATE,
  rollIllness,
  type IllnessDef,
  type MedicineDef,
} from "./features/health/healthData";
import { HealthPanel } from "./features/health/HealthPanel";
import { CozyRoom } from "./features/cozy/CozyRoom";
import { StoryBook, type Story } from "./features/cozy/StoryBook";
import { TabletopMenu } from "./features/tabletop/TabletopMenu";
import { TabletopPlayView } from "./features/tabletop/TabletopPlayView";
import type { TabletopGameId } from "./features/tabletop/tabletopData";
import { WardrobeModal } from "./features/wardrobe/WardrobeModal";
import { sound } from "./utils/audio";

const LAYOUT_STORAGE_KEY = "doghouse_layout_v1";
const ALBUM_STORAGE_KEY = "doghouse_memory_album_v1";
const MAX_ALBUM_PHOTOS = 30;
const SNAP_MAX_DIM = 480;

// ---------------------------------------------------------------------------
//  Global save reset
//
//  Bump SAVE_RESET_VERSION to wipe EVERY player's progress back to zero. The
//  marker makes it run exactly once per browser: on the next visit the old
//  save is deleted before any state is read, so everyone starts fresh.
//  Account linking, audio settings and the language choice are preserved.
// ---------------------------------------------------------------------------
const SAVE_RESET_VERSION = "reset-1";
const SAVE_RESET_MARKER = "doghouse_save_reset_v1";
const PRESERVED_KEYS = new Set([
  SAVE_RESET_MARKER,
  "doghouse_account_v1",
  "doghouse_language_v1",
  "pet_audio_settings_v1",
]);

function applyGlobalSaveReset() {
  try {
    if (localStorage.getItem(SAVE_RESET_MARKER) === SAVE_RESET_VERSION) return;
    const doomed: string[] = [];
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (!key || PRESERVED_KEYS.has(key)) continue;
      if (key.startsWith("pet_") || key.startsWith("doghouse_") || key.startsWith("bonerush_")) {
        doomed.push(key);
      }
    }
    doomed.forEach((key) => localStorage.removeItem(key));
    localStorage.setItem(SAVE_RESET_MARKER, SAVE_RESET_VERSION);
  } catch {
    // Private mode / storage disabled — nothing to reset.
  }
}

// Runs on import, i.e. before any useState initialiser reads the old save.
applyGlobalSaveReset();
// Weather rotates to a new condition every few hours
const WEATHER_STORAGE_KEY = "doghouse_weather_v1";
const WEATHER_ROTATE_MS = 3 * 60 * 60 * 1000;
const WEATHER_ORDER: WeatherType[] = ["sunny", "rainy", "snowy"];
/** Health can never be rained below this floor — the "caught a cold" threshold. */
const RAIN_HEALTH_FLOOR = 50;

function pickNewWeather(current: WeatherType): WeatherType {
  const opts = WEATHER_ORDER.filter((w) => w !== current);
  return opts[Math.floor(Math.random() * opts.length)];
}

export function weatherBlurb(w: WeatherType): string {
  if (w === "rainy") return "Rainy! ☔ The dog feels lethargic — energy drains faster.";
  if (w === "snowy") return "Snowy! ❄️ Snow joy — extra happiness, everything looks magical!";
  return "Sunny! ☀️ Outdoor play costs less energy!";
}

/** Downscale a full-res snapshot so dozens fit comfortably in localStorage. */
function downscaleSnapshot(dataUrl: string, maxDim: number): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        canvas.getContext("2d")!.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", 0.72));
      } catch {
        resolve(dataUrl);
      }
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

function loadSavedLayout(): RoomLayout | null {
  try {
    const raw = localStorage.getItem(LAYOUT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? (parsed as RoomLayout) : null;
  } catch {
    return null;
  }
}

const DEFAULT_STATS: PetStats = {
  name: "Happy",
  breed: "golden",
  collarColor: "#e11d48",
  energy: 85,
  happiness: 95,
  hunger: 20,
  health: 100,
  illness: null,
  medicines: {},
  level: 1,
  xp: 45,
  coins: 150, // ample starting coins to explore shop, accessories & bed colors
  treatsInventory: {
    biscuit: 5,
    beef_jerky: 3,
    cheddar: 2,
    carrot: 4,
    chicken_drum: 1,
  },
  lastFed: Date.now(),
  lastInteractionAt: Date.now(),
  trickProgress: {},
  unlockedSkills: ["fetch_master", "handshake_paw"],
  trainingPoints: 5,
  bedColors: {
    cushion: "#dc2626",
    frame: "#854d0e",
    blanket: "#fef3c7",
  },
  ownedAccessories: ["bowtie"],
  equippedAccessory: "bowtie",
  ownedOutfits: [],
  equippedOutfit: undefined,
  houseToy: "bone",
  unlockedBedStyles: ["classic"],
  currentBedStyle: "classic",
  ingredientsInventory: { ...DEFAULT_INGREDIENTS },
  ownedTools: [] as string[],
  ownedPlayground: [] as string[],
};

export default function App() {
  const mountRef = useRef<HTMLDivElement>(null);
  const parkSceneRef = useRef<ParkScene | null>(null);

  // Persistent Pet state
  const [stats, setStats] = useState<PetStats>(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("pet_game_stats_v3");
        if (saved) {
          const parsed = JSON.parse(saved);
          return {
            ...DEFAULT_STATS,
            ...parsed,
            unlockedSkills: parsed.unlockedSkills || DEFAULT_STATS.unlockedSkills,
            trainingPoints: parsed.trainingPoints ?? DEFAULT_STATS.trainingPoints,
            bedColors: parsed.bedColors || DEFAULT_STATS.bedColors,
            ownedAccessories: parsed.ownedAccessories || DEFAULT_STATS.ownedAccessories,
            equippedAccessory: parsed.equippedAccessory ?? DEFAULT_STATS.equippedAccessory,
            ownedOutfits: parsed.ownedOutfits || [],
            equippedOutfit: parsed.equippedOutfit ?? undefined,
            houseToy: parsed.houseToy || DEFAULT_STATS.houseToy,
            lastInteractionAt: parsed.lastInteractionAt ?? Date.now(),
            trickProgress: parsed.trickProgress || {},
            health: typeof parsed.health === "number" ? parsed.health : DEFAULT_STATS.health,
            illness: parsed.illness ?? null,
            medicines: parsed.medicines || {},
            ownedTools: parsed.ownedTools || [],
            ownedPlayground: parsed.ownedPlayground || [],
            ingredientsInventory: {
              ...DEFAULT_INGREDIENTS,
              ...(parsed.ingredientsInventory || {}),
            },
          };
        }
      } catch (e) {
        console.warn("Failed to load saved pet stats", e);
      }
    }
    return DEFAULT_STATS;
  });

  // ===== New feature states =====
  // Seasonal holiday (drives Easter eggs everywhere)
  const [holiday] = useState<HolidayId>(() => getCurrentHoliday());
  // Daily Login Streak (consecutive days the app was opened)
  const [streakDays, setStreakDays] = useState<number>(1);
  // Google-linked trainer account
  const [account, setAccount] = useState<LinkedAccount | null>(() => getAccount());
  // Photo Mode
  const [photoMode, setPhotoMode] = useState<boolean>(false);
  const [reviewPhoto, setReviewPhoto] = useState<string | null>(null);
  // Secret code easter egg
  const [activeSecretCode, setActiveSecretCode] = useState<SecretCodeDef | null>(null);
  // Cartoon black-screen chunk transitions (stairs, car rides)
  const [cartoonPhase, setCartoonPhase] = useState<CartoonPhase>(null);
  const [cartoonLabel, setCartoonLabel] = useState("Loading... 🐾");
  // New modals
  const [showBreedJournal, setShowBreedJournal] = useState<boolean>(false);
  const [showScoreboard, setShowScoreboard] = useState<boolean>(false);
  // Galaxy Arcade: the on-screen game list, open by default on arrival.
  const [showArcadeMenu, setShowArcadeMenu] = useState<boolean>(false);
  const [showBoneRushStore, setShowBoneRushStore] = useState<boolean>(false);
  const [boneRushTick, setBoneRushTick] = useState<number>(0);
  // Achievements re-evaluation tick (bumped whenever lifetime counters change)
  const [achTick, setAchTick] = useState<number>(0);

  // Action & Environment States
  const [currentAction, setCurrentAction] = useState<DogAction>("idle");
  // New Year countdown week (Dec 27–31): the world boots straight into night.
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>(() =>
    isNewYearCountdownActive() ? "night" : "day"
  );
  // Weather: rotates automatically every few hours, persisted across visits
  const [weatherState, setWeatherState] = useState<{ w: WeatherType; next: number }>(() => {
    try {
      const raw = localStorage.getItem(WEATHER_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { w: WeatherType; next: number };
        if (parsed && WEATHER_ORDER.includes(parsed.w) && typeof parsed.next === "number") {
          if (parsed.next > Date.now()) return parsed;
          // Timer expired while away: roll to a fresh condition now
          const w = pickNewWeather(parsed.w);
          return { w, next: Date.now() + WEATHER_ROTATE_MS };
        }
      }
    } catch {
      // ignore
    }
    return { w: "sunny" as WeatherType, next: Date.now() + WEATHER_ROTATE_MS };
  });
  const weather = weatherState.w;
  const weatherRef = useRef<WeatherType>(weather);
  weatherRef.current = weather;
  /** How long Happy has been soaked outside, measured in metabolism ticks. */
  const rainExposureRef = useRef(0);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [followCamera, setFollowCamera] = useState<boolean>(true);
  const [viewMode, setViewMode] = useState<HouseViewMode>("park");
  const [houseRoom, setHouseRoom] = useState<HouseRoom>("living");
  // ---- Birthday Cake Salon: the saved day (month + day, never a year) ----
  // On the saved day (checked at login) the whole city throws a party.
  const [birthday, setBirthday] = useState<BirthdayDate | null>(() => loadBirthday());
  const [partyActive, setPartyActive] = useState<boolean>(() => isBirthdayToday(loadBirthday()));
  const [partyPreview, setPartyPreview] = useState<boolean>(false);
  const [showBirthdaySalon, setShowBirthdaySalon] = useState<boolean>(false);
  // Town Hall: Bruno the clerk dog's step-by-step game tutorial
  const [showTutorial, setShowTutorial] = useState<boolean>(false);
  // The scene-init effect has [] deps, so it reads the live party flag via ref
  const partyActiveRef = useRef(partyActive);
  partyActiveRef.current = partyActive;
  const [showCookingModal, setShowCookingModal] = useState<boolean>(false);
  // Timed cooking: 2:00 countdown, then the park house glows red with a pot
  const [activeCookJob, setActiveCookJob] = useState<CookingJob | null>(() => {
    try {
      const raw = localStorage.getItem("doghouse_cookjob_v1");
      if (!raw) return null;
      const parsed = JSON.parse(raw) as CookingJob;
      if (!parsed || !parsed.endsAt) return null;
      return parsed;
    } catch {
      return null;
    }
  });
  // Memory Album: snapshots of the dog, persisted in localStorage
  const [photos, setPhotos] = useState<MemoryPhoto[]>(() => {
    try {
      const raw = localStorage.getItem(ALBUM_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as MemoryPhoto[]).slice(0, MAX_ALBUM_PHOTOS) : [];
    } catch {
      return [];
    }
  });
  const [showAlbum, setShowAlbum] = useState<boolean>(false);
  // New Year week: the hallway Happy Fone + the first-load invite prompt
  const [showPhone, setShowPhone] = useState<boolean>(false);
  const [showFullscreenTimer, setShowFullscreenTimer] = useState<boolean>(false);
  /** True when the fone was pulled out via the HUD phone button (side dock). */
  const [phoneFromHud, setPhoneFromHud] = useState<boolean>(false);
  const [showNyInvite, setShowNyInvite] = useState<boolean>(false);
  const [showHappyCollection, setShowHappyCollection] = useState<boolean>(false);
  // The car's dashboard sat-nav: appears after Happy walks to the car and
  // offers the two stops in the city (Supermarket lot / behind the Cake Store)
  const [showSatNav, setShowSatNav] = useState<boolean>(false);
  // Where the dashboard sat-nav was opened from (park offers city stops;
  // city adds 🏡 Home and lets you hop between lots).
  const [satNavFrom, setSatNavFrom] = useState<"park" | "city">("park");
  // Multiplayer group menu (opened from the little path machine). Design-only
  // for now — no lobby server is required to browse it.
  const [showMultiplayerMenu, setShowMultiplayerMenu] = useState<boolean>(false);
  const [mpMenuError, setMpMenuError] = useState<string | null>(null);
  // Astro Rocket statue prompt: "Astro Rocket — do you want to play?" opens
  // rocket-game.giessen.dev behind a cartoon iris.
  const [showAstroRocketPrompt, setShowAstroRocketPrompt] = useState<boolean>(false);
  // Live multiplayer group (the little path machine used to be design-only).
  const mpClientRef = useRef<MultiplayerClient | null>(null);
  const [mpStage, setMpStage] = useState<MpStage>("menu");
  const [mpSnapshot, setMpSnapshot] = useState<MpSnapshot | null>(null);
  const [mpYouId, setMpYouId] = useState<string | null>(null);
  const [mpSearchingCode, setMpSearchingCode] = useState<string | null>(null);
  const [mpShowMembers, setMpShowMembers] = useState(false);
  const [mpShowScoreboard, setMpShowScoreboard] = useState(false);
  // Incoming race-car invitation from a friend in the group.
  const [raceInvite, setRaceInvite] = useState<{ from: string; payload: RaceInvitePayload } | null>(null);
  const [mpRaceVote, setMpRaceVote] = useState<{ from: string; trackId: string } | null>(null);
  // Live multiplayer group size → drives how many convoy cars are parked in
  // the park. 0 = solo (no convoy). Wired to a preview from the group menu
  // until the host server is online.
  const [mpGroupSize, setMpGroupSize] = useState<number>(0);
  // Airport → Racing Car Island story. null = closed, otherwise the entry phase.
  const [airportAdventure, setAirportAdventure] = useState<AdventurePhase | null>(null);
  const [showRacingTickets, setShowRacingTickets] = useState(false);
  // Green Yes / green No confirmation when the player picks "Airport" on the sat-nav.
  const [showAirportConfirm, setShowAirportConfirm] = useState(false);
  // Café order menu (bottom sheet) + where Happy is sitting
  const [showCafeMenu, setShowCafeMenu] = useState<boolean>(false);
  // Café "dog service" cutscene: while set, the 3D server-dog POV plays out.
  const [cafeService, setCafeService] = useState<{ item: CafeItemDef; table: number } | null>(null);
  // Halloween: the trick-or-treat door cutscene + the kitchen unpack cutscene.
  const [halloweenCut, setHalloweenCut] = useState<{ houseName: string; houseIndex: number } | null>(null);
  const [halloweenUnpack, setHalloweenUnpack] = useState<boolean>(false);
  // Notice board (park pin wall) + the Daily Missions panel it opens.
  const [showNoticeBoard, setShowNoticeBoard] = useState<boolean>(false);
  const [showDailyMissions, setShowDailyMissions] = useState<boolean>(false);
  const [cafePlace, setCafePlace] = useState<"patio" | "inside">("patio");
  const [readyMeal, setReadyMeal] = useState<CookingJob | null>(() => {
    try {
      const raw = localStorage.getItem("doghouse_readymeal_v1");
      if (!raw) return null;
      const parsed = JSON.parse(raw) as CookingJob;
      if (!parsed || !parsed.recipeId) return null;
      return parsed;
    } catch {
      return null;
    }
  });
  const [showReadyModal, setShowReadyModal] = useState<boolean>(false);
  const [beaconClickTick, setBeaconClickTick] = useState<number>(0);
  const [cookMsLeft, setCookMsLeft] = useState<number>(0);

  // Modals, Shop & Sleep States
  const [showTreatsTray, setShowTreatsTray] = useState<boolean>(false);
  const [showChatModal, setShowChatModal] = useState<boolean>(false);
  const [showMiniGameSelector, setShowMiniGameSelector] = useState<boolean>(false);
  const [activeMiniGame, setActiveMiniGame] = useState<MiniGameType>("none");
  const [showCustomizer, setShowCustomizer] = useState<boolean>(false);
  const [showSkillTree, setShowSkillTree] = useState<boolean>(false);
  const [showTrainingModal, setShowTrainingModal] = useState<boolean>(false);
  const [showSettingsModal, setShowSettingsModal] = useState<boolean>(false);
  const [showShopModal, setShowShopModal] = useState<boolean>(false);
  const [showToolShop, setShowToolShop] = useState<boolean>(false);
  const [showPlaygroundShop, setShowPlaygroundShop] = useState<boolean>(false);
  const [playgroundShopItem, setPlaygroundShopItem] = useState<PlaygroundItemId>("swing");
  const [isSleeping, setIsSleeping] = useState<boolean>(false);
  const isSleepingRef = useRef<boolean>(false);
  isSleepingRef.current = isSleeping;
  const [irisPhase, setIrisPhase] = useState<IrisPhase>(null);
  const [editMode, setEditMode] = useState<boolean>(false);
  const [selectedEditId, setSelectedEditId] = useState<string | null>(null);
  const [settingsInitialTab, setSettingsInitialTab] = useState<"audio" | "pet" | "environment" | "achievements" | "account">("audio");

  // Toast notification state
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimeoutRef = useRef<number | null>(null);

  // Title screen: the menu shows until Start is pressed.
  const [started, setStarted] = useState<boolean>(false);
  // Site intro: the flying-star video + present beat plays before everything else.
  const [introDone, setIntroDone] = useState<boolean>(false);
  const [showLanguagePicker, setShowLanguagePicker] = useState<boolean>(false);
  const [language, setLanguage] = useState<LanguageId>(() => loadLanguage());

  // Health system panel & the blanket / chocolate-milk room
  const [showHealthPanel, setShowHealthPanel] = useState<boolean>(false);
  const [cozyOpen, setCozyOpen] = useState<boolean>(false);
  const [showStoryBook, setShowStoryBook] = useState<boolean>(false);
  const [story, setStory] = useState<Story | null>(null);

  // Overworld tabletop games (round table) + bedroom wardrobe (closet)
  const [showTabletopMenu, setShowTabletopMenu] = useState<boolean>(false);
  const [tabletopGame, setTabletopGame] = useState<TabletopGameId | null>(null);
  const [showWardrobe, setShowWardrobe] = useState<boolean>(false);
  const [showDungeons, setShowDungeons] = useState<boolean>(false);
  const [showAdvent, setShowAdvent] = useState<boolean>(false);
  const [showNews, setShowNews] = useState<boolean>(false);
  const [showTVStudio, setShowTVStudio] = useState<boolean>(false);
  const [showFlagQuestion, setShowFlagQuestion] = useState<boolean>(false);
  const [showCampfireStatus, setShowCampfireStatus] = useState<boolean>(false);

  const handleSelectLanguage = (lang: LanguageId) => {
    setLanguage(lang);
    saveLanguage(lang);
  };

  // Keep the browser tab title in the active language.
  useEffect(() => {
    document.title = translateText(language, "3D Dog Companion Game");
  }, [language]);

  /** Translate a UI source string for the active language (App's own JSX). */
  const t = (text: string, vars?: Record<string, string | number | undefined>) =>
    translateText(language, text, vars);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    toastTimeoutRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 3200);
  };

  // Live mirror of stats for scene callbacks registered once in the init effect
  const statsRef = useRef<PetStats>(stats);
  statsRef.current = stats;

  // Passive Bonuses Helper
  const hasSkill = (skillId: string) => stats.unlockedSkills?.includes(skillId);

  /**
   * Enter the Galaxy Arcade from the bedroom. Used by the 3D cabinet press and
   * by the HUD button (the cabinet is off-screen from the default bedroom
   * camera, so the button is the reliable route).
   */
  const handleOpenArcade = () => {
    const scene = parkSceneRef.current;
    if (!scene) return;
    sound.playButtonTap();
    scene.pulseBedroomArcade();
    scene.zoomToBedroomArcade(() => {
      playCartoonTransition(
        t("Zooming into the Galaxy Arcade... 🌌"),
        () => {
          scene.enterArcadeWorld("upstairs");
          // React must follow the scene, or the HUD keeps showing "Upstairs".
          setViewMode("arcade");
          setShowArcadeMenu(true);
        },
        t("🌌 Welcome to the Galaxy Arcade! Pick a game below, or tap a cabinet in 3D!")
      );
    });
  };

  // ===== Galaxy Arcade: launching a game and leaving the world =====
  // Both the 3D cabinets and the always-on ArcadeMenu route through these, so
  // every game is reachable in one tap no matter how the player gets there.
  const handleArcadeGameSelected = (gameId: string) => {
    const scene = parkSceneRef.current;
    if (!scene) return;
    scene.zoomToArcadeGame(gameId, () => {
      setActiveMiniGame(gameId as MiniGameType);
      setShowArcadeMenu(false);
      stampInteraction();
    });
  };

  const handleArcadeExit = () => {
    const scene = parkSceneRef.current;
    if (!scene) return;
    setShowArcadeMenu(false);
    scene.zoomToObject(scene.dog.group.position.clone().set(0, 1.6, 3.6), () => {
      playCartoonTransition(
        t("Heading home from the arcade... 🐾"),
        () => {
          scene.exitArcadeWorld();
          if (scene.viewMode === "house") {
            setViewMode("house");
            setHouseRoom("upstairs");
          } else {
            setViewMode("park");
          }
        },
        t(t("Back from the arcade! 🐾"))
      );
    });
  };

  // Initialize looping park ambient audio on first user gesture (gentle breeze & soft singing birds)
  useEffect(() => {
    const handleFirstGesture = () => {
      sound.startAmbient();
      window.removeEventListener("click", handleFirstGesture);
      window.removeEventListener("keydown", handleFirstGesture);
      window.removeEventListener("touchstart", handleFirstGesture);
    };
    window.addEventListener("click", handleFirstGesture);
    window.addEventListener("keydown", handleFirstGesture);
    window.addEventListener("touchstart", handleFirstGesture);
    return () => {
      window.removeEventListener("click", handleFirstGesture);
      window.removeEventListener("keydown", handleFirstGesture);
      window.removeEventListener("touchstart", handleFirstGesture);
    };
  }, []);

  // Save pet stats to localStorage (FIX: now saves to the same key it loads)
  useEffect(() => {
    try {
      localStorage.setItem("pet_game_stats_v3", JSON.stringify(stats));
    } catch (e) {
      console.warn("Failed to save pet stats", e);
    }
  }, [stats]);

  // ---- Live multiplayer client: group chat is replaced by real race invites ----
  useEffect(() => {
    const client = new MultiplayerClient();
    mpClientRef.current = client;
    const unsub = client.on((e) => {
      if (e.type === "joined") {
        setMpSnapshot(e.snapshot);
        setMpYouId(e.you);
        setMpStage("lobby");
        setMpSearchingCode(null);
        setMpMenuError(null);
      } else if (e.type === "member_joined" || e.type === "member_left" || e.type === "member_updated" || e.type === "started") {
        setMpSnapshot(e.snapshot);
      } else if (e.type === "xp") {
        setMpSnapshot((s) => (s ? { ...s, scores: e.scores } : s));
      } else if (e.type === "error") {
        setMpMenuError(e.message);
        setMpStage("menu");
      } else if (e.type === "custom" && e.kind === "race_invite") {
        setRaceInvite({ from: e.from, payload: e.payload });
      } else if (e.type === "custom" && e.kind === "race_track_vote" && e.payload.trackId) {
        setMpRaceVote({ from: e.from, trackId: e.payload.trackId });
      } else if (e.type === "disconnected") {
        setMpStage("menu");
        setMpSnapshot(null);
      }
    });
    return () => {
      unsub();
      client.leaveGroup();
      mpClientRef.current = null;
    };
  }, []);

  const mpProfile = () => ({
    name: stats.name,
    dogName: stats.name,
    breed: stats.breed,
    collarColor: stats.collarColor,
    balance: stats.coins,
    health: stats.health,
    level: levelFromXp(stats.xp),
    mostPlayed: "Racing Car Island",
    achievements: 0,
    googleVerified: !!stats.linkedAccount,
  });
  const handleMpCreate = () => {
    setMpStage("searching");
    setMpMenuError(null);
    mpClientRef.current?.createGroup(mpProfile());
  };
  const handleMpJoin = (code: string) => {
    setMpSearchingCode(code);
    setMpStage("searching");
    setMpMenuError(null);
    mpClientRef.current?.joinGroup(code, mpProfile());
  };
  const handleMpLeave = () => {
    mpClientRef.current?.leaveGroup();
    setMpSnapshot(null);
    setMpYouId(null);
    setMpStage("menu");
    setShowMultiplayerMenu(false);
  };

  // Daily Login Streak: consecutive-day tracking with milestone bonuses
  useEffect(() => {
    try {
      const KEY = "doghouse_streak_v1";
      const today = new Date().toDateString();
      const raw = localStorage.getItem(KEY);
      const parsed = raw ? JSON.parse(raw) as { last: string; count: number; claimed: number[] } : null;
      let count = 1;
      if (parsed) {
        if (parsed.last === today) {
          count = parsed.count;
        } else {
          const yesterday = new Date(Date.now() - 86400000).toDateString();
          count = parsed.last === yesterday ? parsed.count + 1 : 1;
        }
      }
      localStorage.setItem(KEY, JSON.stringify({ last: today, count, claimed: parsed?.claimed || [] }));
      setStreakDays(count);
      // Milestone bonuses at 3 / 7 / 30 day streaks (claimed once per streak)
      const milestones: Record<number, number> = { 3: 25, 7: 60, 30: 150 };
      const claimed = new Set(parsed?.claimed || []);
      if (milestones[count] && !claimed.has(count)) {
        claimed.add(count);
        localStorage.setItem(KEY, JSON.stringify({ last: today, count, claimed: [...claimed] }));
        const bonus = milestones[count];
        bumpLifetime("coinsEarned", bonus);
        setStats((prev) => ({ ...prev, coins: prev.coins + bonus }));
        confetti({ particleCount: 60, spread: 70, origin: { y: 0.4 } });
        sound.playRewardFanfare();
        showToast(t("🔥 {v1}-day login streak! +{v2} Treat Coins!", { v1: count, v2: bonus }));
      } else if (count > 1 && parsed?.last !== today) {
        showToast(t("🔥 Daily streak: Day {v1}! Come back tomorrow!", { v1: count }));
      }
    } catch {
      // ignore
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Achievements: re-evaluate milestone badges after every meaningful event
  useEffect(() => {
    const already = stats.unlockedAchievements || [];
    const newly = evaluateAchievements(
      { stats, lifetime: getLifetime(), holiday },
      already
    );
    if (newly.length === 0) return;
    setStats((prev) => ({
      ...prev,
      unlockedAchievements: [...(prev.unlockedAchievements || []), ...newly],
      coins: prev.coins + newly.length * 10, // badge bonus
    }));
    newly.forEach((id) => {
      const a = ACHIEVEMENTS.find((x) => x.id === id);
      if (a) {
        confetti({ particleCount: 70, spread: 75, origin: { y: 0.5 } });
        showToast(t("🏅 Achievement unlocked: {v1}! (+10 Coins)", { v1: t(a.name) }));
        sound.playRewardFanfare();
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stats.energy, stats.happiness, stats.trickProgress, stats.foundSecretCodes, achTick, holiday]);

  // Badge Case: award permanent cosmetic badges when skill-tree milestones land.
  // Derived purely from unlockedSkills, so it re-checks only when the tree grows.
  useEffect(() => {
    const already = stats.earnedBadges || [];
    const newly = evaluateBadges(stats, already);
    if (newly.length === 0) return;
    const reward = newly.reduce((sum, id) => {
      const b = getBadge(id);
      return sum + (b ? BADGE_COIN_REWARD[b.rarity] : 10);
    }, 0);
    setStats((prev) => ({
      ...prev,
      earnedBadges: [...(prev.earnedBadges || []), ...newly],
      coins: prev.coins + reward,
    }));
    newly.forEach((id) => {
      const b = getBadge(id);
      if (!b) return;
      confetti({ particleCount: 80, spread: 80, origin: { y: 0.45 } });
      showToast(t("🏅 Badge Case: {v1} unlocked! (+{v2} Coins)", { v1: t(b.name), v2: BADGE_COIN_REWARD[b.rarity] }));
      sound.playRewardFanfare();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stats.unlockedSkills]);

  // Pin (or unpin) a Badge Case emblem as the trainer's showcase badge.
  const handlePinBadge = (badgeId: string | null) => {
    if (badgeId) {
      const earned = new Set(stats.earnedBadges || []);
      if (!earned.has(badgeId) || !BADGE_CASE.some((b) => b.id === badgeId)) return;
    }
    sound.playButtonTap();
    setStats((prev) => ({ ...prev, pinnedBadge: badgeId }));
    showToast(
      badgeId
        ? t("📌 {v1} pinned to your profile!", { v1: t(getBadge(badgeId)?.name ?? "Badge") })
        : t("Badge unpinned.")
    );
  };

  // Persist the Memory Album (guarded: photos can be big, drop oldest if full)
  useEffect(() => {
    try {
      localStorage.setItem(ALBUM_STORAGE_KEY, JSON.stringify(photos));
    } catch (e) {
      console.warn("Album full, dropping oldest non-favorite", e);
      setPhotos((prev) => {
        if (prev.length === 0) return prev;
        const idx = prev.findIndex((p) => !p.favorite);
        const next = [...prev];
        next.splice(idx >= 0 ? idx : prev.length - 1, 1);
        return next;
      });
    }
  }, [photos]);

  // Stamp a meaningful interaction (feeds emotion + neglect tracking)
  const stampInteraction = () => {
    setStats((prev) => ({ ...prev, lastInteractionAt: Date.now() }));
  };

  /** Finished an activity with Happy — stoke the campfire, maybe pay a milestone. */
  const notifyCampfireActivity = () => {
    const result = registerCampfireActivity();
    parkSceneRef.current?.lightCampfire(campfireHeat(result.state), result.justLit);
    if (result.justLit) {
      sound.playRewardFanfare();
      showToast(t(CAMPFIRE_FIRST_LIGHT_LINE));
    } else if (result.reward) {
      const bonus = result.reward.coins;
      bumpLifetime("coinsEarned", bonus);
      setStats((prev) => ({ ...prev, coins: prev.coins + bonus }));
      confetti({ particleCount: 120, spread: 90, origin: { y: 0.55 } });
      sound.playRewardFanfare();
      showToast(t("🔥 Campfire Day {v1}! +{v2} coins!", { v1: result.reward.day, v2: bonus }));
    } else if (result.newDay) {
      showToast(t("🔥 Campfire lit — Day {v1} streak!", { v1: result.state.streak }));
    }
  };

  /** Light one of the four December Sunday torches. */
  const handleChristmasTorch = () => {
    const result = lightChristmasTorch();
    if (!result) {
      const s = getChristmasTableState();
      if (!s.isSunday) showToast(t("🕯️ You can light one torch every Sunday."));
      else if (s.litCount >= 4) showToast(t("🕯️ All four torches are glowing! Merry Christmas!"));
      else showToast(t("🕯️ You've already lit a torch this Sunday."));
      return;
    }
    parkSceneRef.current?.setChristmasTorches(result.litCount);
    bumpLifetime("coinsEarned", result.coins);
    setStats((prev) => ({ ...prev, coins: prev.coins + result.coins }));
    confetti({ particleCount: 70, spread: 80, origin: { y: 0.6 } });
    sound.playRewardFanfare();
    showToast(
      result.bonus
        ? t("🕯️ The fourth torch is lit! +{v1} coins!", { v1: result.coins })
        : t("🕯️ Torch {v1} of 4 lit — +{v2} coins!", { v1: result.litCount, v2: result.coins })
    );
  };

  /** Apply an Advent calendar door reward to the player's save. */
  const handleAdventReward = (reward: AdventReward, day: number) => {
    setStats((prev) => {
      const nextXp = prev.xp + reward.xp;
      const ownedOutfits = prev.ownedOutfits || [];
      const ownedAccessories = prev.ownedAccessories || [];
      return {
        ...prev,
        coins: prev.coins + reward.coins,
        xp: nextXp,
        level: levelFromXp(nextXp),
        happiness: Math.min(100, prev.happiness + 5),
        treatsInventory: reward.treatId
          ? {
              ...(prev.treatsInventory || {}),
              [reward.treatId]: (prev.treatsInventory?.[reward.treatId] || 0) + reward.treatCount,
            }
          : prev.treatsInventory,
        // Each door hides a wearable. Equip it right away.
        ownedOutfits: reward.outfitId && !ownedOutfits.includes(reward.outfitId)
          ? [...ownedOutfits, reward.outfitId]
          : ownedOutfits,
        equippedOutfit: reward.outfitId ?? prev.equippedOutfit,
        ownedAccessories: reward.accessoryId && !ownedAccessories.includes(reward.accessoryId)
          ? [...ownedAccessories, reward.accessoryId]
          : ownedAccessories,
        equippedAccessory: reward.accessoryId ?? prev.equippedAccessory,
      };
    });
    if (reward.outfitId) parkSceneRef.current?.dog.setOutfit(reward.outfitId);
    if (reward.accessoryId) parkSceneRef.current?.dog.setAccessory(reward.accessoryId);
    bumpLifetime("coinsEarned", reward.coins);
    logDayEvent("miniGames", `Advent calendar door ${day} — ${reward.itemName || "gift"}`);
    setAchTick((t) => t + 1);
    confetti({ particleCount: 45, spread: 70, origin: { y: 0.6 } });
    sound.playRewardFanfare();
    showToast(
      reward.itemName
        ? t("🎁 Day {v1}: {v2} {v3} unlocked!", { v1: day, v2: reward.itemIcon ?? "", v3: t(reward.itemName) })
        : t("🎁 Day {v1}: +{v2} XP!", { v1: day, v2: reward.xp })
    );
  };

  // Current emotion, recomputed whenever stats change
  const emotion = React.useMemo(
    () =>
      deriveEmotion({
        energy: stats.energy,
        happiness: stats.happiness,
        hunger: stats.hunger,
        lastInteractionAt: stats.lastInteractionAt,
        isSleeping,
      }),
    [stats.energy, stats.happiness, stats.hunger, stats.lastInteractionAt, isSleeping]
  );

  // Natural slow metabolism over time (+ loneliness when ignored)
  // Rain makes the dog lethargic: energy drains twice as fast, and staying
  // out in the rain too long soaks him: health sinks toward 50 and he catches
  // a cold ("Happy has a sneeze and wants some chocolate milk.").
  useEffect(() => {
    const timer = setInterval(() => {
      const rainy = weatherRef.current === "rainy";
      const scene = parkSceneRef.current;
      const indoors = !!scene && scene.viewMode === "house";
      const soaked = rainy && !indoors;
      setStats((prev) => {
        const newHunger = Math.min(100, prev.hunger + 1);
        const drain = (newHunger > 70 ? 2 : 1) * (rainy ? 2 : 1);
        const newEnergy = Math.max(10, prev.energy - drain);
        const neglected = Date.now() - (prev.lastInteractionAt || Date.now()) > 3 * 60 * 1000;
        return {
          ...prev,
          hunger: newHunger,
          energy: newEnergy,
          happiness: neglected ? Math.max(0, prev.happiness - 4) : prev.happiness,
          ...tickHealth(prev, neglected, soaked),
        };
      });
      // Exposure builds while soaked and dries off indoors / in the sun.
      rainExposureRef.current = soaked
        ? Math.min(12, rainExposureRef.current + 1)
        : Math.max(0, rainExposureRef.current - 2);
    }, 45000);
    return () => clearInterval(timer);
  }, []);

  /**
   * Health drift for one metabolism tick: a neglected, empty, sick pup gets
   * worse; a well-cared-for healthy one heals back toward 100. Getting rained
   * on drags health down to (but never below) 50 and eventually causes a cold.
   */
  const tickHealth = (prev: PetStats, neglected: boolean, soaked: boolean): Partial<PetStats> => {
    const health = prev.health ?? 100;
    const illness = getIllness(prev.illness);

    // Soaked outside: health slides toward the 50-point "cold" floor.
    if (soaked && rainExposureRef.current >= 2) {
      const ramp = Math.min(6, rainExposureRef.current - 1); // grows the longer he stays out
      const nextHealth = Math.max(RAIN_HEALTH_FLOOR, health - 2 * ramp);
      if (nextHealth <= RAIN_HEALTH_FLOOR && !illness) {
        return {
          health: RAIN_HEALTH_FLOOR,
          illness: "cold",
          happiness: Math.max(0, prev.happiness - 2),
        };
      }
      return {
        health: nextHealth,
        happiness: Math.max(0, prev.happiness - 2),
      };
    }

    if (illness) {
      // A cold never sinks health below the 50-point floor.
      const floor = illness.id === "cold" ? RAIN_HEALTH_FLOOR : 0;
      return {
        health: Math.max(floor, clampHealth(health - illness.healthDrain * (neglected ? 1.6 : 1))),
        energy: Math.max(10, prev.energy - illness.energyDrain),
        happiness: Math.max(0, prev.happiness - illness.joyDrain),
      };
    }

    // Well and looked after: slow natural recovery, capped at 100.
    const wellFed = prev.hunger < 70;
    const heal = wellFed && !neglected ? NATURAL_HEAL_RATE : 0;
    if (heal === 0 && health >= 100) return {};
    return { health: clampHealth(health + heal) };
  };

  /** A neglected, low-energy, or hungry pup can pick up a minor ailment. */
  const maybeCatchIllness = (): IllnessDef | null => {
    const scene = parkSceneRef.current;
    // Indoors (his own room) and in bed he stays snug and well.
    if (scene && scene.viewMode === "house" && scene.houseRoom === "upstairs") return null;
    if (weatherRef.current === "rainy") return null;

    const health = stats.health ?? 100;
    const risk =
      (100 - health) * 0.09 +                        // low health raises risk
      (100 - Math.min(100, stats.energy)) * 0.04 +   // tired raises risk
      Math.max(0, stats.hunger - 60) * 0.05 +        // empty belly raises risk
      1.6;                                            // base chance per tick

    if (Math.random() * 100 > risk) return null;
    return rollIllness();
  };

  // Persist furniture layout from edit mode
  const saveLayout = () => {
    const scene = parkSceneRef.current;
    if (!scene) return;
    try {
      localStorage.setItem(LAYOUT_STORAGE_KEY, JSON.stringify(scene.getLayout()));
    } catch (e) {
      console.warn("Failed to save furniture layout", e);
    }
  };

  // Anime iris transition helper (stairs: black circle closes, room swaps, opens)
  const playIrisTransition = (swapRoom: () => void, arrivedToast: string) => {
    setIrisPhase("closing");
    window.setTimeout(() => {
      swapRoom();
      setIrisPhase("opening");
      showToast(arrivedToast);
      window.setTimeout(() => setIrisPhase(null), 1100);
    }, 1050);
  };

  /**
   * Cartoon black-screen chunk loader: the screen goes dark with a bouncing
   * cartoon pup 🐾, the chunk swaps behind the darkness, then the black
   * screen disappears cartoon-style. (Stairs, car rides.)
   */
  const playCartoonTransition = (label: string, swapWorld: () => void, arrivedToast?: string) => {
    setCartoonLabel(label);
    setCartoonPhase("closing");
    window.setTimeout(() => {
      swapWorld();
      setCartoonPhase("opening");
      if (arrivedToast) showToast(arrivedToast);
      window.setTimeout(() => setCartoonPhase(null), 950);
    }, 750);
  };

  /**
   * Astro Rocket prompt → launch: the cartoon iris closes over the app while
   * rocket-game.giessen.dev opens in a new tab, then the iris reopens. The
   * tab is grabbed synchronously on the click gesture so popup blockers
   * don't eat the delayed navigation.
   */
  const handleAstroRocketPlay = () => {
    sound.playButtonTap();
    setShowAstroRocketPrompt(false);
    let win: Window | null = null;
    try {
      win = window.open("about:blank", "_blank");
    } catch {
      win = null;
    }
    sound.playWhistle();
    playIrisTransition(
      () => {
        const url = "https://rocket-game.giessen.dev";
        if (win && !win.closed) {
          win.location.href = url;
        } else {
          window.open(url, "_blank", "noopener");
        }
      },
      t("Launching Astro Rocket... 🚀")
    );
  };

  // Initialize Three.js Park Scene
  useEffect(() => {
    if (!mountRef.current) return;

    const scene = new ParkScene(
      mountRef.current,
      stats.breed,
      stats.collarColor,
      undefined,
      undefined,
      undefined,
      loadSavedLayout()
    );
    parkSceneRef.current = scene;
    // Friend chat + fireworks finale beat signals for the UI layer.
    scene.onFriendChat = (c) => setFriendChat(c);
    scene.onFinaleCredits = (s) => setFinaleCredits(s);
    scene.onFinaleCinematic = (a) => {
      setFinaleCinematic(a);
      // The show owns the screen — any pending party countdown steps aside.
      if (a) clearPartyTimers();
    };
    // Dev-only escape hatch for QA in the browser console.
    if (import.meta.env.DEV) {
      (window as unknown as { __dogScene?: ParkScene }).__dogScene = scene;
    }

    scene.onFetchSuccess = (points) => {
      sound.playRewardFanfare();
      confetti({ particleCount: 50, spread: 60, origin: { y: 0.7 } });

      const coinMultiplier = hasSkill("treasure_hunter") ? 1.5 : 1.0;
      const coinsEarned = Math.round(15 * coinMultiplier);
      // Weather shapes the fetch payoff: sunshine boosts, rain drags, snow joys
      const w = weatherRef.current;
      const fetchEnergyCost = w === "sunny" ? 3 : w === "rainy" ? 12 : 8;
      const fetchJoy = w === "snowy" ? 15 : 10;

      logDayEvent("fetches", "Caught a fetch ball");
      bumpLifetime("coinsEarned", coinsEarned);
      setAchTick((t) => t + 1);
      showToast(
        t("Good dog, {v1}! Caught the ball! (+{v2} XP, +{v3} Coins)", { v1: stats.name, v2: points, v3: coinsEarned }) +
          (w === "sunny" ? t(" ☀️ Sunshine boost!") : w === "rainy" ? t(" ☔ Rainy-day drag...") : "")
      );

      setStats((prev) => {
        const nextXp = prev.xp + points;
        const newLevel = levelFromXp(nextXp);
        const leveledUp = newLevel > prev.level;
        if (leveledUp) {
          showToast(t("🌟 Level Up! {v1} is now Level {v2}! (+1 Training Point)", { v1: prev.name, v2: newLevel }));
        }
        return {
          ...prev,
          xp: nextXp,
          level: newLevel,
          trainingPoints: leveledUp ? prev.trainingPoints + 1 : prev.trainingPoints,
          coins: prev.coins + coinsEarned,
          happiness: Math.min(100, prev.happiness + fetchJoy),
          energy: Math.max(0, prev.energy - fetchEnergyCost),
        };
      });
      notifyCampfireActivity();
    };

    scene.onPetClicked = () => {
      handlePetClick();
    };

    // Apply saved accessories, bed colors and house toy
    if (stats.equippedAccessory) {
      scene.dog.setAccessory(stats.equippedAccessory);
    }
    // Body outfits layer on top of the fur and sit alongside the hat slot.
    if (stats.equippedOutfit) scene.dog.setOutfit(stats.equippedOutfit);
    scene.setHasAxe((stats.ownedTools || []).includes("axe"));
    scene.setOwnedPlayground(stats.ownedPlayground || []);
    scene.setOpenedPresents(stats.openedPresents || []);
    scene.setClothingState(stats.ownedAccessories || [], stats.equippedAccessory);
    if (stats.bedColors) {
      scene.updateBedColors(stats.bedColors);
    }
    if (stats.houseToy) {
      scene.updateHouseToy(stats.houseToy);
    }

    scene.onHouseEntered = () => {
      setViewMode("house");
      setHouseRoom(scene.houseRoom || "living");
      showToast(t("Entered the Dog House! Living room + Kitchen — click the 🍲 KITCHEN mat!"));
    };

    scene.onRoomChanged = (room) => {
      setHouseRoom(room);
      if (room === "kitchen") {
        showToast(t("Welcome to the Kitchen! Click the big pot in the middle to cook! 🍲"));
      } else if (room === "hallway") {
        showToast(t("The hallway! Black doorways to every room — and stairs going up... 👀"));
      } else if (room === "upstairs") {
        showToast(t("The upstairs bedroom! Shhh... the bed is up here. 🛏️"));
      } else if (room === "bathroom") {
        showToast(t("The bathroom! Click the shower to see Happy sitting in the bathtub. 🛁"));
      }
    };

    scene.onStairsClimbed = () => {
      playCartoonTransition(
        t("Loading the bedroom... 🐾"),
        () => {
          scene.enterUpstairs();
        },
        t("Upstairs bedroom! {v1} made it to the top! 🛏️✨", { v1: stats.name })
      );
    };

    // Every room exit is a black doorway: Happy physically walks into the
    // black wall panel, then we swap rooms and announce where he's going.
    scene.onDoorWalkedThrough = (room, label) => {
      setViewMode("house");
      setHouseRoom(room);
      playCartoonTransition(
        t("{v1} is walking into the {v2}… 🐾", { v1: stats.name, v2: label }),
        () => {
          if (room === "kitchen") scene.enterKitchen();
          else if (room === "hallway") scene.enterHallway();
          else if (room === "upstairs") scene.enterUpstairs();
          else if (room === "bathroom") scene.enterBathroom();
          else scene.enterLivingRoom();
        },
        t("Arrived in the {v1}! 🐾", { v1: label })
      );
    };

    // Bath-time guidance: nudge the player through the tub routine.
    scene.onBathEvent = (step) => {
      if (step === "soap") showToast(t("🧴 Press the bottle to squeeze the shampoo over Happy!"));
      else if (step === "rub") showToast(t("🫧 Tap Happy to rub the lather in!"));
      else if (step === "rinse") showToast(t("🚿 Unclip the shower head and rinse the foam off!"));
      else showToast(t("✨ All clean! Happy is fresh and fluffy!"));
    };

    // ---- The little car: a fully 3D cinematic ride seen from the side ----
    // Park drive-off → forest highway (side view) → city parking lot.
    // First, though: Happy walks to the car and the dashboard sat-nav pops up
    // to ask WHERE — 🛒 Supermarket or 🎂 Cake Store (park behind the shop).
    scene.onCarSatNav = (from) => {
      setSatNavFrom(from);
      setShowSatNav(true);
    };
    scene.onCarRideMidway = () => {
      playCartoonTransition(
        t("Cruising down the highway... 🚗💨"),
        () => {
          scene.startHighwayToCity();
        }
      );
    };
    scene.onCityApproach = () => {
      playCartoonTransition(
        t("Arriving in the city... 🏙️"),
        () => {
          scene.startLotPullIn();
        }
      );
    };
    scene.onArrivedInCity = () => {
      setViewMode("city");
      logDayEvent("carRides", "Rode the car to the City Park");
      bumpLifetime("carRides", 1);
      setAchTick((t) => t + 1);
      const dest = scene.carDestination;
      if (dest === "airport") {
        // The underground car park is the start of the whole airport story:
        // Happy hops out, walks up to the cockpit and meets the attendant dog.
        setAirportAdventure("garage");
        return;
      }
      showToast(
        dest === "cakestore"
          ? t("🎂 Parked behind the Cake Store! Walk around the front and step inside for a treat!")
          : t("🏙️ Parked at the City lot! Try the 🛒 Supermarket, 🏋️ Gym — or drive to the pink 🎂 Cake Store!")
      );
    };
    scene.onCarReturnMidway = () => {
      playCartoonTransition(
        t("Cruising home through the forest... 🌲🚗"),
        () => {
          scene.startHighwayHome();
        }
      );
    };
    scene.onHomeApproach = () => {
      playCartoonTransition(
        t("Almost home... 🏡"),
        () => {
          scene.startHomeArrival();
        }
      );
    };
    scene.onArrivedHome = () => {
      setViewMode("park");
      setHouseRoom("living");
      showToast(t("Home sweet home! 🏡"));
    };

    // ---- City buildings open their minigames ----
    scene.onSupermarketClicked = () => {
      setActiveMiniGame("supermarket");
    };
    scene.onGymClicked = () => {
      setActiveMiniGame("gym");
    };
    // ---- The little path machine opens the Multiplayer group menu ----
    scene.onMultiplayerMachineClicked = () => {
      stampInteraction();
      setMpMenuError(null);
      setShowMultiplayerMenu(true);
    };
    // ---- The Astro Rocket statue asks "do you want to play?" ----
    scene.onAstroRocketClicked = () => {
      stampInteraction();
      sound.playSelectDing();
      setShowAstroRocketPrompt(true);
    };

    // ---- The Birthday Cake Store: click it to walk in through the transition ----
    scene.onCakeStoreClicked = () => {
      playCartoonTransition(
        t("Stepping into the Cake Store... 🎂"),
        () => {
          scene.enterCakeStore();
          setViewMode("cakestore");
        },
        t("Welcome to the Cake Store! Talk to Chef Biscuit behind the counter 🐾")
      );
    };
    scene.onStoreDogTalked = () => {
      setShowBirthdaySalon(true);
    };
    scene.onCakeStoreExited = () => {
      setViewMode("city");
      showToast(t("Back out on the city street! 🏙️"));
    };

    // ---- New civic buildings: Music School, Town Hall & Library ----
    scene.onMusicSchoolClicked = () => {
      playCartoonTransition(
        t("Stepping into the Music School... 🎵"),
        () => {
          scene.enterMusicSchool();
          setViewMode("musicschool");
        },
        t("Welcome to the Music School! Tap an instrument to hear it play! 🎵")
      );
    };
    scene.onMusicSchoolExited = () => {
      setViewMode("city");
      showToast(t("Back out on the city street! 🎶"));
    };
    scene.onInstrumentPlayed = (label) => {
      showToast(t("🎵 Happy plays the {v1}!", { v1: t(label) }));
    };
    scene.onTownHallClicked = () => {
      playCartoonTransition(
        t("Stepping into the Town Hall... 🏛️"),
        () => {
          scene.enterTownHall();
          setViewMode("townhall");
        },
        t("The Town Hall! Talk to Bruno the clerk dog for a tutorial. 🐾")
      );
    };
    scene.onTownHallExited = () => {
      setViewMode("city");
      showToast(t("Back out on the city street! 🏛️"));
    };
    scene.onClerkTalked = () => {
      setShowTutorial(true);
    };
    scene.onLibraryClicked = () => {
      playCartoonTransition(
        t("Stepping into the Library... 📚"),
        () => {
          scene.enterLibrary();
          setViewMode("library");
        },
        t("The Library! Tap a glowing book to read a story. 📖")
      );
    };
    scene.onLibraryExited = () => {
      setViewMode("city");
      showToast(t("Back out on the city street! 📚"));
    };
    scene.onBookPicked = () => {
      setStory(null);
      setShowStoryBook(true);
    };
    scene.onBenchRest = () => {
      stampInteraction();
      setStats((prev) => ({
        ...prev,
        energy: Math.min(100, prev.energy + 12),
        happiness: Math.min(100, prev.happiness + 6),
      }));
      showToast(t("🪑 Ahhh… a nice bench rest! (+12 Energy, +6 Joy)"));
    };

    // ---- Biscuit Bottom Park: fountain, ducks, picnics, playground, kiosk ----
    // Every park feature is tap-able; rewards are rate-limited so the park
    // stays fun without becoming an infinite stat tap.
    const parkLastRewardAt: Record<string, number> = {};
    const parkReward = (
      key: string,
      cooldownMs: number,
      toast: string,
      apply: (prev: PetStats) => PetStats
    ) => {
      stampInteraction();
      const now = Date.now();
      const rewarded = (parkLastRewardAt[key] ?? 0) + cooldownMs <= now;
      parkLastRewardAt[key] = now;
      setStats((prev) => (rewarded ? apply(prev) : { ...prev, lastInteractionAt: now }));
      showToast(t(toast));
    };
    scene.onParkDuckPoked = () => {
      parkReward(
        "duck",
        6000,
        "🦆 Quack-quack! The pond crew says hi! (+4 Joy)",
        (prev) => ({ ...prev, happiness: Math.min(100, prev.happiness + 4) })
      );
    };
    scene.onParkFountainTapped = () => {
      parkReward(
        "fountain",
        15000,
        "⛲ Splash-tastic! The fountain is magnificent! (+6 Joy)",
        (prev) => ({ ...prev, happiness: Math.min(100, prev.happiness + 6) })
      );
    };
    scene.onParkPicnicTapped = () => {
      parkReward(
        "picnic",
        30000,
        "🧺 Nom nom… the picnic sandwiches were delicious! (+10 Energy, +4 Joy)",
        (prev) => ({
          ...prev,
          energy: Math.min(100, prev.energy + 10),
          happiness: Math.min(100, prev.happiness + 4),
        })
      );
    };
    scene.onParkPlaygroundTapped = () => {
      parkReward(
        "playground",
        20000,
        "🛝 Wheee! The swings are the best! (+8 Joy, -2 Energy)",
        (prev) => ({
          ...prev,
          happiness: Math.min(100, prev.happiness + 8),
          energy: Math.max(0, prev.energy - 2),
        })
      );
    };
    scene.onParkKioskTapped = () => {
      parkReward(
        "kiosk",
        20000,
        "🍋 A juicy lemonade at the kiosk! (+5 Energy)",
        (prev) => ({ ...prev, energy: Math.min(100, prev.energy + 5) })
      );
    };
    scene.onParkGazeboTapped = () => {
      parkReward(
        "gazebo",
        20000,
        "⛱️ A shady rest in the gazebo… so peaceful! (+8 Energy)",
        (prev) => ({ ...prev, energy: Math.min(100, prev.energy + 8) })
      );
    };
    scene.onParkPondTapped = () => {
      parkReward(
        "pond",
        10000,
        "🦆 The ducks paddle over for a look! (+3 Joy)",
        (prev) => ({ ...prev, happiness: Math.min(100, prev.happiness + 3) })
      );
    };

    // ---- Boutique Row neighbours: Halloween trick-or-treat ----
    scene.onTrickOrTreat = (houseName, firstVisit, houseIndex) => {
      if (!firstVisit) {
        showToast(t("🎃 You already trick-or-treated at {v1} — try another door!", { v1: t(houseName) }));
        return;
      }
      // Play the full 3D door cutscene, then the candy is handed over.
      setHalloweenCut({ houseName, houseIndex });
    };
    // The kitchen counter: press it to unpack the Halloween bucket (3D cutscene).
    scene.onKitchenCounterClicked = () => {
      const s = statsRef.current;
      const candy = s.halloweenCandy || {};
      const hasCandy = Object.keys(candy).length > 0;
      if (hasCandy && !s.halloweenUnpacked) {
        setHalloweenUnpack(true);
      } else if (s.halloweenUnpacked) {
        showToast(t("🍬 The candy is already unpacked and stored in the pantry!"));
      } else {
        showToast(t("🐾 Happy sniffs the counter… nothing to unpack yet. Go trick-or-treating on Halloween!"));
      }
    };
    // Restore which houses were already visited (persisted across sessions).
    scene.setTrickOrTreatedHouses(statsRef.current.trickOrTreatedHouses || []);

    // ---- Notice board ("pin wall") next to the park dog house ----
    scene.onNoticeBoardClicked = () => {
      setShowNoticeBoard(true);
    };

    // ---- Café: patio seating, interior counter, barista & menu ----
    scene.onCafeClicked = () => {
      playCartoonTransition(
        t("Stepping into Happy Café... ☕"),
        () => {
          scene.enterCafe();
          setViewMode("cafe");
        },
        t("Welcome to Happy Café! Order at the counter. ☕")
      );
    };
    scene.onCafeExited = () => {
      setViewMode("city");
      showToast(t("Back out on Boutique Row! ☕"));
    };
    scene.onCafeSit = (place) => {
      stampInteraction();
      setCafePlace(place);
      setShowCafeMenu(true);
    };
    scene.onCafeDogTalked = () => {
      // The café chatter bubble is rendered in the 3D world; nothing else needed.
    };

    // ---- Airport: step inside the terminal → the cockpit story ----
    scene.onAirportClicked = () => {
      sound.playButtonTap();
      setAirportAdventure("cockpit");
    };
    // ---- Boutique Row: the Racing Cars ticket shop ----
    scene.onRacingCarsClicked = () => {
      sound.playButtonTap();
      setShowRacingTickets(true);
    };

    // ---- Boutique Row: 3D Clothing Boutique, Tool Store & NPC presents ----
    scene.onClothingStoreClicked = () => {
      playCartoonTransition(
        t("Stepping into the Boutique... 👗"),
        () => {
          scene.enterClothingStore();
          scene.setClothingState(
            statsRef.current.ownedAccessories || [],
            statsRef.current.equippedAccessory
          );
          setViewMode("clothing");
        },
        t("The Doggy Boutique! Tap a hat on a dog-head mannequin to buy or wear it. 👗")
      );
    };
    scene.onClothingStoreExited = () => {
      setViewMode("city");
      showToast(t("Back out on Boutique Row! 🛍️"));
    };
    scene.onClothingItemClicked = (id) => handleClothingItem(id);
    scene.onToolStoreClicked = () => {
      playCartoonTransition(
        t("Stepping into the Tool Store... 🪓"),
        () => {
          scene.enterToolStore();
          setViewMode("toolshop");
        },
        t("The Tool Store! Tap the axe on the wall to buy it. 🪓")
      );
    };
    scene.onToolStoreExited = () => {
      setViewMode("city");
      showToast(t("Back out on Boutique Row! 🛠️"));
    };
    scene.onAxeClicked = () => setShowToolShop(true);
    // ---- The new city "Shop": playground gear displayed in 3D ----
    scene.onPlaygroundShopClicked = () => {
      playCartoonTransition(
        t("Stepping into the Shop... 🛝"),
        () => {
          scene.enterPlaygroundShop();
          setViewMode("playgroundshop");
        },
        t("The Shop! Tap the 3D swing or slide to buy it. 🛝")
      );
    };
    scene.onPlaygroundShopExited = () => {
      setViewMode("city");
      showToast(t("Back on the street! 🛝"));
    };
    scene.onPlaygroundItemClicked = (id) => {
      setPlaygroundShopItem(id);
      setShowPlaygroundShop(true);
    };
    scene.onChopLog = () => handleChopLog();
    scene.onPresentOpened = (index) => handlePresentOpened(index);
    // ---- Lumberjack Axe: fell park trees for coins + XP ----
    scene.onTreeClickedNoAxe = () => {
      showToast(t("🪓 That tree needs the Lumberjack Axe! Buy it in the city Tool Store."));
    };
    scene.onTreeChopped = () => {
      stampInteraction();
      sound.playRewardFanfare();
      confetti({ particleCount: 25, spread: 45, origin: { y: 0.7 } });
      setStats((prev) => {
        const nextXp = prev.xp + 20;
        return {
          ...prev,
          coins: prev.coins + 12,
          xp: nextXp,
          level: levelFromXp(nextXp),
          happiness: Math.min(100, prev.happiness + 4),
        };
      });
      showToast(t("🪓 TIMBER! +12 coins, +20 XP — the tree will grow back soon!"));
    };

    // ---- Birthday party mode: striped cone hats, balloons & the group scream ----
    scene.setBirthdayMode(partyActiveRef.current);
    scene.onPartyScream = () => {
      confetti({ particleCount: 150, spread: 100, origin: { y: 0.55 } });
      confetti({ particleCount: 60, spread: 80, origin: { y: 0.4 }, angle: 120 });
      showToast(t("🎉 Every dog in the park howls: HAPPY BIRTHDAY! 🎂"));
    };

    // ---- The bedroom ARCADE MACHINE: zoom in & teleport to the Galaxy Arcade ----
    scene.onArcadeClicked = handleOpenArcade;

    // ---- Arcade machines: zoom into the screen, then the game covers the whole screen ----
    scene.onArcadeGameSelected = handleArcadeGameSelected;

    // ---- HOME portal: back to the bedroom (or the park) ----
    scene.onArcadeExitClicked = handleArcadeExit;

    // ---- Seasonal holiday Easter eggs ----
    scene.setHoliday(holiday);
    // ---- New Year countdown week: the sky is locked to night ----
    if (isNewYearCountdownActive()) {
      scene.setTimeOfDay("night");
      sound.setNightMode(true);
    }
    scene.setCampfireHeat(campfireHeat(getCampfireState()));
    scene.setChristmasTorches(getChristmasTableState().litCount);
    scene.onChristmasTorchClicked = handleChristmasTorch;
    scene.onCampfireClicked = () => {
      sound.playButtonTap();
      setShowCampfireStatus(true);
    };
    // City billboard (Empire State screen): step INSIDE the live Happy TV
    // studio — two host dogs broadcast the update show. The paper still
    // lives in Happy's mouth (tap him) and behind the show's news button.
    scene.onNewsScreenClicked = () => {
      sound.playButtonTap();
      stampInteraction();
      setShowTVStudio(true);
    };
    // Happy carries the morning newspaper in his mouth until you tap him:
    // tapping opens the paper AND takes it out of his mouth for good. A read
    // issue never comes back — even across reloads.
    scene.dog.setNewspaper(!statsRef.current.newspaperCollected);
    scene.onDogClicked = () => {
      const hadPaper = !statsRef.current.newspaperCollected;
      if (hadPaper) {
        setStats((prev) => ({ ...prev, newspaperCollected: true }));
        scene.dog.setNewspaper(false);
        showToast(t("📰 Happy News is ready to read!"));
        sound.playRewardFanfare();
      }
      stampInteraction();
      setShowNews(true);
    };
    // Tap the Christmas tree to open the Advent calendar.
    scene.onChristmasTreeClicked = () => {
      sound.playButtonTap();
      stampInteraction();
      setShowAdvent(true);
    };
    // Tap the custom City Hall flag: Happy asks what to do next.
    scene.onTownHallFlagClicked = () => {
      sound.playButtonTap();
      scene.askAtFlag(`Woof, ${statsRef.current.name}! What do you want to do today?`);
      setShowFlagQuestion(true);
    };
    scene.dog.setHolidayHat(holiday === "christmas" ? "santa" : "none");
    if (holiday !== "none") {
      showToast(t(holidayBlurb(holiday)));
    }

    scene.onEditChanged = (selectedId) => {
      setSelectedEditId(selectedId);
      saveLayout();
    };

    // (Axe / tree-chopping gameplay was removed — park trees are now pure
    // scenery and can never be interacted with, in any world.)
    scene.onCookBeaconClicked = () => {
      setShowCookingModal(false);
      setShowReadyModal(true);
      showToast(t("The red pot is steaming! Opening your soup... 🍲"));
      setBeaconClickTick((t) => t + 1);
    };

    scene.onPotClicked = () => {
      setShowCookingModal(true);
      showToast(t("The pot is bubbling! Cook something tasty for {v1}! 🍳", { v1: stats.name }));
    };

    scene.onHouseExited = () => {
      setViewMode("park");
      showToast(t("Back out in the park sunshine!"));
    };

    scene.onBedClicked = () => {
      if (!isSleepingRef.current) {
        // Upstairs is his own room: the blanket opens the cozy scene first.
        handleOpenCozyRoom();
      }
    };

    scene.onToyClicked = () => {
      showToast(t("*{v1} squeaks and chews the toy happily!*", { v1: stats.name }));
      setStats((prev) => ({
        ...prev,
        happiness: Math.min(100, prev.happiness + 8),
      }));
    };

    // ---- Overworld tabletop table -> Tabletop Games menu ----
    scene.onTableClicked = () => {
      sound.playButtonTap();
      setShowTabletopMenu(true);
    };

    // ---- Bedroom closet -> fly into the blue dress-up room ----
    scene.onClosetClicked = () => {
      sound.playButtonTap();
      scene.enterWardrobeView(() => setShowWardrobe(true));
    };
    // ---- New Year week: hallway Happy Fone -> call friends / photos / journal ----
    scene.onNewYearPhoneClicked = () => {
      sound.playButtonTap();
      setShowPhone(true);
    };

    return () => {
      scene.destroy();
      parkSceneRef.current = null;
    };
  }, []);
  // New Year week first load: Happy asks whether to invite friends over.
  useEffect(() => {
    if (!isNewYearCountdownActive()) return;
    if (!loadNyState().promptShown) {
      markNyPromptShown();
      setShowNyInvite(true);
    }
  }, []);

  // HUD phone button: Happy pulls out his fone and watches the screen while
  // the UI docks on the right edge — the camera slides him to the left so you
  // see Happy with his phone AND the phone itself at the same time.
  const handleOpenPhoneFromHud = () => {
    sound.playButtonTap();
    stampInteraction();
    const scene = parkSceneRef.current;
    scene?.dog.setPhoneMode(true);
    if (scene) scene.phoneAside = true;
    setPhoneFromHud(true);
    setShowPhone(true);
  };
  const handleClosePhone = () => {
    const scene = parkSceneRef.current;
    scene?.dog.setPhoneMode(false);
    if (scene) scene.phoneAside = false;
    setPhoneFromHud(false);
    setShowPhone(false);
  };

  // ---- Called-friend arrival: chat ends → iris shrinks to black → the
  // friend is put in the park behind the curtain → iris opens on the meeting.
  const [iris, setIris] = useState<null | "shrink" | "open">(null);
  // The visitor's line (bottom bubble) + the finale credits reel.
  const [friendChat, setFriendChat] = useState<FriendChat | null>(null);
  const [finaleCredits, setFinaleCredits] = useState<boolean>(false);
  const [finaleCinematic, setFinaleCinematic] = useState<boolean>(false);
  const pendingFriendsRef = useRef<NyFriend[]>([]);

  // ---- New Year party: session-only guests + the 10→0 countdown ----
  // Friends live ONLY in this session: close or reload the tab and they are
  // gone (the phone shows them idle again). Once guests are in the park,
  // the party counts in — a big bottom bubble ticks 10, 9, 8… while the
  // friends stroll, and at zero the fireworks finale takes the sky. Calling
  // another friend restarts the count so everyone gets arrival time.
  const [sessionInvited, setSessionInvited] = useState<string[]>([]);
  const [partyCountdown, setPartyCountdown] = useState<number | null>(null);
  const partyDelayRef = useRef<number | null>(null);
  const partyTickRef = useRef<number | null>(null);
  const partyZeroRef = useRef<number | null>(null);
  const partyCountdownRef = useRef<number | null>(null);
  const midnightCountdownFiredRef = useRef(false);

  const clearPartyTimers = () => {
    if (partyDelayRef.current !== null) window.clearTimeout(partyDelayRef.current);
    if (partyTickRef.current !== null) window.clearInterval(partyTickRef.current);
    if (partyZeroRef.current !== null) window.clearTimeout(partyZeroRef.current);
    partyDelayRef.current = null;
    partyTickRef.current = null;
    partyZeroRef.current = null;
  };

  const schedulePartyCountdown = () => {
    clearPartyTimers();
    setPartyCountdown(null);
    // Never count in over a show that is already rolling.
    if (parkSceneRef.current?.isFinaleRunning()) return;
    // Give the newest visitor a few seconds to greet Happy face-to-face,
    // then count the party in from ten.
    partyDelayRef.current = window.setTimeout(() => {
      partyDelayRef.current = null;
      if (parkSceneRef.current?.isFinaleRunning()) return;
      setPartyCountdown(10);
      let left = 10;
      partyTickRef.current = window.setInterval(() => {
        left -= 1;
        setPartyCountdown(left);
        if (left <= 0) {
          if (partyTickRef.current !== null) window.clearInterval(partyTickRef.current);
          partyTickRef.current = null;
          // Zero: a beat of "NOW!", then the fireworks own the sky. The
          // scene itself refuses the finale if the park emptied out.
          partyZeroRef.current = window.setTimeout(() => {
            partyZeroRef.current = null;
            setPartyCountdown(null);
            parkSceneRef.current?.startPartyFinale();
          }, 900);
        }
      }, 1000);
    }, 6000);
  };

  const startPartyCountdownNow = () => {
    clearPartyTimers();
    if (parkSceneRef.current?.isFinaleRunning()) return;
    setPartyCountdown(10);
    let left = 10;
    partyTickRef.current = window.setInterval(() => {
      left -= 1;
      setPartyCountdown(left);
      if (left <= 0) {
        if (partyTickRef.current !== null) window.clearInterval(partyTickRef.current);
        partyTickRef.current = null;
        partyZeroRef.current = window.setTimeout(() => {
          partyZeroRef.current = null;
          setPartyCountdown(null);
          parkSceneRef.current?.startPartyFinale(true);
        }, 900);
      }
    }, 1000);
  };

  const handleMidnightCountdown = () => {
    if (midnightCountdownFiredRef.current) return;
    if (parkSceneRef.current?.isFinaleRunning()) return;
    if (partyCountdownRef.current !== null) return;
    midnightCountdownFiredRef.current = true;
    startPartyCountdownNow();
  };

  useEffect(() => clearPartyTimers, []);
  useEffect(() => { partyCountdownRef.current = partyCountdown; }, [partyCountdown]);

  const handleFriendCalled = (friend: NyFriend) => {
    setSessionInvited((prev) => (prev.includes(friend.id) ? prev : [...prev, friend.id]));
    pendingFriendsRef.current.push(friend);
    // Start the iris wipe only when nothing is already in progress; otherwise
    // the friend waits in the queue and is summoned once the current wipe
    // finishes, so several friends can be called in a row.
    setIris((prev) => (prev === null ? "shrink" : prev));
  };

  const handleIrisShrunk = () => {
    const friend = pendingFriendsRef.current.shift();
    if (friend) {
      parkSceneRef.current?.summonFriend(friend, stats.name);
    }
    // Keep the phone open while more friends are still being called, so their
    // in-flight calls are not cancelled by unmounting the modal.
    if (pendingFriendsRef.current.length === 0) {
      handleClosePhone();
    }
    if (pendingFriendsRef.current.length > 0) {
      setIris("shrink");
    } else {
      setIris("open");
    }
  };
  const handleIrisOpened = () => {
    if (pendingFriendsRef.current.length > 0) {
      setIris("shrink");
    } else {
      setIris(null);
    }
  };


  // Sync Breed & Collar color changes to 3D scene
  useEffect(() => {
    if (parkSceneRef.current) {
      parkSceneRef.current.dog.setBreed(stats.breed);
      parkSceneRef.current.dog.setCollarColor(stats.collarColor);
    }
  }, [stats.breed, stats.collarColor]);

  // Multiplayer group size → convoy of friend cars parked by Happy's car.
  useEffect(() => {
    parkSceneRef.current?.setConvoySize(mpGroupSize);
  }, [mpGroupSize, started]);

  // Bought playground gear (swing / slide) → show/hide its "buy at the Shop"
  // ghost pad and restore anything already placed in the park.
  useEffect(() => {
    parkSceneRef.current?.setOwnedPlayground(stats.ownedPlayground || []);
  }, [stats.ownedPlayground, started]);

  // While the tabletop MENU or the wardrobe overlay is on top, gate the 3D
  // scene's click handler so taps never leak into the world. During an active
  // in-world board game the gate stays OPEN (the scene handles board taps).
  useEffect(() => {
    const blocked =
      showTabletopMenu || showWardrobe || airportAdventure !== null || showAirportConfirm || showTVStudio;
    if (parkSceneRef.current) parkSceneRef.current.inputEnabled = !blocked;
    return () => {
      if (parkSceneRef.current) parkSceneRef.current.inputEnabled = true;
    };
  }, [showTabletopMenu, showWardrobe, airportAdventure, showAirportConfirm, showTVStudio]);

  /**
   * Halloween Easter egg: on Halloween the Witch Hat is granted + equipped
   * automatically, and saved to the wardrobe (ownedAccessories) so it can be
   * changed into later. Granted once per year so it never clobbers a choice
   * the player already made.
   */
  useEffect(() => {
    if (holiday !== "halloween") return;
    const year = new Date().getFullYear();
    const flag = `doghouse_witchhat_${year}`;
    try {
      if (localStorage.getItem(flag)) return;
      localStorage.setItem(flag, "1");
    } catch {
      // ignore
    }
    setStats((prev) => {
      const owned = prev.ownedAccessories || [];
      if (owned.includes("witchhat")) return prev;
      return { ...prev, ownedAccessories: [...owned, "witchhat"], equippedAccessory: "witchhat" };
    });
    parkSceneRef.current?.dog.setAccessory("witchhat");
    showToast(t("🎃 Happy Halloween! Happy is wearing a Witch Hat — saved to your Wardrobe!"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [holiday]);

  const anyModalOpen =
    showTreatsTray ||
    showChatModal ||
    showMiniGameSelector ||
    activeMiniGame !== "none" ||
    showCustomizer ||
    showSkillTree ||
    showSettingsModal ||
    showShopModal ||
    showToolShop ||
    showPlaygroundShop ||
    showCookingModal ||
    showReadyModal ||
    showAlbum ||
    showPhone ||
    showNyInvite ||
    showHappyCollection ||
    showTrainingModal ||
    showBreedJournal ||
    showScoreboard ||
    showBoneRushStore ||
    !!activeSecretCode ||
    !!reviewPhoto ||
    showHealthPanel ||
    cozyOpen ||
    isSleeping ||
    showTabletopMenu ||
    !!tabletopGame ||
    showWardrobe ||
    showBirthdaySalon ||
    showTutorial ||
    showSatNav ||
    showAirportConfirm ||
    showRacingTickets ||
    airportAdventure !== null ||
    showMultiplayerMenu ||
    showCafeMenu ||
    showNoticeBoard ||
    showDailyMissions ||
    !!cafeService ||
    !!halloweenCut ||
    halloweenUnpack ||
    showDungeons ||
    showAdvent ||
    showNews ||
    showTVStudio ||
    showFlagQuestion ||
    showCampfireStatus;

  // The title screen covers the whole app until the player hits Start.
  const menuVisible = !started;

  // Cooking countdown: tick from 2:00, then the park house glows red + pot
  useEffect(() => {
    if (!activeCookJob) {
      setCookMsLeft(0);
      try {
        localStorage.removeItem("doghouse_cookjob_v1");
      } catch {
        // ignore
      }
      return;
    }
    try {
      localStorage.setItem("doghouse_cookjob_v1", JSON.stringify(activeCookJob));
    } catch {
      // ignore
    }
    const tick = () => {
      const left = activeCookJob.endsAt - Date.now();
      setCookMsLeft(left);
      if (left <= 0) {
        setReadyMeal(activeCookJob);
        setActiveCookJob(null);
        setShowReadyModal(true);
        setShowCookingModal(false);
        sound.playRewardFanfare();
        confetti({ particleCount: 90, spread: 80, origin: { y: 0.6 } });
        showToast(t("🍲 {v1} is ready! Look for the RED pot over the house! 🏠🔴", { v1: activeCookJob.recipeName }));
      }
    };
    tick();
    const id = window.setInterval(tick, 500);
    return () => window.clearInterval(id);
  }, [activeCookJob]);

  // Weather: push the condition into the 3D scene + rain audio
  useEffect(() => {
    parkSceneRef.current?.setWeather(weather);
    sound.setRainWanted(weather === "rainy");
    try {
      localStorage.setItem(WEATHER_STORAGE_KEY, JSON.stringify(weatherState));
    } catch {
      // ignore
    }
  }, [weather, weatherState]);

  // Weather: automatically roll to a new condition every few hours
  useEffect(() => {
    const id = window.setInterval(() => {
      setWeatherState((prev) => {
        if (Date.now() < prev.next) return prev;
        return { w: pickNewWeather(prev.w), next: Date.now() + WEATHER_ROTATE_MS };
      });
    }, 30000);
    return () => window.clearInterval(id);
  }, []);

  // Announce every weather change (auto rotations + manual cycles)
  const firstWeatherRender = useRef(true);
  useEffect(() => {
    if (firstWeatherRender.current) {
      firstWeatherRender.current = false;
      return;
    }
    showToast(t("🌤️ The weather changed! {v1}", { v1: t(weatherBlurb(weather)) }));
    sound.playRewardFanfare();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [weather]);

  // Manually cycle the weather from the HUD button (restarts the timer)
  const handleCycleWeather = () => {
    sound.playButtonTap();
    setWeatherState((prev) => {
      const idx = WEATHER_ORDER.indexOf(prev.w);
      return {
        w: WEATHER_ORDER[(idx + 1) % WEATHER_ORDER.length],
        next: Date.now() + WEATHER_ROTATE_MS,
      };
    });
  };

  // Show / hide the red cooking-ready beacon above the park dog house
  useEffect(() => {
    parkSceneRef.current?.setCookBeaconVisible(!!readyMeal);
    try {
      if (readyMeal) localStorage.setItem("doghouse_readymeal_v1", JSON.stringify(readyMeal));
      else localStorage.removeItem("doghouse_readymeal_v1");
    } catch {
      // ignore
    }
  }, [readyMeal, viewMode, beaconClickTick]);

  // Edit-mode keyboard controls:
  // arrows move the object on the ground, Shift+arrows turn it:
  // Shift+Up/Down spins on the Y (up) axis, Shift+Left/Right tilt X / Z.
  // (On touch: drag moves, double-tap spins, two-finger tap tilts,
  // pinch lifts/lowers, long-press nudges up — plus the on-screen pad.)
  useEffect(() => {
    if (!editMode) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const scene = parkSceneRef.current;
      if (!scene || anyModalOpen) return;
      const step = 0.25;
      const turn = 15;
      switch (e.key) {
        case "ArrowUp":
          e.preventDefault();
          if (e.shiftKey) scene.rotateSelected("y", turn);
          else scene.moveSelected(0, -step);
          break;
        case "ArrowDown":
          e.preventDefault();
          if (e.shiftKey) scene.rotateSelected("y", -turn);
          else scene.moveSelected(0, step);
          break;
        case "ArrowLeft":
          e.preventDefault();
          if (e.shiftKey) scene.rotateSelected("x", turn);
          else scene.moveSelected(-step, 0);
          break;
        case "ArrowRight":
          e.preventDefault();
          if (e.shiftKey) scene.rotateSelected("z", turn);
          else scene.moveSelected(step, 0);
          break;
        case "Escape":
          handleToggleEditMode();
          break;
        default:
          break;
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  // Handle Action Trigger on 3D Dog
  const handleTriggerAction = (action: DogAction) => {
    if (!parkSceneRef.current) return;

    if (action === "fetch") {
      handlePlayFetch();
      return;
    }

    let duration = 0;
    let energyChange = 0;
    let happinessChange = 0;
    let xpGain = 0;

    switch (action) {
      case "sit":
        duration = 5.0;
        energyChange = -2;
        happinessChange = 5;
        showToast(t("*{v1} sits down politely with ears perked*", { v1: stats.name }));
        break;
      case "stay":
        duration = 4.5;
        energyChange = -2;
        happinessChange = 6;
        showToast(t("*{v1} freezes like a furry statue — not even the tail moves!* 🗿", { v1: stats.name }));
        break;
      case "bark":
        duration = 1.2;
        energyChange = -3;
        happinessChange = 5;
        sound.playBark("high");
        break;
      case "roll":
        duration = 3.5;
        energyChange = -6;
        happinessChange = 12;
        showToast(t("*{v1} rolls onto their back for belly rubs!* 🐾", { v1: stats.name }));
        break;
      case "spin":
        duration = 2.8;
        energyChange = -5;
        happinessChange = 10;
        showToast(t("*{v1} spins like a whirlwind chasing their tail!* 💫", { v1: stats.name }));
        break;
      case "handshake":
        duration = 3.5;
        energyChange = -3;
        happinessChange = 8;
        showToast(t("*{v1} offers a polite front paw for a handshake!* 🤝", { v1: stats.name }));
        break;
      case "dance":
        duration = 4.5;
        energyChange = -8;
        happinessChange = 16;
        xpGain = 15;
        sound.playWhistle();
        showToast(t("*{v1} stands on hind legs and tap-dances!* 🕺 (+16 Joy)", { v1: stats.name }));
        break;
      case "backflip":
        duration = 2.5;
        energyChange = -12;
        happinessChange = 22;
        xpGain = 25;
        sound.playRewardFanfare();
        confetti({ particleCount: 60, spread: 70, origin: { y: 0.6 } });
        showToast(t("*{v1} does a stunning 360-degree aerial backflip!* 🤸 (+22 Joy, +25 XP)", { v1: stats.name }));
        break;
      case "cuddle":
        duration = 5.5;
        energyChange = 0;
        happinessChange = 25; // Massive temporary mood boost requested!
        showToast(t("*Cozy snuggle with {v1}!* 🧸 (+25 Joy Mood Boost!)", { v1: stats.name }));
        sound.playSoftWoof();
        break;
      case "zoomies":
        duration = 4.2;
        energyChange = -10;
        happinessChange = 18;
        xpGain = 10;
        showToast(t("*{v1} explodes into chaotic park zoomies!* ⚡", { v1: stats.name }));
        break;
      case "howl":
        duration = 4.0;
        energyChange = -4;
        happinessChange = 14;
        sound.playBark("low");
        showToast(t("*{v1} lifts their snout and howls a soulful awoo!* 🎶", { v1: stats.name }));
        break;
      case "rest":
        duration = 8.0;
        // Deep Zen Rest perk boosts recovery
        energyChange = hasSkill("deep_zen_nap") ? 40 : 25;
        happinessChange = 6;
        showToast(t("*{v1} takes a peaceful nap in the grass* 💤 (+{v2}% Energy)", { v1: stats.name, v2: energyChange }));
        break;
      case "wave":
        duration = 3.2;
        energyChange = -3;
        happinessChange = 9;
        sound.playSoftWoof();
        showToast(t("*{v1} waves a front paw hello!* 👋", { v1: stats.name }));
        break;
      case "beg":
        duration = 3.4;
        energyChange = -4;
        happinessChange = 11;
        xpGain = 5;
        sound.playSqueak();
        showToast(t("*{v1} sits up and begs with big hopeful eyes* 🥺", { v1: stats.name }));
        break;
      case "playdead":
        duration = 3.8;
        energyChange = -7;
        happinessChange = 15;
        xpGain = 8;
        sound.playBark("low");
        showToast(t("*{v1} flops over and plays dead — then winks!* 💀", { v1: stats.name }));
        break;
      case "yawn":
        duration = 2.4;
        energyChange = 2;
        happinessChange = 4;
        sound.playSoftWoof();
        showToast(t("*{v1} stretches and lets out a giant yawn* 😴", { v1: stats.name }));
        break;
      default:
        duration = 2.0;
    }

    // Weather effects on effort:
    // rain = lethargic (all effort costs more), sun = outdoor play costs less
    if (energyChange < 0) {
      if (weather === "rainy") {
        energyChange = Math.round(energyChange * 1.5);
      } else if (
        weather === "sunny" &&
        (action === "zoomies" || action === "spin" || action === "dance" || action === "backflip")
      ) {
        energyChange = Math.ceil(energyChange * 0.5);
      }
    }
    if (weather === "snowy") {
      happinessChange = Math.round(happinessChange * 1.25);
    }

    if (energyChange < 0 && stats.energy < Math.abs(energyChange)) {
      showToast(t("{v1} is too tired right now! Feed a treat or let them rest.", { v1: stats.name }));
      sound.playBark("low");
      return;
    }

    parkSceneRef.current.dog.setAction(action, duration);
    setCurrentAction(action);
    stampInteraction();

    setStats((prev) => ({
      ...prev,
      energy: Math.min(100, Math.max(0, prev.energy + energyChange)),
      happiness: Math.min(100, prev.happiness + happinessChange),
      xp: prev.xp + xpGain,
    }));

    if (duration > 0) {
      setTimeout(() => {
        setCurrentAction("idle");
        // The trick just finished — the fire stokes and the camera peeks at it.
        notifyCampfireActivity();
      }, duration * 1000);
    }
  };

  // 1. BUTTON: Pet Dog Action
  const handlePetClick = () => {
    if (!parkSceneRef.current) return;
    parkSceneRef.current.triggerPetAffection();

    logDayEvent("pets", "Got pets & cuddles");
    // Pure Heart perk gives double Joy!
    const joyBoost = hasSkill("pure_heart") ? 16 : 8;
    sound.playSoftWoof();
    stampInteraction();
    showToast(t("*Scritches behind {v1}'s ears!* ❤️ (+{v2} Joy)", { v1: stats.name, v2: joyBoost }));

    setStats((prev) => ({
      ...prev,
      happiness: Math.min(100, prev.happiness + joyBoost),
      xp: prev.xp + 5,
    }));
    notifyCampfireActivity();
  };

  // 2. BUTTON: Play Fetch Action
  const handlePlayFetch = () => {
    if (!parkSceneRef.current) return;

    if (stats.energy < 8) {
      showToast(t("{v1} is too tired to fetch! Feed a treat to restore energy.", { v1: stats.name }));
      sound.playBark("low");
      return;
    }

    sound.playWhistle();
    stampInteraction();
    parkSceneRef.current.throwBall(9.0, (Math.random() - 0.5) * 0.8);
    setCurrentAction("fetch");
    showToast(t("Threw the ball! Run, {v1}, run! 🎾", { v1: stats.name }));
  };

  // 3. BUTTON: Feed Action
  const handleFeedAction = () => {
    // If treats in inventory, do quick feed of a biscuit or open pantry
    const hasBiscuit = (stats.treatsInventory["biscuit"] || 0) > 0;
    if (hasBiscuit) {
      handleFeedTreat({
        id: "biscuit",
        name: "Crunchy Biscuit",
        icon: "🦴",
        energyBoost: 20,
        happinessBoost: 10,
        hungerReduction: 8,
        cost: 10,
        description: "Classic golden biscuit",
      });
    } else {
      setShowTreatsTray(true);
    }
  };

  // Feed treat handler
  const handleFeedTreat = (treat: TreatItem) => {
    if (!parkSceneRef.current) return;
    const count = stats.treatsInventory[treat.id] || 0;
    if (count <= 0) {
      setShowTreatsTray(true);
      return;
    }

    // Trigger 3D feed animation
    parkSceneRef.current.feedTreat();
    stampInteraction();
    sound.playCrunch();
    logDayEvent("feeds", `Ate a ${treat.name}`);
    confetti({ particleCount: 35, spread: 50, origin: { y: 0.7 } });

    // Iron Stomach passive gives +25% extra energy boost
    const energyMultiplier = hasSkill("iron_stomach") ? 1.25 : 1.0;
    const finalEnergy = Math.round(treat.energyBoost * energyMultiplier);

    showToast(t("Fed {v1}! Energy +{v2}%, Hunger -{v3}%", { v1: t(treat.name), v2: finalEnergy, v3: treat.hungerReduction }));

    setStats((prev) => {
      const nextCount = (prev.treatsInventory[treat.id] || 1) - 1;
      const nextInventory = { ...prev.treatsInventory, [treat.id]: nextCount };
      const nextEnergy = Math.min(100, prev.energy + finalEnergy);
      const nextHappiness = Math.min(100, prev.happiness + treat.happinessBoost);
      const nextHunger = Math.max(0, prev.hunger - treat.hungerReduction);

      return {
        ...prev,
        treatsInventory: nextInventory,
        energy: nextEnergy,
        happiness: nextHappiness,
        hunger: nextHunger,
        xp: prev.xp + 15,
        lastFed: Date.now(),
      };
    });
    notifyCampfireActivity();
  };

  // Café order: tea / coffee (25c, −25 hunger) or cake (50c, fills the bowl)
  // Order at the café → play the 3D dog-service cutscene, then serve the order.
  const handleCafeOrder = (item: CafeItemDef) => {
    if (stats.coins < item.price) {
      showToast(t("Not enough coins for {v1} — need {v2} 🪙", { v1: t(item.name), v2: item.price }));
      return;
    }
    // Pick a table number (Happy is seated at table 8).
    const table = 8;
    setShowCafeMenu(false);
    setCafeService({ item, table });
  };

  /** Applies a café order once the dog-service cutscene has played out. */
  const serveCafeOrder = (item: CafeItemDef) => {
    setCafeService(null);
    setStats((prev) => {
      const nextXp = prev.xp + 10;
      return {
        ...prev,
        coins: Math.max(0, prev.coins - item.price),
        hunger: Math.max(0, prev.hunger - item.hunger),
        energy: Math.min(100, prev.energy + 5),
        happiness: Math.min(100, prev.happiness + 3),
        xp: nextXp,
        level: levelFromXp(nextXp),
        lastFed: Date.now(),
      };
    });
    stampInteraction();
    sound.playCrunch();
    confetti({ particleCount: 30, spread: 50, origin: { y: 0.75 } });
    showToast(t("{v1} {v2} served! −{v3}% hunger, −{v4} coins", { v1: item.emoji, v2: t(item.name), v3: item.hunger, v4: item.price }));
  };

  // ---- Halloween: finish a door cutscene (hand over candy) ----
  const finishTrickOrTreat = (houseName: string, houseIndex: number) => {
    setHalloweenCut(null);
    const candy = AVAILABLE_TREATS[Math.floor(Math.random() * AVAILABLE_TREATS.length)];
    stampInteraction();
    sound.playRewardFanfare();
    confetti({ particleCount: 55, spread: 70, origin: { y: 0.65 } });
    setStats((prev) => {
      const nextXp = prev.xp + 15;
      const inv = { ...prev.treatsInventory };
      inv[candy.id] = (inv[candy.id] || 0) + 1;
      const bucket = { ...(prev.halloweenCandy || {}) };
      bucket[candy.id] = (bucket[candy.id] || 0) + 1;
      const houses = new Set(prev.trickOrTreatedHouses || []);
      houses.add(houseIndex);
      return {
        ...prev,
        treatsInventory: inv,
        halloweenCandy: bucket,
        trickOrTreatedHouses: [...houses],
        halloweenUnpacked: false,
        coins: prev.coins + 10,
        xp: nextXp,
        level: levelFromXp(nextXp),
        happiness: Math.min(100, prev.happiness + 5),
      };
    });
    showToast(t("🎃 Trick or treat at {v1}! +1 {v2}, +10 coins, +15 XP", { v1: t(houseName), v2: t(candy.name) }));
    // Once every house is done, Happy asks to unpack in the kitchen.
    const scene = parkSceneRef.current;
    if (scene && scene.getTrickOrTreatedCount() >= scene.getBoutiqueHouseCount()) {
      scene.storeDogSay(t("That's every house! Let's go to the kitchen to unpack our stuff! 🎃"));
      showToast(t('🎃 Every house visited! Happy says: "Let\'s go to the kitchen to unpack our stuff!"'));
    }
  };

  // ---- Halloween: finish the kitchen unpack (store the candy in the pantry) ----
  const finishHalloweenUnpack = () => {
    setHalloweenUnpack(false);
    setStats((prev) => {
      const candy = prev.halloweenCandy || {};
      const inv = { ...prev.treatsInventory };
      Object.entries(candy).forEach(([id, n]) => {
        inv[id] = (inv[id] || 0) + n;
      });
      return {
        ...prev,
        treatsInventory: inv,
        halloweenCandy: {},
        halloweenUnpacked: true,
        happiness: Math.min(100, prev.happiness + 10),
      };
    });
    showToast(t("🍬 Candy unpacked and stored in the pantry! Happy had a great Halloween."));
  };

  const halloweenCandyLines: CandyLine[] = Object.entries(stats.halloweenCandy || {}).map(
    ([id, count]) => {
      const t = AVAILABLE_TREATS.find((x) => x.id === id);
      return { id, icon: t?.icon ?? "🍬", name: t?.name ?? id, count: count as number };
    }
  );

  // Claim a completed Daily Mission → particle confetti burst + reward + toast.
  // Triggered from the notice board's missions panel.
  const handleClaimMission = (mission: MissionDef, reward: { coins: number; xp: number }) => {
    sound.playRewardFanfare();
    // Confetti particle animation: a central pop plus two side cannons.
    confetti({ particleCount: 90, spread: 78, startVelocity: 48, origin: { y: 0.6 } });
    confetti({ particleCount: 45, spread: 100, angle: 60, origin: { x: 0, y: 0.7 } });
    confetti({ particleCount: 45, spread: 100, angle: 120, origin: { x: 1, y: 0.7 } });
    setStats((prev) => {
      const nextXp = prev.xp + reward.xp;
      return {
        ...prev,
        coins: prev.coins + reward.coins,
        xp: nextXp,
        level: levelFromXp(nextXp),
      };
    });
    showToast(t("📋 Mission complete: {v1}! +{v2} coins, +{v3} XP", { v1: t(mission.title), v2: reward.coins, v3: reward.xp }));
  };

  // 4. BUTTON: Train Action — opens the trick training modal
  const handleTrainAction = () => {
    stampInteraction();
    sound.playWhistle();
    showToast(t("Training time with {v1}! Pick a trick below. 🎓", { v1: stats.name }));
    setShowTrainingModal(true);
  };

  // One trick training session: success roll -> proficiency gain + 3D demo
  const handleTrainTrick = (trickId: TrickId): TrainResult | null => {
    const trick = TRAINABLE_TRICKS.find((tr) => tr.id === trickId);
    if (!trick || !parkSceneRef.current) return null;
    if (stats.energy < trick.energyCost) return null;

    const prevProficiency = Math.round(stats.trickProgress[trickId] || 0);
    const chance = trainSuccessChance({
      proficiency: prevProficiency,
      energy: stats.energy,
      happiness: stats.happiness,
    });
    const success = Math.random() < chance;
    const gain = trainGain(success, stats.energy);
    const nextProficiency = Math.min(100, prevProficiency + gain);
    const leveledUp = trickTierFor(nextProficiency) !== trickTierFor(prevProficiency);

    // Demo the trick in 3D (fetch throws a real ball in the park!)
    if (trick.id === "fetch") {
      handlePlayFetch();
    } else {
      parkSceneRef.current.dog.setAction(trick.action, 3.0);
      setCurrentAction(trick.action);
      setTimeout(() => setCurrentAction("idle"), 3200);
    }
    if (success) {
      sound.playRewardFanfare();
      confetti({ particleCount: 40, spread: 55, origin: { y: 0.7 } });
    } else {
      sound.playSoftWoof();
    }

    stampInteraction();
    logDayEvent("trainingSessions", `Tricked ${trick.name}`);
    setStats((prev) => ({
      ...prev,
      energy: Math.max(0, prev.energy - trick.energyCost),
      happiness: Math.min(100, prev.happiness + (success ? 8 : 2)),
      xp: prev.xp + (success ? trick.xpReward : 2),
      trickProgress: { ...(prev.trickProgress || {}), [trickId]: nextProficiency },
    }));
    notifyCampfireActivity();

    return { trickId, success, gain, proficiency: nextProficiency, leveledUp };
  };

  // Unlock Skill in Skill Tree
  const handleUnlockSkill = (skill: SkillNode) => {
    if (stats.coins < skill.cost) {
      showToast(t("Not enough coins! Win mini-games to earn rewards."));
      return;
    }

    setStats((prev) => {
      const nextCoins = prev.coins - skill.cost;
      const nextSkills = [...(prev.unlockedSkills || []), skill.id];
      const nextXp = prev.xp + 30;
      const nextLevel = levelFromXp(nextXp);

      return {
        ...prev,
        coins: nextCoins,
        unlockedSkills: nextSkills,
        xp: nextXp,
        level: nextLevel,
        happiness: Math.min(100, prev.happiness + 20),
      };
    });

    showToast(t("🎉 Unlocked {v1}! {v2}", { v1: t(skill.name), v2: skill.benefit }));

    // If it unlocks an action trick, demo it immediately!
    if (skill.actionUnlocked) {
      setTimeout(() => {
        handleTriggerAction(skill.actionUnlocked!);
      }, 500);
    }
  };

  // Buy treat with coins
  const handleBuyTreat = (treat: TreatItem) => {
    if (stats.coins < treat.cost) {
      showToast(t("Not enough coins! Play mini-games to earn more."));
      return;
    }

    sound.playWhistle();
    showToast(t("Purchased 1x {v1}!", { v1: t(treat.name) }));

    setStats((prev) => ({
      ...prev,
      coins: prev.coins - treat.cost,
      treatsInventory: {
        ...prev.treatsInventory,
        [treat.id]: (prev.treatsInventory[treat.id] || 0) + 1,
      },
    }));
  };

  // Time of Day toggle
  const handleToggleTimeOfDay = () => {
    if (isNewYearCountdownActive()) {
      showToast(t("It's New Year week — the sky stays night until the party is over! 🌙"));
      return;
    }
    const nextTime: TimeOfDay =
      timeOfDay === "day" ? "sunset" : timeOfDay === "sunset" ? "night" : "day";
    setTimeOfDay(nextTime);
    sound.setNightMode(nextTime === "night");
    if (parkSceneRef.current) {
      parkSceneRef.current.setTimeOfDay(nextTime);
    }
  };

  // Sound toggle
  const handleToggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    sound.setEnabled(next);
    if (next) {
      sound.startAmbient();
    } else {
      sound.stopAmbient();
    }
  };

  // Camera mode toggle
  const handleToggleCamera = () => {
    const next = !followCamera;
    setFollowCamera(next);
    if (parkSceneRef.current) {
      parkSceneRef.current.followDog = next;
    }
  };

  // Keep the 3D party mode (striped hats, balloons, screams) in sync
  useEffect(() => {
    parkSceneRef.current?.setBirthdayMode(partyActive);
  }, [partyActive]);

  // ---- Birthday Cake Salon handlers ----
  const handleSaveBirthday = (b: BirthdayDate) => {
    saveBirthday(b);
    setBirthday(b);
    const today = isBirthdayToday(b);
    setPartyActive(today);
    setPartyPreview(false);
    setShowBirthdaySalon(false);
    parkSceneRef.current?.storeDogSay(
      today
        ? t("WOOF!! That's TODAY! 🎉 The party starts right now — drive to the city park!")
        : t("Saved! 🎂 See you on {v1}! I'll bake the giant cake!", { v1: formatBirthday(b) })
    );
    showToast(
      today
        ? t("🎉 It's Happy's birthday TODAY! The party is on!")
        : t("🎂 Birthday saved: {v1} (no year needed!)", { v1: formatBirthday(b) })
    );
  };

  const handlePreviewBirthdayParty = () => {
    setPartyActive(true);
    setPartyPreview(!isBirthdayToday(birthday));
    setShowBirthdaySalon(false);
    parkSceneRef.current?.storeDogSay(t("Woof! Party mode ON! 🎉 Wanna see it? Drive to the city park!"));
    confetti({ particleCount: 80, spread: 80, origin: { y: 0.5 } });
    showToast(t("🎉 Birthday party preview! Happy got his special cone hat! 🎂"));
  };

  const handleEndBirthdayPreview = () => {
    setPartyActive(false);
    setPartyPreview(false);
    parkSceneRef.current?.storeDogSay(t("Woof! Party's packed away… for now. See you on the big day!"));
    showToast(t("🎂 Party preview ended."));
  };

  // ---- Car sat-nav: pick the stop, then hit the road ----
  const handleSatNavPick = (dest: CarDestination) => {
    // The airport always asks for a green Yes / green No confirmation first.
    if (dest === "airport") {
      sound.playButtonTap();
      setShowAirportConfirm(true);
      return;
    }
    setShowSatNav(false);
    const label =
      dest === "home"
        ? t("Heading home! 🏡🚗")
        : dest === "cakestore"
        ? t("Off to the Cake Store! 🎂🚗")
        : t("Off to the Supermarket! 🛒🚗");
    playCartoonTransition(label, () => {
      parkSceneRef.current?.startCarRideWithDestination(dest);
    });
  };

  const handleSatNavCancel = () => {
    setShowSatNav(false);
    parkSceneRef.current?.cancelCarSatNav();
    showToast(t("🚗 Maybe later! Tap the car again when you're ready to drive."));
  };

  // Airport confirmation: green Yes drives there, green No stays put.
  const handleAirportConfirmYes = () => {
    setShowAirportConfirm(false);
    setShowSatNav(false);
    playCartoonTransition(t("Off to the Airport! ✈️🚗"), () => {
      parkSceneRef.current?.startCarRideWithDestination("airport");
    });
  };
  const handleAirportConfirmNo = () => {
    setShowAirportConfirm(false);
    setShowSatNav(false);
    parkSceneRef.current?.cancelCarSatNav();
    showToast(t("🚗 No problem — you stay right here!"));
  };

  // Buy a 300-coin island ticket at the Racing Cars shop.
  const handleBuyRacingTicket = () => {
    if (stats.coins < TICKET_PRICE) {
      showToast(t("🪙 You need {v1} more coins!", { v1: TICKET_PRICE - stats.coins }));
      return;
    }
    setStats((prev) => ({
      ...prev,
      coins: prev.coins - TICKET_PRICE,
      racingTickets: (prev.racingTickets || 0) + 1,
    }));
    sound.playRewardFanfare();
    showToast(t("🎟️ Racing Car Island ticket bought! Give it to the attendant dog at the airport."));
    setShowRacingTickets(false);
    setAchTick((t) => t + 1);
  };

  // The attendant dog takes one ticket when Happy chooses to race.
  const handleUseRacingTicket = () => {
    setStats((prev) => ({ ...prev, racingTickets: Math.max(0, (prev.racingTickets || 0) - 1) }));
  };

  // Rewards from a race on Racing Car Island (same payout as the arcade race).
  const handleIslandRaceComplete = (score: number, coinsEarned: number) => {
    const finalCoins = Math.round(coinsEarned * (hasSkill("treasure_hunter") ? 1.5 : 1.0));
    stampInteraction();
    logDayEvent("miniGames", `Racing Car Island: ${score} pts`);
    if (score >= 150) {
      bumpLifetime("wins", 1);
      logDayEvent("wins", "Won a race on Racing Car Island!");
    }
    bumpLifetime("coinsEarned", finalCoins);
    setStats((prev) => ({
      ...prev,
      coins: prev.coins + finalCoins,
      xp: prev.xp + score,
      happiness: Math.min(100, prev.happiness + 12),
    }));
    setAchTick((t) => t + 1);
    showToast(t("🏎️ Race done! +{v1} Coins, +{v2} XP", { v1: finalCoins, v2: score }));
  };

  // Toggle View Mode: Between Park, House, City and the Galaxy Arcade
  const handleToggleViewMode = () => {
    if (!parkSceneRef.current) return;
    if (viewMode === "cakestore") {
      // Step back out of the Cake Store (fires onCakeStoreExited → city)
      playCartoonTransition(t("Leaving the Cake Store... 🎂"), () => {
        parkSceneRef.current!.exitCakeStore();
      });
      return;
    }
    if (viewMode === "musicschool") {
      playCartoonTransition(t("Leaving the Music School... 🎵"), () => {
        parkSceneRef.current!.exitMusicSchool();
      });
      return;
    }
    if (viewMode === "townhall") {
      playCartoonTransition(t("Leaving the Town Hall... 🏛️"), () => {
        parkSceneRef.current!.exitTownHall();
      });
      return;
    }
    if (viewMode === "library") {
      playCartoonTransition(t("Leaving the Library... 📚"), () => {
        parkSceneRef.current!.exitLibrary();
      });
      return;
    }
    if (viewMode === "clothing") {
      playCartoonTransition(t("Leaving the Boutique... 👗"), () => {
        parkSceneRef.current!.exitClothingStore();
      });
      return;
    }
    if (viewMode === "toolshop") {
      playCartoonTransition(t("Leaving the Tool Store... 🪓"), () => {
        parkSceneRef.current!.exitToolStore();
      });
      return;
    }
    if (viewMode === "playgroundshop") {
      playCartoonTransition(t("Leaving the Shop... 🛝"), () => {
        parkSceneRef.current!.exitPlaygroundShop();
      });
      return;
    }
    if (viewMode === "cafe") {
      playCartoonTransition(t("Leaving Happy Café... ☕"), () => {
        parkSceneRef.current!.exitCafe();
      });
      return;
    }
    if (viewMode === "arcade") {
      playCartoonTransition(
        t("Leaving the Galaxy Arcade... 🐾"),
        () => {
          parkSceneRef.current!.exitArcadeWorld();
          if (parkSceneRef.current!.viewMode === "house") {
            setViewMode("house");
            setHouseRoom("upstairs");
          } else {
            setViewMode("park");
          }
        },
        t("Back in the real world! 🐾")
      );
      return;
    }
    if (viewMode === "city") {
      // Quick trip home from the city (full cinematic is via the car)
      playCartoonTransition(t("Heading home... 🚗"), () => {
        parkSceneRef.current!.exitCityInstant();
      }, t("Back at the park! 🌳"));
      setViewMode("park");
      return;
    }
    if (viewMode === "park") {
      parkSceneRef.current.enterHouse();
      setHouseRoom("living");
    } else {
      parkSceneRef.current.exitToPark();
    }
  };

  // Switch between house rooms (living <-> hallway <-> kitchen, upstairs via stairs)
  const handleSwitchRoom = (room: HouseRoom) => {
    if (!parkSceneRef.current) return;
    if (viewMode !== "house") {
      parkSceneRef.current.enterHouse();
      setViewMode("house");
    }
    if (room === "kitchen") {
      parkSceneRef.current.enterKitchen();
    } else if (room === "hallway") {
      parkSceneRef.current.enterHallway();
    } else if (room === "upstairs") {
      parkSceneRef.current.enterUpstairs();
    } else if (room === "bathroom") {
      parkSceneRef.current.enterBathroom();
    } else {
      parkSceneRef.current.enterLivingRoom();
    }
    setHouseRoom(room);
  };

  // Edit mode: rearrange ANYTHING outside + inside (only dog house + pot stay put)
  const handleToggleEditMode = () => {
    const scene = parkSceneRef.current;
    if (!scene) return;
    const next = !editMode;
    if (!next) saveLayout();
    scene.setEditMode(next);
    setEditMode(next);
    setSelectedEditId(null);
    showToast(
      next
        ? viewMode === "house"
          ? t("Edit mode: tap anything to move it! (Dog house + pot stay put) 🛋️")
          : t("Edit mode: tap the notice board, game table, trees & bowls — or take gear out of the toy box! 🌲")
        : t("Furniture saved! ✨")
    );
  };

  const handleEditMove = (dx: number, dz: number) => {
    parkSceneRef.current?.moveSelected(dx, dz);
  };

  const handleEditMoveY = (dy: number) => {
    parkSceneRef.current?.moveSelectedVertical(dy);
  };

  const handleEditRotate = (axis: "x" | "y" | "z") => {
    parkSceneRef.current?.rotateSelected(axis, 15);
  };

  // Edit-mode toy box: take a bought playground item out and drop it in.
  const handleSpawnPlaygroundItem = (id: PlaygroundItemId) => {
    const scene = parkSceneRef.current;
    if (!scene) return;
    if (!(stats.ownedPlayground || []).includes(id)) {
      showToast(t("🛝 Buy it in the city Shop first — across the street!"));
      return;
    }
    const wasPlaced = scene.isPlaygroundItemPlaced(id);
    if (scene.spawnPlaygroundItem(id)) {
      const item = getPlaygroundItem(id);
      showToast(
        wasPlaced
          ? t("{v1} selected — use the arrows to move it!", { v1: `${item?.icon ?? "🛝"} ${t(item?.name ?? id)}` })
          : t("{v1} out of the box — use the arrows to place it!", { v1: `${item?.icon ?? "🛝"} ${t(item?.name ?? id)}` })
      );
      saveLayout();
    }
  };

  // Buy a swing / slide at the city Shop counter.
  const handleBuyPlaygroundItem = (id: PlaygroundItemId) => {
    const item = getPlaygroundItem(id);
    if (!item) return;
    if ((stats.ownedPlayground || []).includes(id)) return;
    if (stats.coins < item.price) {
      showToast(t("Not enough coins for the {v1} ({v2}c).", { v1: t(item.name), v2: item.price }));
      return;
    }
    setStats((prev) => ({
      ...prev,
      coins: prev.coins - item.price,
      ownedPlayground: [...(prev.ownedPlayground || []).filter((x) => x !== id), id],
    }));
    parkSceneRef.current?.setOwnedPlayground([
      ...(stats.ownedPlayground || []).filter((x) => x !== id),
      id,
    ]);
    confetti({ particleCount: 70, spread: 70, origin: { y: 0.45 } });
    showToast(t("✅ Bought the {v1} {v2}! Open edit mode to place it in the playground.", { v1: item.icon, v2: t(item.name) }));
  };

  // Cooking: buy any ingredient (basics, forest finds, seasonings) with coins
  const handleBuyIngredient = (ingredientId: string) => {
    const ing = ALL_INGREDIENTS.find((i) => i.id === ingredientId);
    if (!ing) return;
    if (stats.coins < ing.cost) {
      showToast(t("Not enough coins! Play mini-games to earn more."));
      return;
    }
    sound.playWhistle();
    setStats((prev) => ({
      ...prev,
      coins: prev.coins - ing.cost,
      ingredientsInventory: {
        ...(prev.ingredientsInventory || {}),
        [ingredientId]: ((prev.ingredientsInventory || {})[ingredientId] || 0) + 1,
      },
    }));
    showToast(t("Bought 1x {v1} {v2}!", { v1: ing.icon, v2: t(ing.name) }));
  };

  // Cooking: drop ingredients in the pot -> 2:00 countdown -> red house beacon -> serve
  const handleCookRecipe = (recipe: Recipe) => {
    if (activeCookJob) {
      showToast(t("The pot is already bubbling! Wait for the countdown to finish. ⏳"));
      return;
    }
    if (readyMeal) {
      showToast(t("A soup is already ready! Serve it first! 🍲"));
      return;
    }
    const inv = stats.ingredientsInventory || {};
    const missing = recipe.ingredients.filter((id) => (inv[id] || 0) <= 0);
    if (missing.length > 0) {
      showToast(t("Missing ingredients for that recipe!"));
      return;
    }
    // Deduct ingredients now, meal lands when the countdown ends
    setStats((prev) => {
      const nextInv = { ...(prev.ingredientsInventory || {}) };
      recipe.ingredients.forEach((id) => {
        nextInv[id] = Math.max(0, (nextInv[id] || 1) - 1);
      });
      return { ...prev, ingredientsInventory: nextInv };
    });
    stampInteraction();
    sound.playCrunch();
    const now = Date.now();
    setActiveCookJob({
      recipeId: recipe.id,
      recipeName: recipe.name,
      recipeIcon: recipe.icon,
      ingredients: [...recipe.ingredients],
      energyBoost: recipe.energyBoost,
      happinessBoost: recipe.happinessBoost,
      hungerReduction: recipe.hungerReduction,
      xp: recipe.xp,
      description: recipe.description,
      startedAt: now,
      endsAt: now + COOK_TIME_SECONDS * 1000,
    });
    showToast(
      t("{v1} {v2} is bubbling! Ready in 2:00 — go play outside and watch the house! 🏠", { v1: recipe.icon, v2: t(recipe.name) })
    );
  };

  // Serve the finished soup (from the red-beacon reveal modal)
  const handleServeReadyMeal = () => {
    const meal = readyMeal;
    if (!meal) return;
    if (parkSceneRef.current) {
      parkSceneRef.current.feedTreat();
    }
    stampInteraction();
    sound.playRewardFanfare();
    confetti({ particleCount: 70, spread: 75, origin: { y: 0.65 } });
    setStats((prev) => {
      const nextXp = prev.xp + meal.xp;
      const newLevel = levelFromXp(nextXp);
      if (newLevel > prev.level) {
        showToast(t("🌟 Level Up! {v1} is now Level {v2}!", { v1: prev.name, v2: newLevel }));
      }
      return {
        ...prev,
        energy: Math.min(100, prev.energy + meal.energyBoost),
        happiness: Math.min(100, prev.happiness + meal.happinessBoost),
        hunger: Math.max(0, prev.hunger - meal.hungerReduction),
        xp: nextXp,
        level: newLevel,
        coins: prev.coins + 5,
        lastFed: Date.now(),
      };
    });
    showToast(
      t("{v1} Served {v2}! {v3} munches happily! (+{v4}% Energy, +{v5} XP)", {
        v1: meal.recipeIcon,
        v2: t(meal.recipeName),
        v3: stats.name,
        v4: meal.energyBoost,
        v5: meal.xp,
      })
    );
    setReadyMeal(null);
    setShowReadyModal(false);
    parkSceneRef.current?.setCookBeaconVisible(false);
  };

  // (The lumberjack axe shop handler was removed together with the
  // tree-chopping gameplay — park trees are pure scenery now.)

  // Memory Album: snapshot the 3D scene at any time, straight into the gallery
  const handleTakeSnapshot = async () => {
    const scene = parkSceneRef.current;
    if (!scene) {
      showToast(t("The camera isn't ready yet — try again in a second! 📷"));
      return;
    }
    const raw = scene.captureSnapshot();
    if (!raw) {
      showToast(t("Snapshot failed — try again! 📷"));
      return;
    }
    sound.playCameraShutter();
    const small = await downscaleSnapshot(raw, SNAP_MAX_DIM);
    const meta = getEmotionMeta(emotion);
    const photo: MemoryPhoto = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      dataUrl: small,
      timestamp: Date.now(),
      dogName: stats.name,
      level: stats.level,
      emotionLabel: meta.label,
      favorite: false,
    };
    logDayEvent("photosTaken", "Snapped a Memory Album photo");
    setPhotos((prev) => {
      const next = [photo, ...prev];
      // Album cap: drop the oldest non-favorite first
      while (next.length > MAX_ALBUM_PHOTOS) {
        const idx = next.map((p) => !p.favorite).lastIndexOf(true);
        next.splice(idx >= 0 ? idx : next.length - 1, 1);
      }
      return next;
    });
    stampInteraction();
    confetti({ particleCount: 30, spread: 50, origin: { y: 0.7 } });
    showToast(t("📸 Saved to Memory Album! ({v1}/{v2})", { v1: photos.length + 1, v2: MAX_ALBUM_PHOTOS }));
  };

  const handleToggleFavoritePhoto = (id: string) => {
    sound.playButtonTap();
    setPhotos((prev) => prev.map((p) => (p.id === id ? { ...p, favorite: !p.favorite } : p)));
  };

  const handleDeletePhoto = (id: string) => {
    sound.playButtonTap();
    setPhotos((prev) => prev.filter((p) => p.id !== id));
    showToast(t("Photo deleted from the album. 🗑️"));
  };

  // Toggle Ceiling Lamp inside House
  const handleToggleLamp = () => {
    if (parkSceneRef.current) {
      parkSceneRef.current.toggleCeilingLamp();
    }
  };

  // Sleeping Routine: Dog curls up on bed, screen fades into night with "Good Night", then morning with full energy!
  const handleTriggerSleep = () => {
    if (isSleepingRef.current) return;
    setIsSleeping(true);
    isSleepingRef.current = true;

    if (parkSceneRef.current) {
      parkSceneRef.current.goToBed();
    }
  };

  const handleWakeUp = () => {
    setIsSleeping(false);
    isSleepingRef.current = false;
    // New Year week: night never lifts, not even at wake-up.
    if (!isNewYearCountdownActive()) {
      setTimeOfDay("day");
      sound.setNightMode(false);
    }
    if (parkSceneRef.current) {
      if (!isNewYearCountdownActive()) {
        parkSceneRef.current.setTimeOfDay("day");
      }
      parkSceneRef.current.wakeUp();
    }

    setStats((prev) => ({
      ...prev,
      energy: 100,
      happiness: Math.min(100, prev.happiness + 20),
      coins: prev.coins + 25, // Daily wake-up bonus
    }));

    logDayEvent("sleeps", "Slept soundly and woke up fresh");
    showToast(t("☀️ Good Morning! {v1} woke up on a fresh day with 100% full energy! (+25 Coins)", { v1: stats.name }));
  };

  // Shop Handlers
  const handleUpdateBedColors = (colors: BedColors) => {
    setStats((prev) => ({
      ...prev,
      bedColors: colors,
    }));
    if (parkSceneRef.current) {
      parkSceneRef.current.updateBedColors(colors);
    }
  };

  const handleBuyAccessory = (accessoryId: string, cost: number) => {
    if (stats.coins < cost) {
      showToast(t("Not enough coins to buy this accessory!"));
      return;
    }

    setStats((prev) => ({
      ...prev,
      coins: prev.coins - cost,
      ownedAccessories: [...(prev.ownedAccessories || []), accessoryId],
      equippedAccessory: accessoryId,
    }));

    if (parkSceneRef.current) {
      parkSceneRef.current.dog.setAccessory(accessoryId);
    }
    showToast(t("Purchased and wearing accessory!", {  }));
  };

  const handleEquipAccessory = (accessoryId: string | undefined) => {
    setStats((prev) => ({
      ...prev,
      equippedAccessory: accessoryId,
    }));
    if (parkSceneRef.current) {
      parkSceneRef.current.dog.setAccessory(accessoryId || null);
    }
  };

  // Equip a hat from inside the bedroom closet wardrobe (with preview).
  const handleWardrobeEquip = (accessoryId: string | undefined) => {
    setStats((prev) => ({
      ...prev,
      equippedAccessory: accessoryId,
    }));
    parkSceneRef.current?.dog.setAccessory(accessoryId || null);
    parkSceneRef.current?.exitWardrobeView();
    setShowWardrobe(false);
    showToast(
      accessoryId
        ? t("👜 {v1} is now wearing that from the closet!", { v1: stats.name })
        : t("👜 Took the hat off — simple and stylish.")
    );
  };

  // Live 3D preview while browsing the closet wardrobe (no commit).
  const handleWardrobePreview = (accessoryId: string | undefined) => {
    parkSceneRef.current?.dog.setAccessory(accessoryId || null);
  };

  // Step out of the closet without committing — revert to the saved hat.
  const handleWardrobeClose = () => {
    parkSceneRef.current?.dog.setAccessory(stats.equippedAccessory || null);
    parkSceneRef.current?.dog.setOutfit(stats.equippedOutfit);
    parkSceneRef.current?.exitWardrobeView();
    setShowWardrobe(false);
  };

  // ---- Boutique Row: buy / wear clothing from the 3D mannequins ----
  const handleClothingItem = (id: string) => {
    const item = getClothingItem(id);
    if (!item) return;
    const current = statsRef.current;
    // Outfits live in two lists: the boutique writes ownedAccessories, Advent
    // door rewards write ownedOutfits. Count both (plus what he wears now).
    const ownedAll = Array.from(
      new Set([...(current.ownedAccessories || []), ...(current.ownedOutfits || [])])
    );
    const owned =
      ownedAll.includes(id) ||
      current.equippedOutfit === id ||
      current.equippedAccessory === id;

    // Body outfits are their own layer, so a hat can stay on at the same time.
    if (item.category === "body") {
      const isEquipped = current.equippedOutfit === id;
      if (!owned) {
        if (current.coins < item.price) {
          showToast(t("Not enough coins — the {v1} costs {v2}.", { v1: t(item.name), v2: item.price }));
          return;
        }
        setStats((prev) => ({
          ...prev,
          coins: prev.coins - item.price,
          ownedAccessories: [...(prev.ownedAccessories || []), id],
          equippedOutfit: id,
        }));
        confetti({ particleCount: 70, spread: 70, origin: { y: 0.6 } });
        showToast(t("👕 Bought & wearing the {v1}! (-{v2} coins)", { v1: t(item.name), v2: item.price }));
      } else {
        setStats((prev) => ({ ...prev, equippedOutfit: isEquipped ? undefined : id }));
        showToast(isEquipped ? t("Took off the {v1}.", { v1: t(item.name) }) : t("👕 Wearing the {v1}!", { v1: t(item.name) }));
      }
      parkSceneRef.current?.dog.setOutfit(isEquipped ? undefined : id);
      parkSceneRef.current?.setClothingState(ownedAll.includes(id) ? ownedAll : [...ownedAll, id], current.equippedAccessory);
      return;
    }

    if (owned) {
      const isEquipped = current.equippedAccessory === id;
      const next = isEquipped ? undefined : id;
      const nextOwned = current.ownedAccessories || [];
      setStats((prev) => ({ ...prev, equippedAccessory: next }));
      parkSceneRef.current?.dog.setAccessory(next || null);
      parkSceneRef.current?.setClothingState(nextOwned, next);
      showToast(isEquipped ? t("Took off the {v1}.", { v1: t(item.name) }) : t("👗 Wearing the {v1}!", { v1: t(item.name) }));
      return;
    }

    if (current.coins < item.price) {
      showToast(t("Not enough coins — the {v1} costs {v2}.", { v1: t(item.name), v2: item.price }));
      return;
    }

    const nextOwned = [...(current.ownedAccessories || []), id];
    setStats((prev) => ({
      ...prev,
      coins: prev.coins - item.price,
      ownedAccessories: [...(prev.ownedAccessories || []), id],
      equippedAccessory: id,
    }));
    parkSceneRef.current?.dog.setAccessory(id);
    parkSceneRef.current?.setClothingState(nextOwned, id);
    confetti({ particleCount: 70, spread: 70, origin: { y: 0.6 } });
    showToast(t("👗 Bought & wearing the {v1}! (-{v2} coins)", { v1: t(item.name), v2: item.price }));
  };

  // ---- Tool Store: buy the axe, then chop the woodpile ----
  const handleBuyAxe = (cost: number) => {
    const current = statsRef.current;
    if ((current.ownedTools || []).includes("axe")) return;
    if (current.coins < cost) {
      showToast(t("Not enough coins for the axe."));
      return;
    }
    setStats((prev) => ({
      ...prev,
      coins: prev.coins - cost,
      ownedTools: [...(prev.ownedTools || []).filter((t) => t !== "axe"), "axe"],
    }));
    parkSceneRef.current?.setHasAxe(true);
    setShowToolShop(false);
    showToast(t("🪓 Bought the Lumberjack Axe! Chop the woodpile for coins."));
  };

  const handleChopLog = () => {
    setStats((prev) => ({
      ...prev,
      coins: prev.coins + 12,
      happiness: Math.min(100, prev.happiness + 2),
    }));
    confetti({ particleCount: 18, spread: 40, origin: { y: 0.6 } });
    showToast(t("🪓 Chop! +12 coins · +2 Joy"));
  };

  // ---- The 4 NPC birthday presents on the Cake Store table ----
  const PRESENT_REWARDS: { label: string; treat?: string; qty?: number; coins?: number }[] = [
    { label: "2× Crunchy Golden Bones", treat: "biscuit", qty: 2 },
    { label: "a Golden Honey Jar", treat: "honeyjar", qty: 1 },
    { label: "80 shiny coins", coins: 80 },
    { label: "a Roast Chicken Feast", treat: "chicken_drum", qty: 1 },
  ];

  const handlePresentOpened = (index: number) => {
    const reward = PRESENT_REWARDS[index];
    if (!reward) return;
    if ((statsRef.current.openedPresents || []).includes(index)) return;
    setStats((prev) => {
      if ((prev.openedPresents || []).includes(index)) return prev;
      const treats = { ...(prev.treatsInventory || {}) };
      if (reward.treat) {
        treats[reward.treat] = (treats[reward.treat] || 0) + (reward.qty || 1);
      }
      return {
        ...prev,
        treatsInventory: treats,
        coins: prev.coins + (reward.coins || 0),
        openedPresents: [...(prev.openedPresents || []), index],
        happiness: Math.min(100, prev.happiness + 8),
      };
    });
    confetti({ particleCount: 90, spread: 80, origin: { y: 0.55 } });
    showToast(t("🎁 You opened a present: {v1}!", { v1: t(reward.label) }));
  };

  // Leave the tabletop table entirely (close the menu AND any open game).
  const handleLeaveTabletop = () => {
    setShowTabletopMenu(false);
    setTabletopGame(null);
  };

  const handleBuyToy = (toy: "bone" | "duck" | "bear" | "ball", cost: number) => {
    if (cost > 0 && stats.coins < cost) {
      showToast(t("Not enough coins!"));
      return;
    }
    setStats((prev) => ({
      ...prev,
      coins: cost > 0 ? prev.coins - cost : prev.coins,
      houseToy: toy,
    }));
    if (parkSceneRef.current) {
      parkSceneRef.current.updateHouseToy(toy);
    }
    showToast(t("Placed {v1} on the house rug!", { v1: t(toy) }));
  };

  // ===== Photo Mode: bake the filter + commemorative stamp into the shot =====
  const handlePhotoCapture = async (filterCss: string, withStamp: boolean): Promise<string | null> => {
    const scene = parkSceneRef.current;
    if (!scene) return null;
    const raw = scene.captureSnapshot();
    if (!raw) return null;

    return new Promise<string | null>((resolve) => {
      const img = new Image();
      img.onload = () => {
        try {
          const canvas = document.createElement("canvas");
          canvas.width = img.width;
          canvas.height = img.height;
          const ctx = canvas.getContext("2d")!;
          // Aesthetic photo filters (Natural / Golden Hour / Vibrant / Vintage / Noir)
          if (filterCss) {
            try { ctx.filter = filterCss; } catch { /* unsupported filter — skip */ }
          }
          ctx.drawImage(img, 0, 0);
          ctx.filter = "none";
          // Commemorative stamp: pup name, level, breed & date
          if (withStamp) {
            const breedNames: Record<DogBreed, string> = {
              golden: "Golden Retriever", chocolate: "Chocolate Lab", husky: "Siberian Husky",
              dalmatian: "Dalmatian", corgi: "Pembroke Corgi",
            };
            const stampText = `🐾 ${stats.name} • Lv ${stats.level} • ${t(breedNames[stats.breed])} • ${new Date().toLocaleDateString()}`;
            const pad = Math.round(canvas.width * 0.025);
            const fontSize = Math.max(14, Math.round(canvas.width * 0.022));
            ctx.font = `900 ${fontSize}px sans-serif`;
            const textW = ctx.measureText(stampText).width;
            ctx.fillStyle = "rgba(56, 102, 65, 0.82)";
            ctx.beginPath();
            ctx.roundRect(pad, canvas.height - pad - fontSize * 1.9, textW + fontSize * 1.2, fontSize * 1.6, fontSize * 0.5);
            ctx.fill();
            ctx.fillStyle = "#F2E8CF";
            ctx.textBaseline = "middle";
            ctx.fillText(stampText, pad + fontSize * 0.6, canvas.height - pad - fontSize * 1.1);
          }
          resolve(canvas.toDataURL("image/png"));
        } catch {
          resolve(raw);
        }
      };
      img.onerror = () => resolve(raw);
      img.src = raw;
    });
  };

  const handlePhotoCaptured = (dataUrl: string) => {
    bumpLifetime("photoCaptures", 1);
    logDayEvent("photosTaken", "Captured a Photo Mode shot");
    setAchTick((t) => t + 1);
    setReviewPhoto(dataUrl);
  };

  // Save a Photo Mode shot into the Memory Album
  const handleSavePhotoToAlbum = async (dataUrl: string) => {
    const small = await downscaleSnapshot(dataUrl, SNAP_MAX_DIM);
    const meta = getEmotionMeta(emotion);
    const photo: MemoryPhoto = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      dataUrl: small,
      timestamp: Date.now(),
      dogName: stats.name,
      level: stats.level,
      emotionLabel: meta.label,
      favorite: false,
    };
    setPhotos((prev) => {
      const next = [photo, ...prev];
      while (next.length > MAX_ALBUM_PHOTOS) {
        const idx = next.map((p) => !p.favorite).lastIndexOf(true);
        next.splice(idx >= 0 ? idx : next.length - 1, 1);
      }
      return next;
    });
    showToast(t("📸 Added to the Memory Album! ({v1}/{v2})", { v1: photos.length + 1, v2: MAX_ALBUM_PHOTOS }));
  };

  // ===== Secret codes: found from chat — reward coins + collect the badge =====
  const handleSecretCodeFound = (codeId: string) => {
    const def = SECRET_CODES.find((c) => c.id === codeId);
    if (!def) return;
    setStats((prev) => ({
      ...prev,
      foundSecretCodes: [...new Set([...(prev.foundSecretCodes || []), codeId])],
      coins: prev.coins + def.rewardCoins,
      happiness: Math.min(100, prev.happiness + 10),
    }));
    bumpLifetime("coinsEarned", def.rewardCoins);
    setActiveSecretCode(def);
    setAchTick((t) => t + 1);
  };

  // ===== Google Account Linking: popup flow, +100 XP & +50 Coins on first link =====
  const handleLinkAccount = async () => {
    const acc = await linkAccount();
    if (!acc) {
      showToast(t("Account linking cancelled."));
      return;
    }
    const alreadyLinked = !!stats.linkedAccount;
    setAccount(acc);
    if (!alreadyLinked) {
      setStats((prev) => {
        const nextXp = prev.xp + 100;
        const newLevel = levelFromXp(nextXp);
        return {
          ...prev,
          linkedAccount: acc,
          xp: nextXp,
          level: newLevel,
          coins: prev.coins + 50,
        };
      });
      bumpLifetime("coinsEarned", 50);
      confetti({ particleCount: 90, spread: 80, origin: { y: 0.4 } });
      sound.playRewardFanfare();
      showToast(t("✅ Google account linked! +100 XP, +50 Coins — verified shield earned!", {  }));
      setAchTick((t) => t + 1);
    } else {
      setStats((prev) => ({ ...prev, linkedAccount: acc }));
      showToast(t("✅ Synced with {v1}!", { v1: acc.name }));
    }
  };

  const handleUnlinkAccount = () => {
    saveAccount(null);
    setAccount(null);
    setStats((prev) => ({ ...prev, linkedAccount: undefined }));
    showToast(t("Account unlinked."));
  };

  // ===== Bone Rush store refresh helper =====
  const refreshBoneRush = () => setBoneRushTick((t) => t + 1);

  // ===== Health system =====

  const currentIllness = getIllness(stats.illness);
  const health = stats.health ?? 100;

  const handleUseMedicine = (medicine: MedicineDef) => {
    const owned = stats.medicines?.[medicine.id] || 0;
    if (owned <= 0) {
      showToast(t("No {v1} in the cabinet — buy one first. 💊", { v1: t(medicine.name) }));
      return;
    }
    const illness = getIllness(stats.illness);
    const cures = illness ? medicine.cures.includes(illness.id) : false;
    setStats((prev) => ({
      ...prev,
      medicines: { ...(prev.medicines || {}), [medicine.id]: owned - 1 },
      health: clampHealth((prev.health ?? 100) + medicine.healthRestore),
      energy: Math.min(100, prev.energy + medicine.energyRestore),
      illness: cures ? null : prev.illness,
      lastInteractionAt: Date.now(),
    }));
    sound.playCrunch();
    stampInteraction();
    showToast(
      cures
        ? t("{v1} {v2}! {v3} is feeling better.", { v1: medicine.emoji, v2: t(medicine.name), v3: stats.name })
        : t("{v1} {v2} — health topped up.", { v1: medicine.emoji, v2: t(medicine.name) })
    );
  };

  const handleBuyMedicine = (medicine: MedicineDef) => {
    if (stats.coins < medicine.cost) {
      showToast(t("Not enough coins for {v1} ({v2}c).", { v1: t(medicine.name), v2: medicine.cost }));
      return;
    }
    setStats((prev) => ({
      ...prev,
      coins: prev.coins - medicine.cost,
      medicines: { ...(prev.medicines || {}), [medicine.id]: (prev.medicines?.[medicine.id] || 0) + 1 },
    }));
    sound.playButtonTap();
    showToast(t("Bought {v1} {v2} for {v3}c.", { v1: medicine.emoji, v2: t(medicine.name), v3: medicine.cost }));
  };

  /**
   * The blanket in his own room: fade the world to black and settle him under
   * the covers with a bowl of chocolate milk.
   */
  const handleOpenCozyRoom = () => {
    setCozyOpen(true);
    setStory(null);
  };

  const handleLeaveCozyRoom = () => {
    setCozyOpen(false);
    setShowStoryBook(false);
    setStats((prev) => ({ ...prev, happiness: Math.min(100, prev.happiness + 6) }));
  };

  /**
   * Pause: close every overlay, drop out of photo/edit mode and lift the
   * title screen back over the still-running park.
   */
  const handlePauseToTitle = () => {
    sound.playButtonTap();
    setPhotoMode(false);
    setEditMode(false);
    setShowDungeons(false);
    setShowMultiplayerMenu(false);
    setShowSettingsModal(false);
    setShowMiniGameSelector(false);
    setShowChatModal(false);
    setShowAlbum(false);
    setShowShopModal(false);
    setShowSkillTree(false);
    setShowTreatsTray(false);
    setShowHealthPanel(false);
    setStarted(false);
    showToast(t("Paused — back to the title screen. 🐾"));
  };

  const handleOpenDungeonsFromGame = () => {
    stampInteraction();
    sound.playButtonTap();
    setShowDungeons(true);
  };

  return (
    <I18nProvider language={language}>
    <div className="relative w-screen h-screen overflow-hidden bg-[#2d4734] font-sans">
      {/* 3D WebGL Canvas Mount Container */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Anime iris transition for stair travel */}
      <IrisTransition phase={irisPhase} />

      {/* Cartoon black-screen chunk loader (stairs, car rides to the City) */}
      <CartoonTransition phase={cartoonPhase} label={t(cartoonLabel)} />


      {/* Edit-mode touch controls (mobile friendly, no keyboard needed) */}
      {editMode && !anyModalOpen && !menuVisible && (
        <EditModeBar
          selectedName={selectedEditId}
          onMove={handleEditMove}
          onMoveY={handleEditMoveY}
          onRotate={handleEditRotate}
          onDone={handleToggleEditMode}
          inventory={viewMode === "park" ? [
            {
              id: "swing",
              name: "Swing",
              icon: "🪑",
              owned: (stats.ownedPlayground || []).includes("swing"),
              placed: !!parkSceneRef.current?.isPlaygroundItemPlaced("swing"),
            },
            {
              id: "slide",
              name: "Slide",
              icon: "🛝",
              owned: (stats.ownedPlayground || []).includes("slide"),
              placed: !!parkSceneRef.current?.isPlaygroundItemPlaced("slide"),
            },
          ] : []}
          onSpawn={(id) => handleSpawnPlaygroundItem(id as PlaygroundItemId)}
        />
      )}

      {/* Cooking countdown chip (visible while the pot bubbles, opens the pot) */}
      {activeCookJob && !showCookingModal && !showReadyModal && (
        <button
          onClick={() => setShowCookingModal(true)}
          className="absolute top-20 sm:top-24 left-1/2 -translate-x-1/2 z-40 flex items-center gap-2 px-4 py-2 rounded-full bg-[#F50A26] hover:bg-[#C2081F] text-white text-xs sm:text-sm font-black shadow-2xl border-2 border-white/40 transition-all active:scale-95 cursor-pointer animate-pulse"
          title={t("Soup is cooking — tap to open the pot")}
        >
          <span className="text-base">🍲</span>
          <span>{t(activeCookJob.recipeName)} — {formatCookCountdown(cookMsLeft)}</span>
        </button>
      )}

      {/* Ready-meal beacon chip (outside the house, tap to reveal) */}
      {readyMeal && !showReadyModal && (
        <button
          onClick={() => setShowReadyModal(true)}
          className="absolute top-20 sm:top-24 left-1/2 -translate-x-1/2 z-40 flex items-center gap-2 px-4 py-2 rounded-full bg-[#F50A26] hover:bg-[#C2081F] text-white text-xs sm:text-sm font-black shadow-2xl border-2 border-yellow-300 transition-all active:scale-95 cursor-pointer animate-bounce"
          title={t("Soup is ready — tap to reveal!")}
        >
          <span className="text-base">🍲</span>
          <span>{t("{v1} is ready! Tap me!", { v1: t(readyMeal.recipeName) })}</span>
        </button>
      )}

      {/* Floating Toast Notification */}
      {toastMessage && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 z-40 bg-[#386641] border border-[#A7C957]/40 text-[#F2E8CF] font-bold text-xs sm:text-sm px-4 py-2 rounded-full shadow-2xl backdrop-blur-md animate-in fade-in slide-in-from-top-4 duration-200 flex items-center gap-2">
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Quick links moved into the top HUD (news button lives beside Pause). */}

      {/* Birthday party banner: "HAPPY Birthday!" pill while the party is on */}
      {partyActive && !menuVisible && (
        <div className="absolute bottom-24 left-1/2 -translate-x-1/2 z-40 flex items-center gap-2 px-4 py-2 rounded-full bg-[#db2777] border-2 border-pink-200/70 text-white font-black text-xs sm:text-sm shadow-2xl pointer-events-auto animate-in fade-in slide-in-from-bottom-4 duration-300">
          <span className="text-base">🎂</span>
          <span>
            <span className="uppercase tracking-widest">{t("HAPPY")}</span>
            <span className="text-pink-100">{t(" Birthday!")}</span>
          </span>
        </div>
      )}

      {/* Photo Mode: unobstructed viewfinder with poses, grid & filters */}
      {photoMode && !anyModalOpen && (
        <PhotoMode
          dogName={stats.name}
          onExit={() => { setPhotoMode(false); showToast(t("Back to the game! 🐾")); }}
          onPose={(action) => parkSceneRef.current?.dog.setAction(action, 6.0)}
          onCapture={handlePhotoCapture}
          onCaptured={handlePhotoCaptured}
        />
      )}

      {/* ===== Galaxy Arcade: every game one tap away ===== */}
      {viewMode === "arcade" && !menuVisible && showArcadeMenu && !anyModalOpen && (
        <ArcadeMenu
          onPlay={handleArcadeGameSelected}
          onExit={handleArcadeExit}
          onClose={() => setShowArcadeMenu(false)}
        />
      )}

      {/* ===== Overworld tabletop: the round table's board-game menu ===== */}
      {showTabletopMenu && !menuVisible && (
        <TabletopMenu
          dogName={stats.name}
          onSelect={(game) => {
            setShowTabletopMenu(false);
            parkSceneRef.current?.enterTabletopGame(game);
            setTabletopGame(game);
          }}
          onClose={() => setShowTabletopMenu(false)}
        />
      )}

      {/* ===== Overworld tabletop: in-world 3D board game ===== */}
      {tabletopGame && !menuVisible && (
        <TabletopPlayView
          scene={parkSceneRef.current}
          gameId={tabletopGame}
          dogName={stats.name}
          onBack={() => {
            setTabletopGame(null);
            setShowTabletopMenu(true);
          }}
        />
      )}

      {/* ===== Bedroom closet: 3D wardrobe / hat picker ===== */}
      {showWardrobe && !menuVisible && (
        <WardrobeModal
          dogName={stats.name}
          equippedAccessory={stats.equippedAccessory}
          ownedAccessories={stats.ownedAccessories || []}
          ownedOutfitIds={stats.ownedOutfits || []}
          equippedOutfit={stats.equippedOutfit}
          onPreviewOutfit={(id) => parkSceneRef.current?.dog.setOutfit(id)}
          onConfirmOutfit={(id) => setStats((prev) => ({ ...prev, equippedOutfit: id }))}
          onPreview={handleWardrobePreview}
          onConfirm={handleWardrobeEquip}
          onClose={handleWardrobeClose}
        />
      )}

      {/* Interactive HUD & Actions Layer (hidden during Photo Mode).
          The whole layer fades away while the fireworks finale owns the
          screen, so the show plays clean, and fades back with the park. */}
      {!photoMode && !menuVisible && !showWardrobe && (
        <div
          className={`hud-fade pointer-events-none ${
            finaleCinematic ? "hud-hidden" : ""
          }`}
        >
      <PetActionButtons
        stats={stats}
        emotion={emotion}
        currentAction={currentAction}
        timeOfDay={timeOfDay}
        soundEnabled={soundEnabled}
        followCamera={followCamera}
        viewMode={viewMode}
        houseRoom={houseRoom}
        editMode={editMode}
        onToggleEditMode={handleToggleEditMode}
        onActionClick={handleTriggerAction}
        onFeedClick={handleFeedAction}
        onPlayFetch={handlePlayFetch}
        onPetClick={handlePetClick}
        onTrainClick={handleTrainAction}
        onOpenChat={() => {
          stampInteraction();
          setShowChatModal(true);
        }}
        onOpenMiniGames={() => setShowMiniGameSelector(true)}
        onOpenCooking={() => setShowCookingModal(true)}
        onSwitchRoom={handleSwitchRoom}
        onOpenCustomizer={() => {
          setSettingsInitialTab("pet");
          setShowSettingsModal(true);
        }}
        onOpenSkillTree={() => setShowSkillTree(true)}
        onOpenSettings={(tab) => {
          setSettingsInitialTab(tab || "audio");
          setShowSettingsModal(true);
        }}
        onToggleTimeOfDay={handleToggleTimeOfDay}
        onToggleSound={handleToggleSound}
        onToggleCamera={handleToggleCamera}
        onToggleViewMode={handleToggleViewMode}
        onOpenShop={() => setShowShopModal(true)}
        onGoToBed={handleTriggerSleep}
        onToggleLamp={handleToggleLamp}
        onTakeSnapshot={handleTakeSnapshot}
        onOpenAlbum={() => setShowAlbum(true)}
        onOpenHappyCollection={() => {
          sound.playButtonTap();
          stampInteraction();
          setShowHappyCollection(true);
        }}
        onOpenPhone={handleOpenPhoneFromHud}
        albumCount={photos.length}
        weather={weather}
        onCycleWeather={handleCycleWeather}
        holiday={holiday}
        onOpenPhotoMode={() => { stampInteraction(); setPhotoMode(true); }}
        onOpenBreedJournal={() => setShowBreedJournal(true)}
        streakDays={streakDays}
        onOpenHealth={() => { stampInteraction(); setShowHealthPanel(true); }}
        onOpenCozyRoom={handleOpenCozyRoom}
        onOpenArcadeMenu={() => setShowArcadeMenu(true)}
        onOpenArcade={handleOpenArcade}
        health={health}
        illnessId={stats.illness ?? null}
        onPauseToTitle={handlePauseToTitle}
        onOpenDungeons={handleOpenDungeonsFromGame}
      />
        </div>
      )}

      {/* Daily Missions live on the park notice board — no on-screen HUD. */}

      {/* Canine Skill Tree Modal */}
      {showSkillTree && (
        <SkillTreeModal
          stats={stats}
          onUnlockSkill={handleUnlockSkill}
          onTryTrick={(act) => handleTriggerAction(act)}
          onClose={() => setShowSkillTree(false)}
        />
      )}

      {/* Treats & Energy Pantry Drawer Modal */}
      {showTreatsTray && (
        <TreatsTray
          dogName={stats.name}
          inventory={stats.treatsInventory}
          coins={stats.coins}
          energy={stats.energy}
          onFeed={handleFeedTreat}
          onBuy={handleBuyTreat}
          onClose={() => setShowTreatsTray(false)}
        />
      )}

      {/* Conversational Gemini Pet Chatbot Modal (with Live Voice API) */}
      {showChatModal && (
        <PetChatModal
          petStats={stats}
          holiday={holiday}
          language={language}
          onSecretCodeFound={handleSecretCodeFound}
          onClose={() => setShowChatModal(false)}
          onTriggerDogAction={(act) => {
            handleTriggerAction(act);
          }}
        />
      )}

      {/* Mini-Games Selector Modal */}
      {showMiniGameSelector && (
        <MiniGameSelectorModal
          dogName={stats.name}
          boneBalance={getBoneBalance()}
          onSelectGame={(game) => {
            setShowMiniGameSelector(false);
            stampInteraction();
            setActiveMiniGame(game);
          }}
          onOpenBoneRushStore={() => setShowBoneRushStore(true)}
          onOpenGalaxyArcade={() => {
            setShowMiniGameSelector(false);
            const scene = parkSceneRef.current;
            if (!scene) return;
            playCartoonTransition(
              t("Teleporting to the Galaxy Arcade... 🌌"),
              () => {
                scene.enterArcadeWorld(viewMode === "house" ? "upstairs" : "park");
              },
              t("🌌 Galaxy Arcade! Tap a machine to play — or the 🏠 HOME portal to leave!")
            );
            setViewMode("arcade");
          }}
          onClose={() => setShowMiniGameSelector(false)}
        />
      )}

      {/* Active Mini-Game 1: Agility Park Course */}
      {activeMiniGame === "agility" && (
        <AgilityMiniGame
          dogName={stats.name}
          dogEnergy={stats.energy}
          onClose={() => setActiveMiniGame("none")}
          onGameComplete={(score, coinsEarned, energyUsed) => {
            const coinMultiplier = hasSkill("treasure_hunter") ? 1.5 : 1.0;
            const finalCoins = Math.round(coinsEarned * coinMultiplier);
            // Sunny outdoor play costs less energy, rain costs more
            const spent =
              weather === "sunny"
                ? Math.max(1, Math.ceil(energyUsed * 0.5))
                : weather === "rainy"
                  ? Math.round(energyUsed * 1.5)
                  : energyUsed;
            stampInteraction();
            setStats((prev) => ({
              ...prev,
              coins: prev.coins + finalCoins,
              xp: prev.xp + score,
              energy: Math.max(5, prev.energy - spent),
              happiness: Math.min(100, prev.happiness + 15),
            }));
            showToast(t("Agility complete! +{v1} Coins, +{v2} XP", { v1: finalCoins, v2: score }));
          }}
        />
      )}

      {/* Active Mini-Game: 3D Fetch Arena */}
      {activeMiniGame === "fetch" && (
        <FetchMiniGame
          dogName={stats.name}
          dogEnergy={stats.energy}
          onClose={() => setActiveMiniGame("none")}
          onGameComplete={(score, coinsEarned, energyUsed) => {
            const coinMultiplier = hasSkill("treasure_hunter") ? 1.5 : 1.0;
            const finalCoins = Math.round(coinsEarned * coinMultiplier);
            const spent =
              weather === "sunny"
                ? Math.max(1, Math.ceil(energyUsed * 0.5))
                : weather === "rainy"
                  ? Math.round(energyUsed * 1.5)
                  : energyUsed;
            stampInteraction();
            setStats((prev) => ({
              ...prev,
              coins: prev.coins + finalCoins,
              xp: prev.xp + score,
              energy: Math.max(0, prev.energy - spent),
              happiness: Math.min(100, prev.happiness + 18),
            }));
            showToast(t("Fetch complete! +{v1} Coins, +{v2} XP", { v1: finalCoins, v2: score }));
          }}
        />
      )}

      {/* Training Modal: teach sit / stay / fetch */}
      {showTrainingModal && (
        <TrainingModal
          dogName={stats.name}
          dogEnergy={stats.energy}
          trickProgress={stats.trickProgress || {}}
          trainingPoints={stats.trainingPoints}
          onTrain={handleTrainTrick}
          onOpenSkillTree={() => {
            setShowTrainingModal(false);
            setShowSkillTree(true);
          }}
          onClose={() => setShowTrainingModal(false)}
        />
      )}

      {/* Active Mini-Game: Puppy Grand Prix (3D car race vs the rival, WASD) */}
      {activeMiniGame === "carRace" && (
        <CarRaceMiniGame
          dogName={stats.name}
          dogEnergy={stats.energy}
          onClose={() => {
            setActiveMiniGame("none");
            setShowArcadeMenu(true);
          }}
          onGameComplete={(score, coinsEarned, energyUsed) => {
            const finalCoins = Math.round(coinsEarned * (hasSkill("treasure_hunter") ? 1.5 : 1.0));
            stampInteraction();
            logDayEvent("miniGames", `Puppy Grand Prix: ${score} pts`);
            if (score >= 150) {
              bumpLifetime("wins", 1);
              logDayEvent("wins", "Won the Puppy Grand Prix race!");
            }
            bumpLifetime("coinsEarned", finalCoins);
            setStats((prev) => ({
              ...prev,
              coins: prev.coins + finalCoins,
              xp: prev.xp + score,
              energy: Math.max(0, prev.energy - energyUsed),
              happiness: Math.min(100, prev.happiness + 18),
            }));
            setAchTick((t) => t + 1);
            notifyCampfireActivity();
            showToast(t("🏎️ Race done! +{v1} Coins, +{v2} XP", { v1: finalCoins, v2: score }));
          }}
        />
      )}

      {/* Active Mini-Game: Subway Pup — Bone Rush (3D lane runner + wallet) */}
      {activeMiniGame === "boneRush" && (
        <BoneRushRunner
          dogName={stats.name}
          dogEnergy={stats.energy}
          walletTick={boneRushTick}
          onOpenStore={() => setShowBoneRushStore(true)}
          onClose={() => setActiveMiniGame("none")}
          onGameComplete={(score, coinsEarned, energyUsed) => {
            const coinMultiplier = hasSkill("treasure_hunter") ? 1.5 : 1.0;
            const finalCoins = Math.round(coinsEarned * coinMultiplier);
            stampInteraction();
            logDayEvent("miniGames", `Bone Rush run: ${score} bones banked`);
            if (score >= 20) logDayEvent("wins", `Bone Rush run with ${score} bones!`);
            bumpLifetime("coinsEarned", finalCoins);
            setStats((prev) => ({
              ...prev,
              coins: prev.coins + finalCoins,
              xp: prev.xp + score,
              energy: Math.max(0, prev.energy - energyUsed),
              happiness: Math.min(100, prev.happiness + 15),
            }));
            refreshBoneRush();
            setAchTick((t) => t + 1);
            notifyCampfireActivity();
            showToast(t("Bone Rush complete! 🦴 +{v1} bones banked, +{v2} Coins", { v1: score, v2: finalCoins }));
          }}
        />
      )}

      {/* Bone Rush Store (launched from the runner or the game selector) */}
      {showBoneRushStore && (
        <BoneRushStore
          onClose={() => setShowBoneRushStore(false)}
          onChange={refreshBoneRush}
        />
      )}

      {/* Active Mini-Game: Paw Shuffle (Find the Hidden Treat) */}
      {activeMiniGame === "pawShuffle" && (
        <PawShuffleMiniGame
          dogName={stats.name}
          onClose={() => setActiveMiniGame("none")}
          onGameComplete={(score, coinsEarned, energyUsed) => {
            const finalCoins = Math.round(coinsEarned * (hasSkill("treasure_hunter") ? 1.5 : 1.0));
            bumpLifetime("coinsEarned", finalCoins);
            setStats((prev) => ({
              ...prev,
              coins: prev.coins + finalCoins,
              xp: prev.xp + score * 5,
              energy: Math.max(0, prev.energy - energyUsed),
              happiness: Math.min(100, prev.happiness + 12),
            }));
            refreshBoneRush();
            setAchTick((t) => t + 1);
            showToast(t("Paw Shuffle done! +{v1} Coins, +{v2} XP", { v1: finalCoins, v2: score * 5 }));
          }}
        />
      )}

      {/* Active Mini-Game: Backyard Digger (5x5 buried treasure) */}
      {activeMiniGame === "backyardDigger" && (
        <BackyardDiggerMiniGame
          dogName={stats.name}
          onClose={() => setActiveMiniGame("none")}
          onGameComplete={(coinsEarned, xpEarned, energyUsed, fossils) => {
            const finalCoins = Math.round(coinsEarned * (hasSkill("treasure_hunter") ? 1.5 : 1.0));
            logDayEvent("digs", `Digger haul: +${coinsEarned} coins`);
            bumpLifetime("coinsEarned", finalCoins);
            if (fossils > 0) bumpLifetime("fossilsFound", fossils);
            setStats((prev) => ({
              ...prev,
              coins: prev.coins + finalCoins,
              xp: prev.xp + xpEarned,
              energy: Math.max(0, prev.energy - energyUsed),
              happiness: Math.min(100, prev.happiness + Math.min(25, 5 + coinsEarned / 4)),
            }));
            setAchTick((t) => t + 1);
            showToast(
              t("Dig complete! 🏺 +{v1} Coins, +{v2} XP", { v1: finalCoins, v2: xpEarned }) +
                (fossils ? t(" 🦕 {v1} fossil(s)!", { v1: fossils }) : "")
            );
          }}
        />
      )}

      {/* City Supermarket: shopping dash (score 5/10 → take home 5 foods) */}
      {activeMiniGame === "supermarket" && (
        <SupermarketMiniGame
          dogName={stats.name}
          onClose={() => setActiveMiniGame("none")}
          onGameComplete={(score, foodId) => {
            setStats((prev) => {
              const next: PetStats = {
                ...prev,
                coins: prev.coins + 10,
                xp: prev.xp + score * 3,
                happiness: Math.min(100, prev.happiness + 10),
              };
              if (foodId) {
                next.ingredientsInventory = {
                  ...(prev.ingredientsInventory || {}),
                  [foodId]: ((prev.ingredientsInventory || {})[foodId] || 0) + 5,
                };
              }
              return next;
            });
            bumpLifetime("coinsEarned", 10);
            setAchTick((t) => t + 1);
            showToast(
              foodId
                ? t("🛒 Shopping done! 5× {v1} added to your pantry!", { v1: t(ALL_INGREDIENTS.find((i) => i.id === foodId)?.name || "food") })
                : t("🛒 Shopping done! {v1}/10 — come back for the 5/10 reward!", { v1: score })
            );
          }}
        />
      )}

      {/* City Gym: train with MAX the muscular coach dog! */}
      {activeMiniGame === "gym" && (
        <GymMiniGame
          dogName={stats.name}
          onClose={() => setActiveMiniGame("none")}
          onDogAction={(act) => {
            // The real 3D dog trains behind the modal too
            parkSceneRef.current?.dog.setAction(act, 5.5);
          }}
          onComplete={(xp, coins) => {
            bumpLifetime("gymSessions", 1);
            bumpLifetime("coinsEarned", coins);
            setStats((prev) => ({
              ...prev,
              xp: prev.xp + xp,
              coins: prev.coins + coins,
              energy: Math.max(0, prev.energy - 5),
              happiness: Math.min(100, prev.happiness + 12),
            }));
            setAchTick((t) => t + 1);
            showToast(t("🏋️ Training complete! +{v1} XP, +{v2} Doggy Coins!", { v1: xp, v2: coins }));
          }}
        />
      )}

      {/* Active Mini-Game 2: Treat Catch Frenzy */}
      {activeMiniGame === "treatCatch" && (
        <TreatCatchMiniGame
          dogName={stats.name}
          dogEnergy={stats.energy}
          onClose={() => setActiveMiniGame("none")}
          onGameComplete={(score, coinsEarned, energyBoost) => {
            const coinMultiplier = hasSkill("treasure_hunter") ? 1.5 : 1.0;
            const finalCoins = Math.round(coinsEarned * coinMultiplier);
            stampInteraction();
            setStats((prev) => ({
              ...prev,
              coins: prev.coins + finalCoins,
              xp: prev.xp + score,
              energy: Math.min(100, prev.energy + energyBoost),
              happiness: Math.min(100, prev.happiness + 20),
            }));
            showToast(t("Treat Catch complete! +{v1} Coins, +{v2}% Energy", { v1: finalCoins, v2: energyBoost }));
          }}
        />
      )}

      {/* Active Mini-Game: Trick Recall (Simon-says with the real dog) */}
      {activeMiniGame === "trickRecall" && (
        <TrickRecallMiniGame
          dogName={stats.name}
          onClose={() => setActiveMiniGame("none")}
          onDogAction={(act) => parkSceneRef.current?.dog.setAction(act, 2.5)}
          onGameComplete={(score, coinsEarned, energyUsed) => {
            const finalCoins = Math.round(coinsEarned * (hasSkill("treasure_hunter") ? 1.5 : 1));
            stampInteraction();
            setStats((prev) => ({
              ...prev,
              coins: prev.coins + finalCoins,
              xp: prev.xp + score,
              energy: Math.max(5, prev.energy - energyUsed),
              happiness: Math.min(100, prev.happiness + 12),
            }));
            showToast(t("Trick Recall complete! +{v1} Coins, +{v2} XP", { v1: finalCoins, v2: score }));
          }}
        />
      )}

      {/* Active Mini-Game: Tug of War */}
      {activeMiniGame === "tugOfWar" && (
        <TugOfWarMiniGame
          dogName={stats.name}
          onClose={() => setActiveMiniGame("none")}
          onGameComplete={(score, coinsEarned, energyUsed) => {
            const finalCoins = Math.round(coinsEarned * (hasSkill("treasure_hunter") ? 1.5 : 1));
            stampInteraction();
            setStats((prev) => ({
              ...prev,
              coins: prev.coins + finalCoins,
              xp: prev.xp + score,
              energy: Math.max(5, prev.energy - energyUsed),
              happiness: Math.min(100, prev.happiness + 14),
            }));
            showToast(t("Tug of War complete! +{v1} Coins, +{v2} XP", { v1: finalCoins, v2: score }));
          }}
        />
      )}

      {/* Active Mini-Game: Garden Match (match-3 puzzle, goals + power-ups) */}
      {activeMiniGame === "gardenMatch" && (
        <GardenMatchMiniGame
          dogName={stats.name}
          onClose={() => setActiveMiniGame("none")}
          onGameComplete={(score, coinsEarned, energyUsed) => {
            const finalCoins = Math.round(coinsEarned * (hasSkill("treasure_hunter") ? 1.5 : 1));
            stampInteraction();
            logDayEvent("miniGames", `Garden Match: ${score} pts`);
            if (score >= 300) {
              bumpLifetime("wins", 1);
              logDayEvent("wins", "Cleared a Garden Match level!");
            }
            bumpLifetime("coinsEarned", finalCoins);
            setStats((prev) => ({
              ...prev,
              coins: prev.coins + finalCoins,
              xp: prev.xp + Math.round(score / 2),
              energy: Math.max(5, prev.energy - energyUsed),
              happiness: Math.min(100, prev.happiness + 14),
            }));
            refreshBoneRush();
            setAchTick((t) => t + 1);
            notifyCampfireActivity();
            showToast(t("🌿 Garden Match! +{v1} Coins, +{v2} XP", { v1: finalCoins, v2: Math.round(score / 2) }));
          }}
        />
      )}

      {/* Settings Menu Modal (Volume Sliders, Looping Park Ambiance, Pet Customization) */}
      {showSettingsModal && (
        <SettingsModal
          currentBreed={stats.breed}
          currentCollar={stats.collarColor}
          dogName={stats.name}
          timeOfDay={timeOfDay}
          followCamera={followCamera}
          stats={stats}
          account={account}
          holiday={holiday}
          language={language}
          onSelectLanguage={handleSelectLanguage}
          onUpdateTimeOfDay={(newTime: TimeOfDay) => {
            if (isNewYearCountdownActive()) {
              showToast(t("It's New Year week — the sky stays night until the party is over! 🌙"));
              return;
            }
            setTimeOfDay(newTime);
            sound.setNightMode(newTime === "night");
            if (parkSceneRef.current) {
              parkSceneRef.current.setTimeOfDay(newTime);
            }
          }}
          onUpdateFollowCamera={(follow: boolean) => {
            setFollowCamera(follow);
            if (parkSceneRef.current) {
              parkSceneRef.current.followDog = follow;
            }
          }}
          onLinkAccount={handleLinkAccount}
          onOpenBreedJournal={() => {
            setShowSettingsModal(false);
            setShowBreedJournal(true);
          }}
          onOpenScoreboard={() => {
            setShowSettingsModal(false);
            setShowScoreboard(true);
          }}
          onUpdateBreed={(breed: DogBreed) => {
            setStats((prev) => ({ ...prev, breed }));
          }}
          onUpdateCollar={(collar: string) => {
            setStats((prev) => ({ ...prev, collarColor: collar }));
          }}
          onUpdateName={(name: string) => {
            setStats((prev) => ({ ...prev, name }));
          }}
          onClose={() => setShowSettingsModal(false)}
          initialTab={settingsInitialTab}
          onPinBadge={handlePinBadge}
        />
      )}

      {/* Pet Styling & Breed Customizer Modal */}
      {showCustomizer && (
        <PetCustomizerModal
          currentBreed={stats.breed}
          currentCollar={stats.collarColor}
          dogName={stats.name}
          onUpdateBreed={(breed: DogBreed) => {
            setStats((prev) => ({ ...prev, breed }));
          }}
          onUpdateCollar={(collar: string) => {
            setStats((prev) => ({ ...prev, collarColor: collar }));
          }}
          onUpdateName={(name: string) => {
            setStats((prev) => ({ ...prev, name }));
          }}
          onClose={() => setShowCustomizer(false)}
        />
      )}

      {/* House Shop Modal: bed colours & floor toys (clothes moved to the city Boutique) */}
      {showShopModal && (
        <HouseShopModal
          stats={stats}
          onClose={() => setShowShopModal(false)}
          onUpdateBedColors={handleUpdateBedColors}
          onBuyToy={handleBuyToy}
        />
      )}

      {/* Tool Store counter menu: "Do you want to buy an Axe?" */}
      {showToolShop && (
        <ToolShopModal
          coins={stats.coins}
          ownsAxe={(stats.ownedTools || []).includes("axe")}
          onBuyAxe={handleBuyAxe}
          onClose={() => setShowToolShop(false)}
        />
      )}

      {/* City Shop counter: rotating 3D preview + buy a Swing or Slide */}
      {showPlaygroundShop && (
        <PlaygroundShopModal
          coins={stats.coins}
          itemId={playgroundShopItem}
          owned={stats.ownedPlayground || []}
          onBuy={handleBuyPlaygroundItem}
          onClose={() => setShowPlaygroundShop(false)}
        />
      )}

      {/* Kitchen Cooking Modal: pyramid pot (2 top + 3 bottom) + 2:00 countdown */}
      {showCookingModal && (
        <CookingModal
          dogName={stats.name}
          inventory={stats.ingredientsInventory || {}}
          coins={stats.coins}
          activeJob={activeCookJob}
          jobMsLeft={cookMsLeft}
          onCook={handleCookRecipe}
          onBuyIngredient={handleBuyIngredient}
          onClose={() => setShowCookingModal(false)}
        />
      )}

      {/* Memory Album: snapshots gallery with favorites */}
      {showAlbum && (
        <MemoryAlbumModal
          photos={photos}
          maxPhotos={MAX_ALBUM_PHOTOS}
          onTakeSnapshot={handleTakeSnapshot}
          onToggleFavorite={handleToggleFavoritePhoto}
          onDelete={handleDeletePhoto}
          onClose={() => setShowAlbum(false)}
        />
      )}
      {/* New Year week: Happy's phone — call friends, photos, daily journal */}
      {showPhone && (
        <PhoneModal
          variant={phoneFromHud || partyCountdown !== null ? "side" : "centered"}
          dogName={stats.name}
          onClose={handleClosePhone}
          onOpenPhotos={() => {
            handleClosePhone();
            setShowAlbum(true);
          }}
          onFriendCalled={handleFriendCalled}
          invitedFriendIds={sessionInvited}
        />
      )}
      {/* Stage transition: circle wipes to black, the friend appears, circle
          opens back on the two dogs seeing each other in the park. */}
      {iris && (
        <CallIrisWipe
          mode={iris}
          onDone={iris === "shrink" ? handleIrisShrunk : handleIrisOpened}
        />
      )}
      {/* Cinematic letterbox: black bars slide in while the fireworks finale
          owns the screen, so the show plays like a movie moment. They are
          click-through — the game underneath stays operable. */}
      <div
        aria-hidden
        className={`pointer-events-none fixed inset-x-0 top-0 z-[92] h-[7vh] min-h-8 bg-black transition-transform duration-1000 ease-in-out ${
          finaleCinematic ? "translate-y-0" : "-translate-y-full"
        }`}
      />
      <div
        aria-hidden
        className={`pointer-events-none fixed inset-x-0 bottom-0 z-[92] h-[7vh] min-h-8 bg-black transition-transform duration-1000 ease-in-out ${
          finaleCinematic ? "translate-y-0" : "translate-y-full"
        }`}
      />
      {/* The visiting friend's line — big and readable at the screen bottom. */}
      <FriendChatBubble chat={friendChat} />
      {sessionInvited.length > 0 && (
        <div className="pointer-events-auto fixed bottom-24 left-1/2 z-[60] -translate-x-1/2 rounded-2xl border border-amber-300/50 bg-[#0f172a]/95 px-4 py-3 shadow-xl shadow-black/40 backdrop-blur-md">
          <p className="mb-2 text-center text-[11px] font-black uppercase tracking-[0.18em] text-amber-300">
            🍽️ Party table
          </p>
          <div className="flex gap-2">
            {["🍕 Pizza", "🎂 Cake", "🍪 Treats"].map((food) => (
              <button
                key={food}
                onClick={() => {
                  setStats((prev) => ({
                    ...prev,
                    happiness: Math.min(100, prev.happiness + 5),
                    energy: Math.min(100, prev.energy + 5),
                  }));
                  showToast(`Ate ${food}! 🍽️`);
                }}
                className="rounded-xl bg-amber-500/20 px-3 py-1.5 text-xs font-bold text-amber-100 transition hover:bg-amber-500/40 active:scale-95"
              >
                {food}
              </button>
            ))}
          </div>
        </div>
      )}
      {/* The party counts in at the very bottom: 10… 9… 8… and at zero the
          fireworks finale takes over the sky. */}
      <PartyCountdown seconds={partyCountdown} />
      {/* Live New Year countdown — steps aside for the sky-only finale. */}
      <NewYearCountdown
        hidden={finaleCinematic || photoMode || menuVisible || anyModalOpen}
        onOpenPhone={() => setShowFullscreenTimer(true)}
        onTenSecondsLeft={handleMidnightCountdown}
      />
      {showFullscreenTimer && (
        <NewYearFullscreenTimer onClose={() => setShowFullscreenTimer(false)} />
      )}
      {/* Fireworks finale: the credits reel closes the visit. */}
      <NewYearFinaleCredits
        active={finaleCredits}
        playbackRate={parkSceneRef.current?.finaleCreditsRate ?? 0.27}
        onDone={() => {
          setFinaleCredits(false);
          parkSceneRef.current?.endFinale();
        }}
      />
      {/* New Year week first load: Happy asks to invite friends over */}
      {showNyInvite && (
        <NewYearInviteModal
          onInvite={() => {
            setShowNyInvite(false);
            // Guide the player inside — the phone waits on the hallway shelf.
            parkSceneRef.current?.enterHouse();
            showToast(t("The Happy Fone is on the hallway shelf — give it a press! ☎"));
          }}
          onLater={() => setShowNyInvite(false)}
        />
      )}

      {/* Happy Collection: the card game — 100 3D dog cards, rip-open packs, duels and QR trading */}
      {showHappyCollection && (
        <HappyCollectionModal
          dogName={stats.name}
          coins={stats.coins}
          onEarnCoins={(n) => {
            setStats((prev) => ({ ...prev, coins: prev.coins + n }));
            bumpLifetime("coinsEarned", n);
            setAchTick((t) => t + 1);
          }}
          onSpendCoins={(n) => {
            setStats((prev) => ({ ...prev, coins: Math.max(0, prev.coins - n) }));
          }}
          onClose={() => setShowHappyCollection(false)}
        />
      )}

      {/* Birthday Cake Salon: Chef Biscuit saves the big day (month + day, no year) */}
      {showBirthdaySalon && !menuVisible && (
        <BirthdaySalonModal
          saved={birthday}
          partyActive={partyActive}
          onSave={handleSaveBirthday}
          onPreviewParty={handlePreviewBirthdayParty}
          onClose={() => setShowBirthdaySalon(false)}
        />
      )}

      {/* Car sat-nav: the driver's seat + the two city stops (Supermarket / Cake Store) */}
      {showSatNav && !menuVisible && (
        <CarSatNavModal
          from={satNavFrom}
          parkedLot={parkSceneRef.current?.getParkedLot()}
          onPick={handleSatNavPick}
          onCancel={handleSatNavCancel}
        />
      )}

      {/* Racing Cars ticket shop on Boutique Row */}
      {showRacingTickets && !menuVisible && (
        <RacingTicketModal
          coins={stats.coins}
          tickets={stats.racingTickets || 0}
          onBuy={handleBuyRacingTicket}
          onClose={() => setShowRacingTickets(false)}
        />
      )}

      {/* Airport: green Yes / green No confirmation */}
      {showAirportConfirm && !menuVisible && (
        <div className="fixed inset-0 z-[85] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-3xl border-2 border-emerald-400/40 bg-[#0b1712] p-6 text-center shadow-2xl text-white">
            <div className="text-5xl mb-3">✈️</div>
            <h2 className="text-2xl font-black mb-1">{t("Go to the Airport?")}</h2>
            <p className="text-sm text-white/60 mb-6">{t("Happy will drive there and park deep under the shop.")}</p>
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={handleAirportConfirmNo}
                className="flex-1 py-4 rounded-2xl bg-gradient-to-r from-emerald-600 to-green-700 hover:brightness-110 font-black text-lg border-2 border-emerald-300/40"
              >
                {t("No, stay here")}
              </button>
              <button
                onClick={handleAirportConfirmYes}
                className="flex-1 py-4 rounded-2xl bg-gradient-to-r from-green-500 to-emerald-500 hover:brightness-110 font-black text-lg border-2 border-green-300/50 shadow-lg"
              >
                {t("Yes, let's go!")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Airport → Racing Car Island: self-contained 3D story + island */}
      {airportAdventure !== null && !menuVisible && (
        <AirportAdventure
          dogBreed={stats.breed}
          dogName={stats.name}
          startPhase={airportAdventure}
          mpClient={mpClientRef.current}
          mpMembers={(mpSnapshot?.members ?? [])
            .filter((m) => m.id !== mpYouId)
            .map((m) => ({ id: m.id, dogName: m.dogName || m.name }))}
          groupTrackVote={mpRaceVote}
          racingTickets={stats.racingTickets || 0}
          onUseTicket={handleUseRacingTicket}
          onExit={(where) => {
            setAirportAdventure(null);
            if (where === "home") {
              setViewMode("park");
              setHouseRoom("living");
              showToast(t("🏡 Happy made it home safe and sound!"));
            } else {
              setViewMode("city");
              showToast(t("✈️ Back at the airport terminal!"));
            }
          }}
          onRaceComplete={handleIslandRaceComplete}
        />
      )}

      {/* Soup-ready reveal: pot spins, lid slides off, dish info appears */}
      {showReadyModal && readyMeal && (
        <SoupReadyModal
          job={readyMeal}
          dogName={stats.name}
          onServe={handleServeReadyMeal}
          onClose={() => setShowReadyModal(false)}
        />
      )}

      {/* Secret code easter-egg reveal (e.g. the legendary HaPpY m3aL) */}
      {activeSecretCode && (
        <SecretCodeModal
          code={activeSecretCode}
          dogName={stats.name}
          onClose={() => setActiveSecretCode(null)}
        />
      )}

      {/* Breed Discovery Journal */}
      {showBreedJournal && (
        <BreedJournal
          dogName={stats.name}
          dogBreed={stats.breed}
          level={stats.level}
          accountName={account?.name}
          onClose={() => setShowBreedJournal(false)}
          onOpenScoreboard={() => {
            setShowBreedJournal(false);
            setShowScoreboard(true);
          }}
          onLinkAccount={handleLinkAccount}
        />
      )}

      {/* Online Scoreboard (global trainers + Google-verified shields) */}
      {showScoreboard && (
        <ScoreboardModal
          dogName={stats.name}
          level={stats.level}
          xp={stats.xp}
          accountName={account?.name}
          googleVerified={account?.googleVerified}
          onClose={() => setShowScoreboard(false)}
          onLinkAccount={handleLinkAccount}
        />
      )}

      {/* Photo Mode review: save to device / clipboard / album / snap another */}
      {reviewPhoto && (
        <PhotoReviewModal
          photoUrl={reviewPhoto}
          dogName={stats.name}
          onSaveToAlbum={() => handleSavePhotoToAlbum(reviewPhoto)}
          onSnapAnother={() => {
            setReviewPhoto(null);
            if (!photoMode) setPhotoMode(true);
          }}
          onClose={() => setReviewPhoto(null)}
          onToast={showToast}
        />
      )}

      {/* Good Night & Fresh Day Sleep Transition Overlay */}
      {isSleeping && (
        <SleepOverlay
          dogName={stats.name}
          onWakeUp={handleWakeUp}
        />
      )}

      {/* ===== Happy & Dungeons: self-contained turn-based crawl ===== */}
      {showDungeons && (
        <DungeonAdventure
          dogName={stats.name}
          dogBreed={stats.breed}
          collarColor={stats.collarColor}
          level={stats.level}
          onExit={() => {
            sound.playButtonTap();
            setShowDungeons(false);
          }}
          onRewards={(earnedCoins, earnedXp) => {
            if (!earnedCoins && !earnedXp) return;
            setStats((prev) => {
              const nextXp = prev.xp + earnedXp;
              return {
                ...prev,
                coins: prev.coins + earnedCoins,
                xp: nextXp,
                level: levelFromXp(nextXp),
                happiness: Math.min(100, prev.happiness + 10),
                lastInteractionAt: Date.now(),
              };
            });
            setAchTick((t) => t + 1);
            showToast(t("🏰 Dungeon run! +{v1} coins, +{v2} XP", { v1: earnedCoins, v2: earnedXp }));
            sound.playRewardFanfare();
          }}
          onFlightReward={(coins, accessoryId) => {
            setStats((prev) => {
              const owned = prev.ownedAccessories || [];
              return {
                ...prev,
                coins: prev.coins + coins,
                ownedAccessories: owned.includes(accessoryId) ? owned : [...owned, accessoryId],
                equippedAccessory: accessoryId,
                lastInteractionAt: Date.now(),
              };
            });
            parkSceneRef.current?.dog.setAccessory(accessoryId);
            setAchTick((t) => t + 1);
            showToast(t("🛡️ Hero Shield unlocked! +{v1} coins — wear it in the park!", { v1: coins }));
            sound.playRewardFanfare();
          }}
        />
      )}

      {/* ===== Advent calendar (tap the Christmas tree in the park) ===== */}
      {showAdvent && !menuVisible && (
        <AdventCalendarModal
          dogName={stats.name}
          onReward={handleAdventReward}
          onClose={() => setShowAdvent(false)}
        />
      )}

      {/* ===== Happy News — the town newspaper ===== */}
      {showNews && !menuVisible && (
        <HappyNewsModal
          context={{
            dogName: stats.name,
            level: stats.level,
            coins: stats.coins,
            holiday,
            streakDays,
            badges: (stats.earnedBadges || []).length,
            bestDungeonFloor: Number(localStorage.getItem("doghouse_dungeon_best_v1") || 0),
            adventOpened: readAdvent().opened.length,
          }}
          onClose={() => setShowNews(false)}
        />
      )}

      {/* ===== City Hall flag: Happy asks what to do ===== */}
      {showFlagQuestion && !menuVisible && (
        <FlagQuestionModal
          dogName={stats.name}
          onPlay={() => setShowMiniGameSelector(true)}
          onTownHall={() => {
            playCartoonTransition(t("Entering the Town Hall... 🏛️"), () => {
              parkSceneRef.current?.enterTownHall();
              setViewMode("townhall");
            });
          }}
          onPark={() => {
            playCartoonTransition(t("Heading to the park... 🌳"), () => {
              parkSceneRef.current?.exitCityInstant();
              setViewMode("park");
            });
          }}
          onChat={() => {
            stampInteraction();
            setShowChatModal(true);
          }}
          onClose={() => setShowFlagQuestion(false)}
        />
      )}

      {showCampfireStatus && !menuVisible && (
        <CampfireStatusModal dogName={stats.name} onClose={() => setShowCampfireStatus(false)} />
      )}

      {/* ===== Site intro: flying-star video → present → main screen ===== */}
      {!introDone && <SiteIntro onDone={() => setIntroDone(true)} />}

      {/* ===== Title screen: "Happy" + splashes + Start + Settings ===== */}
      {menuVisible && (
        <MainMenu
          language={language}
          dogName={stats.name}
          onStart={() => {
            sound.playButtonTap();
            setStarted(true);
          }}
          onOpenSettings={() => {
            sound.playButtonTap();
            setShowLanguagePicker(true);
          }}
          onOpenDungeons={() => {
            sound.playButtonTap();
            setStarted(true);
            setShowDungeons(true);
          }}
        />
      )}

      {showLanguagePicker && (
        <LanguagePicker
          language={language}
          onSelect={handleSelectLanguage}
          onClose={() => setShowLanguagePicker(false)}
        />
      )}

      {/* ===== Health system panel ===== */}
      {showHealthPanel && !menuVisible && (
        <HealthPanel
          language={language}
          health={health}
          illnessId={stats.illness ?? null}
          medicines={stats.medicines || {}}
          coins={stats.coins}
          onUseMedicine={handleUseMedicine}
          onBuyMedicine={handleBuyMedicine}
          onClose={() => setShowHealthPanel(false)}
        />
      )}

      {/* ===== Happy TV — the live 3D update show (city billboard) ===== */}
      {showTVStudio && !menuVisible && (
        <HappyTVShow
          dogName={stats.name}
          breed={stats.breed}
          collarColor={stats.collarColor}
          level={stats.level}
          coins={stats.coins}
          happiness={stats.happiness}
          energy={stats.energy}
          onClose={() => setShowTVStudio(false)}
          onOpenNews={() => {
            setShowTVStudio(false);
            setShowNews(true);
          }}
        />
      )}

      {/* ===== Blanket & chocolate milk ===== */}
      {cozyOpen && (
        <CozyRoom
          language={language}
          dogName={stats.name}
          breed={stats.breed}
          collarColor={stats.collarColor}
          health={health}
          onLeave={handleLeaveCozyRoom}
          onReadStory={() => setShowStoryBook(true)}
        />
      )}

      {showStoryBook && (
        <StoryBook
          language={language}
          dogName={stats.name}
          initialStory={story}
          onClose={() => setShowStoryBook(false)}
        />
      )}

      {/* Café: 3D-styled bottom-sheet menu when Happy sits down */}
      {showCafeMenu && (
        <CafeMenuModal
          coins={stats.coins}
          place={cafePlace}
          onOrder={handleCafeOrder}
          onClose={() => setShowCafeMenu(false)}
        />
      )}

      {/* Café: 3D dog-service cutscene (Happy waits → server-dog POV → served) */}
      {cafeService && (
        <CafeServiceCutscene
          dogName={stats.name}
          item={cafeService.item}
          tableNumber={cafeService.table}
          onDone={() => serveCafeOrder(cafeService.item)}
        />
      )}

      {/* Halloween: door trick-or-treat cutscene (greet → neighbour-dog POV) */}
      {halloweenCut && (
        <HalloweenTrickOrTreat
          dogName={stats.name}
          houseName={halloweenCut.houseName}
          onDone={() => finishTrickOrTreat(halloweenCut.houseName, halloweenCut.houseIndex)}
        />
      )}

      {/* Halloween: kitchen counter candy-unpack cutscene */}
      {halloweenUnpack && (
        <HalloweenCandyUnpack
          dogName={stats.name}
          candies={halloweenCandyLines}
          onDone={finishHalloweenUnpack}
        />
      )}

      {/* Notice board (park pin wall): banner → achievements, paper → missions */}
      {showNoticeBoard && !menuVisible && (
        <NoticeBoardModal
          onOpenAchievements={() => {
            setShowNoticeBoard(false);
            setSettingsInitialTab("achievements");
            setShowSettingsModal(true);
          }}
          onOpenDailyMissions={() => setShowDailyMissions(true)}
          onClose={() => setShowNoticeBoard(false)}
        />
      )}

      {/* Daily Missions — five quests, claimable once complete */}
      {showDailyMissions && !menuVisible && (
        <DailyMissionsModal
          onClaim={handleClaimMission}
          onClose={() => setShowDailyMissions(false)}
        />
      )}

      {/* Town Hall: Bruno the clerk dog's game tutorial */}
      {showTutorial && (
        <TutorialModal dogName={stats.name} onClose={() => setShowTutorial(false)} />
      )}

      {/* The little path machine: Multiplayer group menu (design-only for now) */}
      {/* Incoming "wants to play a race car match" invitation */}
      {raceInvite && !menuVisible && (
        <div className="fixed inset-0 z-[86] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-3xl border-2 border-yellow-300/50 bg-[#0b1220] p-6 text-center text-white shadow-2xl">
            <div className="text-4xl mb-2">🏁</div>
            <h2 className="text-xl font-black mb-2">{t("Race car invitation!")}</h2>
            <p className="text-sm leading-relaxed text-white/80">“{raceInvite.payload.message}”</p>
            <p className="mt-1 text-xs text-yellow-300">
              — {mpSnapshot?.members.find((m) => m.id === raceInvite.from)?.dogName ?? t("a friend")}
            </p>
            <div className="mt-5 flex gap-3">
              <button
                onClick={() => {
                  mpClientRef.current?.respondToRaceInvite(raceInvite.from, false, stats.name);
                  setRaceInvite(null);
                }}
                className="flex-1 py-3 rounded-2xl bg-white/10 hover:bg-white/20 font-bold"
              >
                {t("Not now")}
              </button>
              <button
                onClick={() => {
                  mpClientRef.current?.respondToRaceInvite(raceInvite.from, true, stats.name);
                  setRaceInvite(null);
                  setShowMultiplayerMenu(true);
                  showToast(t("🏁 Race invitation accepted — pick a track together!"));
                }}
                className="flex-1 py-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-green-600 font-black"
              >
                {t("Let's race!")}
              </button>
            </div>
          </div>
        </div>
      )}

      {showAstroRocketPrompt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-3xl bg-gradient-to-b from-indigo-950 to-slate-950 border border-emerald-400/30 shadow-2xl p-6 text-white text-center">
            <div className="text-5xl mb-2 animate-bounce">🚀</div>
            <h2 className="text-2xl font-black tracking-wide">{t("Astro Rocket")}</h2>
            <p className="mt-3 text-base font-bold text-emerald-300">
              {t("Do you want to play?")}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              {t("Blast off to the Astro Rocket game at rocket-game.giessen.dev")}
            </p>
            <button
              onClick={handleAstroRocketPlay}
              className="mt-5 w-full flex items-center justify-center gap-2 px-4 py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 font-black text-base transition-colors cursor-pointer active:scale-[0.99]"
            >
              🚀 {t("Play!")}
            </button>
            <button
              onClick={() => {
                sound.playButtonTap();
                setShowAstroRocketPrompt(false);
              }}
              className="mt-3 w-full px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-sm font-semibold transition-colors cursor-pointer"
            >
              {t("Not now")}
            </button>
          </div>
        </div>
      )}

      {showMultiplayerMenu && (
        <MultiplayerManager
          stage={mpStage}
          snapshot={mpSnapshot}
          youId={mpYouId}
          error={mpMenuError}
          searchingCode={mpSearchingCode}
          overlayVisible={false}
          showMembers={mpShowMembers}
          showScoreboard={mpShowScoreboard}
          onCreate={handleMpCreate}
          onJoin={handleMpJoin}
          onCancelSearch={() => {
            setMpStage("menu");
            setMpMenuError(null);
          }}
          onLeave={handleMpLeave}
          onStartExpedition={() => mpClientRef.current?.startExpedition()}
          onEnterWorld={() => setShowMultiplayerMenu(false)}
          onCloseMenu={() => setShowMultiplayerMenu(false)}
          onToggleMembers={() => setMpShowMembers((v) => !v)}
          onToggleScoreboard={() => setMpShowScoreboard((v) => !v)}
        />
      )}
    </div>
    </I18nProvider>
  );
}
