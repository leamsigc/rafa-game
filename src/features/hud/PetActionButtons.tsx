import React, { useState } from "react";
import {
  Sparkles,
  Volume2,
  VolumeX,
  Sun,
  Sunset,
  Moon,
  Camera,
  Settings,
  Heart,
  Zap,
  Utensils,
  Gamepad2,
  MessageCircle,
  Coins,
  Award,
  GraduationCap,
  CircleDot,
  Lock,
  Mic,
  Home,
  ShoppingBag,
  Lightbulb,
  Bed,
  Trees,
  Pencil,
  ChevronUp,
  ChevronDown,
  Aperture,
  Images,
  Layers,
  Focus,
  BookOpen,
  Flame,
  Activity,
  Milk,
  Pause,
  Swords,
  Smartphone,
} from "lucide-react";
import { DogAction, HolidayId, PetStats, HouseRoom, HouseViewMode } from "../../types/pet";
import { DogEmotion, getEmotionMeta } from "../emotions/emotion";
import { TimeOfDay, WeatherType } from "../dog3d/ParkScene";
import { WeatherWidget } from "./WeatherWidget";
import dogAvatar from "../../assets/images/dog_avatar_1788547305164.jpg";
import { SKILL_NODES } from "../skills/skillTreeData";
import { getBadge } from "../achievements/badgeCaseData";
import { getIllness, healthBandColor } from "../health/healthData";
import { useT } from "../i18n/I18nContext";

interface PetActionButtonsProps {
  stats: PetStats;
  emotion: DogEmotion;
  currentAction: DogAction;
  timeOfDay: TimeOfDay;
  soundEnabled: boolean;
  followCamera: boolean;
  viewMode?: HouseViewMode;
  houseRoom?: HouseRoom;
  editMode?: boolean;
  onToggleEditMode?: () => void;
  onActionClick: (action: DogAction) => void;
  onFeedClick: () => void;
  onPlayFetch: () => void;
  onPetClick: () => void;
  onTrainClick: () => void;
  onOpenChat: () => void;
  onOpenMiniGames: () => void;
  onOpenCooking?: () => void;
  onSwitchRoom?: (room: HouseRoom) => void;
  onOpenCustomizer: () => void;
  onToggleTimeOfDay: () => void;
  onToggleSound: () => void;
  onToggleCamera: () => void;
  onOpenSkillTree: () => void;
  onOpenSettings: (tab?: "audio" | "pet" | "environment") => void;
  onToggleViewMode?: () => void;
  onOpenShop?: () => void;
  onGoToBed?: () => void;
  onToggleLamp?: () => void;
  onTakeSnapshot?: () => void;
  onOpenAlbum?: () => void;
  albumCount?: number;
  /** Happy Collection: the card game — 100 3D dog cards, rip packs, duels, QR trades. */
  onOpenHappyCollection?: () => void;
  /** Happy Fone: pull out the phone — friends, photos & the daily journal. */
  onOpenPhone?: () => void;
  weather?: WeatherType;
  onCycleWeather?: () => void;
  /** Festive season — the weather widget shows holiday icons (❄️ at Christmas...). */
  holiday?: HolidayId;
  onOpenPhotoMode?: () => void;
  onOpenBreedJournal?: () => void;
  /** Consecutive login days (shows the 🔥 streak chip). */
  streakDays?: number;
  /** Opens the health system readout + medicine cabinet. */
  onOpenHealth?: () => void;
  /** Upstairs only: settle under the blanket with a bowl of chocolate milk. */
  onOpenCozyRoom?: () => void;
  /** Galaxy Arcade: reopen the on-screen game list. */
  onOpenArcadeMenu?: () => void;
  /** Upstairs only: enter the Galaxy Arcade from the bedroom cabinet. */
  onOpenArcade?: () => void;
  health?: number;
  illnessId?: string | null;
  /** Leave the game and return to the title screen. */
  onPauseToTitle?: () => void;
  /** Jump straight into Happy & Dungeons from the overworld. */
  onOpenDungeons?: () => void;
}

interface TrickItem {
  action: DogAction;
  label: string;
  icon: string;
  energyCost: number;
  skillId?: string;
}

const ALL_TRICKS: TrickItem[] = [
  { action: "sit", label: "Sit & Stay", icon: "🐾", energyCost: 2 },
  { action: "bark", label: "Happy Bark", icon: "🐕", energyCost: 3 },
  { action: "roll", label: "Roll Over", icon: "🔄", energyCost: 6, skillId: "roll_over" },
  { action: "spin", label: "Spin Trick", icon: "💫", energyCost: 6, skillId: "tornado_spin" },
  { action: "dance", label: "Tap Dance", icon: "🕺", energyCost: 8, skillId: "tap_dance" },
  { action: "backflip", label: "Backflip", icon: "🤸", energyCost: 12, skillId: "aerial_backflip" },
  { action: "cuddle", label: "Cozy Cuddle", icon: "🧸", energyCost: 0, skillId: "cozy_cuddle" },
  { action: "zoomies", label: "Zoomies", icon: "⚡", energyCost: 10, skillId: "park_zoomies" },
  { action: "howl", label: "Heartfelt Awoo", icon: "🎶", energyCost: 4, skillId: "musical_howl" },
  { action: "handshake", label: "Give Paw", icon: "✋", energyCost: 4, skillId: "handshake_paw" },
  { action: "wave", label: "Wave Hello", icon: "👋", energyCost: 3 },
  { action: "beg", label: "Beg for Treats", icon: "🥺", energyCost: 4 },
  { action: "playdead", label: "Play Dead", icon: "💀", energyCost: 7 },
  { action: "yawn", label: "Big Yawn", icon: "😴", energyCost: 1 },
  { action: "rest", label: "Take Nap", icon: "💤", energyCost: -20 }, // restores energy
];

export const PetActionButtons: React.FC<PetActionButtonsProps> = ({
  stats,
  emotion,
  currentAction,
  timeOfDay,
  soundEnabled,
  followCamera,
  viewMode = "park",
  houseRoom = "living",
  editMode = false,
  onToggleEditMode,
  onActionClick,
  onFeedClick,
  onPlayFetch,
  onPetClick,
  onTrainClick,
  onOpenChat,
  onOpenMiniGames,
  onOpenCooking,
  onSwitchRoom,
  onOpenCustomizer,
  onToggleTimeOfDay,
  onToggleSound,
  onToggleCamera,
  onOpenSkillTree,
  onOpenSettings,
  onToggleViewMode,
  onOpenShop,
  onGoToBed,
  onToggleLamp,
  onTakeSnapshot,
  onOpenAlbum,
  albumCount = 0,
  onOpenHappyCollection,
  onOpenPhone,
  weather = "sunny",
  onCycleWeather,
  holiday = "none",
  onOpenPhotoMode,
  onOpenBreedJournal,
  streakDays = 1,
  onOpenHealth,
  onOpenCozyRoom,
  onOpenArcadeMenu,
  onOpenArcade,
  health = 100,
  illnessId = null,
  onPauseToTitle,
  onOpenDungeons,
}) => {
  const t = useT();
  const unlockedSet = new Set(stats.unlockedSkills || []);
  const pinnedBadge = stats.pinnedBadge ? getBadge(stats.pinnedBadge) : undefined;
  const isHouse = viewMode === "house";
  const isCity = viewMode === "city";
  const isArcade = viewMode === "arcade";
  const isCakeStore = viewMode === "cakestore";
  const isCafe = viewMode === "cafe";
  const isPlaygroundShop = viewMode === "playgroundshop";
  const isAway = isCity || isArcade || isCakeStore || isCafe || isPlaygroundShop; // away-from-home worlds
  const isKitchen = isHouse && houseRoom === "kitchen";
  const isHallway = isHouse && houseRoom === "hallway";
  const isBathroom = isHouse && houseRoom === "bathroom";
  const isBedroom = isHouse && houseRoom === "upstairs";
  const roomLabel = isCakeStore
    ? "🎂 " + t("Cake Store")
    : isCafe
    ? "☕ " + t("Café")
    : isPlaygroundShop
    ? "🛝 " + t("Shop")
    : isArcade
    ? "🌌 " + t("Galaxy Arcade")
    : isCity
    ? "🏙️ " + t("City Park")
    : !isHouse
    ? "🌳 " + t("Park")
    : houseRoom === "kitchen"
      ? "🍳 " + t("Kitchen")
      : houseRoom === "hallway"
        ? "🚪 " + t("Hallway")
        : houseRoom === "upstairs"
          ? "🛏️ " + t("Upstairs")
          : houseRoom === "bathroom"
            ? "🛁 " + t("Bathroom")
            : "🛋️ " + t("Living Room");

  // Mobile-friendly collapsible panels: little arrows hide/show each
  // control group (top, tricks, bottom). Tap ▼ to slide down, ▲ to bring up.
  const [topHidden, setTopHidden] = useState(false);
  const [tricksHidden, setTricksHidden] = useState(false);
  const [bottomHidden, setBottomHidden] = useState(false);

  const arrowBtn =
    "pointer-events-auto p-2 rounded-full bg-[#1f2937]/80 hover:bg-[#1f2937] text-white shadow-lg border border-white/20 transition-all active:scale-95 cursor-pointer min-w-[40px] min-h-[40px] flex items-center justify-center";

  return (
    <div
      className="absolute inset-0 pointer-events-none flex flex-col justify-between gap-2 p-3 sm:p-4 select-none"
      style={{ paddingTop: "max(0.75rem, env(safe-area-inset-top))", paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
    >
      {/* Top HUD: Vitality, Skills Level & Environment Settings */}
      {topHidden ? (
        <div className="flex justify-center pointer-events-auto">
          <button className={arrowBtn} onClick={() => setTopHidden(false)} aria-label={t("Show top controls")} title={t("Show stats & settings")}>
            <ChevronDown className="w-5 h-5" />
          </button>
        </div>
      ) : (
      <div className="flex items-start justify-between gap-2 pointer-events-auto">
        <div className="flex flex-col gap-1.5">
          <button className={`${arrowBtn} self-start !min-w-[32px] !min-h-[32px] !p-1.5`} onClick={() => setTopHidden(true)} aria-label={t("Hide top controls")} title={t("Hide stats (tap ▼ to bring back)")}>
            <ChevronUp className="w-4 h-4" />
          </button>
        {/* Left: Pet profile & status meters */}
        <div className="bg-[#F2E8CF]/95 backdrop-blur-md border border-[#386641]/20 rounded-3xl p-3 sm:p-3.5 shadow-xl shadow-[#386641]/10 flex items-center gap-3.5 max-w-sm sm:max-w-md text-[#386641]">
          {/* Avatar button */}
          <button
            onClick={() => onOpenSettings("pet")}
            title={t("Open Pet Styling & Settings")}
            className="relative group shrink-0 cursor-pointer"
          >
            <img
              src={dogAvatar}
              alt={stats.name}
              referrerPolicy="no-referrer"
              className="w-12 h-12 rounded-2xl object-cover border-2 border-[#BC4749] shadow-sm group-hover:scale-105 transition-transform"
            />
            <span className="absolute -bottom-1 -right-1 p-0.5 rounded-full bg-[#386641] text-[#F2E8CF] border border-white shadow-xs">
              <Settings className="w-3 h-3" />
            </span>
          </button>

          {/* Details & Bars */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 truncate">
                <h1 className="text-sm font-black text-[#386641] truncate">{stats.name}</h1>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#A7C957]/40 text-[#386641] border border-[#6A994E]/30">
                  {t("Lvl")} {stats.level}
                </span>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300">
                  {roomLabel}
                </span>
                {pinnedBadge && (
                  <span
                    title={t("Showcase badge: {name} — {description}", { name: pinnedBadge.name, description: pinnedBadge.description })}
                    className="text-[10px] font-black px-2 py-0.5 rounded-full bg-[#386641]/10 text-[#386641] border border-[#386641]/20 flex items-center gap-0.5 shrink-0"
                  >
                    <span>{pinnedBadge.icon}</span>
                    <span className="hidden sm:inline truncate max-w-[92px]">{pinnedBadge.name}</span>
                  </span>
                )}
              </div>
              <div className="mt-1 flex items-center gap-1.5">
                {streakDays >= 2 && (
                  <span
                    title={t("Daily Login Streak: {days} days in a row! Bonuses at 3, 7 and 30 days.", { days: streakDays })}
                    className="text-[10px] font-black px-2 py-0.5 rounded-full bg-orange-100 text-orange-800 border border-orange-300 flex items-center gap-0.5"
                  >
                    <Flame className="w-3 h-3 text-orange-500 fill-orange-400" /> {streakDays}d
                  </span>
                )}
                {illnessId === "cold" ? (
                  <span
                    title={t("has a cold — wants chocolate milk")}
                    className="text-[10px] font-black px-2 py-0.5 rounded-full border bg-sky-100 text-sky-800 border-sky-300"
                  >
                    🤧 {stats.name} {t("has a cold — wants chocolate milk")}
                  </span>
                ) : (
                  <span
                    title={t(getEmotionMeta(emotion).blurb)}
                    className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${getEmotionMeta(emotion).badge}`}
                  >
                    {getEmotionMeta(emotion).emoji} {stats.name} {t("feels")} {t(getEmotionMeta(emotion).label)}
                  </span>
                )}
              </div>

              {/* Coin Rewards / Shop */}
              <button
                id="hud-coins-button"
                onClick={onOpenShop || onOpenSkillTree}
                title={t("Click to open Shop & Bed Customizer")}
                className="flex items-center gap-1 text-xs font-black text-[#386641] bg-white hover:bg-amber-100 px-2.5 py-0.5 rounded-full border border-amber-300 shadow-xs shrink-0 cursor-pointer transition-colors"
              >
                <Coins className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                <span>{stats.coins}</span>
                <span className="text-[9px] text-amber-800 uppercase">{t("Coins")}</span>
              </button>
            </div>

            {/* Vitality Meters */}
            <div className="mt-2 grid grid-cols-4 gap-2">
              {/* Energy */}
              <div title={t("Energy: {n}%", { n: stats.energy })}>
                <div className="flex items-center justify-between text-[10px] font-bold text-[#386641]/90 mb-0.5">
                  <span className="flex items-center gap-0.5">
                    <Zap className="w-2.5 h-2.5 text-[#6A994E]" />
                    {t("Energy")}
                  </span>
                  <span>{stats.energy}%</span>
                </div>
                <div className="w-full h-1.5 bg-[#386641]/15 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#A7C957] transition-all duration-300"
                    style={{ width: `${Math.min(100, stats.energy)}%` }}
                  />
                </div>
              </div>

              {/* Happiness */}
              <div title={t("Happiness / Joy: {n}%", { n: stats.happiness })}>
                <div className="flex items-center justify-between text-[10px] font-bold text-[#386641]/90 mb-0.5">
                  <span className="flex items-center gap-0.5">
                    <Heart className="w-2.5 h-2.5 text-[#BC4749]" />
                    {t("Joy")}
                  </span>
                  <span>{stats.happiness}%</span>
                </div>
                <div className="w-full h-1.5 bg-[#386641]/15 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#6A994E] transition-all duration-300"
                    style={{ width: `${Math.min(100, stats.happiness)}%` }}
                  />
                </div>
              </div>

              {/* Hunger */}
              <div title={t("Hunger: {n}%", { n: stats.hunger })}>
                <div className="flex items-center justify-between text-[10px] font-bold text-[#386641]/90 mb-0.5">
                  <span className="flex items-center gap-0.5">
                    <Utensils className="w-2.5 h-2.5 text-[#BC4749]" />
                    {t("Hunger")}
                  </span>
                  <span>{stats.hunger}%</span>
                </div>
                <div className="w-full h-1.5 bg-[#386641]/15 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#BC4749] transition-all duration-300"
                    style={{ width: `${Math.min(100, stats.hunger)}%` }}
                  />
                </div>
              </div>

              {/* Health — the health system readout */}
              <button
                onClick={onOpenHealth}
                title={illnessId ? t("Health: {n}% — sick, tap for medicine", { n: Math.round(health) }) : t("Health: {n}%", { n: Math.round(health) })}
                className="text-left cursor-pointer transition-opacity hover:opacity-80 disabled:cursor-default"
                disabled={!onOpenHealth}
              >
                <div className="flex items-center justify-between text-[10px] font-bold text-[#386641]/90 mb-0.5">
                  <span className="flex items-center gap-0.5">
                    {illnessId ? (
                      <span className="leading-none animate-pulse">
                        {getIllness(illnessId)?.emoji}
                      </span>
                    ) : (
                      <Activity className="w-2.5 h-2.5 text-[#6A994E]" />
                    )}
                    {t("Health")}
                  </span>
                  <span>{Math.round(health)}%</span>
                </div>
                <div className="w-full h-1.5 bg-[#386641]/15 rounded-full overflow-hidden">
                  <div
                    className="h-full transition-all duration-300"
                    style={{
                      width: `${Math.max(0, Math.min(100, health))}%`,
                      backgroundColor: healthBandColor(health),
                    }}
                  />
                </div>
              </button>
            </div>
          </div>
        </div>
        </div>

        {/* Right: Environment & Audio Controls */}
        <div className="flex items-center justify-end flex-wrap gap-1.5 max-w-[46vw] sm:max-w-none bg-[#F2E8CF]/95 backdrop-blur-md border border-[#386641]/20 rounded-3xl p-1.5 shadow-xl shadow-[#386641]/10 text-[#386641]">
          {/* Shop button */}
          <button
            id="hud-shop-button"
            onClick={onOpenShop}
            title={t("Open House Shop: Bed Colors, Hats, Bowties, Toys")}
            className={`px-3 py-2 rounded-2xl font-black text-xs transition-all flex items-center gap-1.5 cursor-pointer shadow-sm ${
              isHouse
                ? "bg-gradient-to-r from-amber-500 to-yellow-500 text-white shadow-amber-500/30 scale-105"
                : "bg-white/80 hover:bg-white text-amber-900"
            }`}
          >
            <ShoppingBag className="w-4 h-4 text-amber-600 fill-amber-500" />
            <span>{t("Shop")}</span>
          </button>

          {/* Toggle House / Park Button */}
          {onToggleViewMode && (
            <button
              id="hud-toggle-viewmode-button"
              onClick={onToggleViewMode}
              title={isAway ? t("Head back home") : isHouse ? t("Exit to Outdoor Park Lawn") : t("Enter Dog House Room")}
              className="p-2.5 rounded-2xl bg-white/80 hover:bg-white text-[#386641] transition-colors cursor-pointer flex items-center gap-1 font-bold text-xs"
            >
              {isAway ? (
                <>
                  <Home className="w-4 h-4 text-amber-700" />
                  <span className="hidden sm:inline">{t("Go Home")}</span>
                </>
              ) : isHouse ? (
                <>
                  <Trees className="w-4 h-4 text-emerald-600" />
                  <span className="hidden sm:inline">{t("Park")}</span>
                </>
              ) : (
                <>
                  <Home className="w-4 h-4 text-amber-700" />
                  <span className="hidden sm:inline">{t("House")}</span>
                </>
              )}
            </button>
          )}

          {/* If inside house: Sleep in Bed Button */}
          {isHouse && onGoToBed && (
            <button
              id="hud-bed-sleep-button"
              onClick={onGoToBed}
              title={t("Put Dog to Sleep in Bed (Restores 100% Energy)")}
              className="p-2.5 rounded-2xl bg-indigo-50 hover:bg-indigo-100 text-indigo-800 transition-colors cursor-pointer flex items-center gap-1 font-bold text-xs"
            >
              <Bed className="w-4 h-4 text-indigo-600" />
              <span className="hidden sm:inline">{t("Sleep")}</span>
            </button>
          )}

          {/* If inside house: Ceiling Lamp Button */}
          {isHouse && onToggleLamp && (
            <button
              id="hud-lamp-toggle-button"
              onClick={onToggleLamp}
              title={t("Toggle Ceiling Lamp")}
              className="p-2.5 rounded-2xl hover:bg-white active:bg-[#F2E8CF] text-amber-600 transition-colors cursor-pointer"
            >
              <Lightbulb className="w-4 h-4" />
            </button>
          )}

          {/* Skill Tree Quick Button */}
          <button
            onClick={onOpenSkillTree}
            title={t("Canine Skill Tree")}
            className="p-2.5 rounded-2xl bg-white/80 hover:bg-white text-[#386641] transition-colors cursor-pointer flex items-center gap-1 font-bold text-xs"
          >
            <GraduationCap className="w-4 h-4 text-[#386641]" />
            <span className="hidden sm:inline">{t("Skills")}</span>
          </button>

          {/* Dynamic Weather Widget: icon reacts to weather + time of day +
              festive season (❄️ Christmas, 🎃 Halloween, 🇺🇸 July 4...) */}
          {onCycleWeather && (
            <WeatherWidget
              weather={weather}
              timeOfDay={timeOfDay}
              holiday={holiday}
              onCycleWeather={onCycleWeather}
            />
          )}

          {/* Time of day toggle */}
          <button
            onClick={onToggleTimeOfDay}
            title={t("Current: {time}. Click to change atmosphere", { time: t(timeOfDay === "day" ? "Day" : timeOfDay === "sunset" ? "Sunset" : "Night") })}
            className="p-2.5 rounded-2xl hover:bg-white active:bg-[#F2E8CF] text-[#386641] transition-colors cursor-pointer"
          >
            {timeOfDay === "day" ? (
              <Sun className="w-4 h-4 text-[#D4A373]" />
            ) : timeOfDay === "sunset" ? (
              <Sunset className="w-4 h-4 text-[#BC4749]" />
            ) : (
              <Moon className="w-4 h-4 text-[#386641]" />
            )}
          </button>

          {/* Audio toggle & volume controls */}
          <button
            onClick={onToggleSound}
            title={soundEnabled ? t("Mute All Audio (Click Settings for Volume Sliders)") : t("Unmute Audio")}
            className="p-2.5 rounded-2xl hover:bg-white active:bg-[#F2E8CF] text-[#386641] transition-colors cursor-pointer"
          >
            {soundEnabled ? (
              <Volume2 className="w-4 h-4 text-[#6A994E]" />
            ) : (
              <VolumeX className="w-4 h-4 text-[#386641]/40" />
            )}
          </button>

          {/* Settings & Volume Sliders Menu button */}
          <button
            onClick={() => onOpenSettings("audio")}
            title={t("Settings & Audio Volume Sliders")}
            className="p-2.5 rounded-2xl hover:bg-white active:bg-[#F2E8CF] text-[#386641] transition-colors cursor-pointer"
          >
            <Settings className="w-4 h-4" />
          </button>

          {/* Camera follow toggle */}
          <button
            onClick={onToggleCamera}
            title={followCamera ? t("Camera: Following Pet") : t("Camera: Free Orbit")}
            className={`p-2.5 rounded-2xl transition-colors cursor-pointer ${
              followCamera ? "bg-[#386641] text-[#F2E8CF]" : "hover:bg-white active:bg-[#F2E8CF] text-[#386641]"
            }`}
          >
            <Camera className="w-4 h-4" />
          </button>

          {/* Furniture edit mode toggle */}
          {onToggleEditMode && (
            <button
              onClick={onToggleEditMode}
              title={editMode ? t("Exit furniture edit mode") : t("Edit mode: move & rotate furniture")}
              className={`p-2.5 rounded-2xl transition-colors cursor-pointer ${
                editMode ? "bg-amber-500 text-white" : "hover:bg-white active:bg-[#F2E8CF] text-[#386641]"
              }`}
            >
              <Pencil className="w-4 h-4" />
            </button>
          )}

          {/* Memory Album: snap a photo anytime */}
          {onTakeSnapshot && (
            <button
              onClick={onTakeSnapshot}
              title={t("Take a snapshot of your dog right now!")}
              className="p-2.5 rounded-2xl bg-rose-50 hover:bg-rose-100 active:bg-rose-200 text-rose-700 transition-colors cursor-pointer"
            >
              <Aperture className="w-4 h-4" />
            </button>
          )}

          {/* PHOTO MODE: dedicated unobstructed viewfinder & pose director */}
          {onOpenPhotoMode && (
            <button
              onClick={onOpenPhotoMode}
              title={t("Photo Mode: hide the HUD, pose your dog, pick filters & snap a photo!")}
              className="px-3 py-2.5 rounded-2xl bg-gradient-to-r from-rose-500 to-violet-500 text-white font-black text-xs shadow-md flex items-center gap-1.5 cursor-pointer active:scale-95 transition-transform"
            >
              <Focus className="w-4 h-4" />
              <span className="hidden sm:inline">{t("Photo Mode")}</span>
            </button>
          )}

          {/* Breed Discovery Journal */}
          {onOpenBreedJournal && (
            <button
              onClick={onOpenBreedJournal}
              title={t("Breed Discovery Journal — trivia, origins & the Online Scoreboard")}
              className="p-2.5 rounded-2xl bg-white/80 hover:bg-white text-[#386641] transition-colors cursor-pointer"
            >
              <BookOpen className="w-4 h-4" />
            </button>
          )}

          {/* Memory Album gallery */}
          {onOpenAlbum && (
            <button
              onClick={onOpenAlbum}
              title={t("Open Memory Album ({n} photos)", { n: albumCount })}
              className="relative p-2.5 rounded-2xl bg-rose-50 hover:bg-rose-100 active:bg-rose-200 text-rose-700 transition-colors cursor-pointer"
            >
              <Images className="w-4 h-4" />
              {albumCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-black flex items-center justify-center border border-white">
                  {albumCount > 99 ? "99+" : albumCount}
                </span>
              )}
            </button>
          )}

          {/* Happy Collection — the card game: rip packs, 3D cards, duels & trading */}
          {onOpenHappyCollection && (
            <button
              onClick={onOpenHappyCollection}
              title={t("Happy Collection — collect 100 3D dog cards, rip open packs, battle friends and trade duplicates. Complete all 100 for 10,000 coins!")}
              className="p-2.5 rounded-2xl bg-gradient-to-br from-violet-500 to-fuchsia-500 text-white shadow-md hover:from-violet-600 hover:to-fuchsia-600 active:scale-95 transition cursor-pointer"
            >
              <Layers className="w-4 h-4" />
            </button>
          )}

          {/* Happy Fone: pull out the phone — Happy holds it up and watches the screen */}
          {onOpenPhone && (
            <button
              onClick={onOpenPhone}
              title={t("Happy Fone — pull out the phone and catch up with friends, photos & the journal!")}
              className="p-2.5 rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white shadow-md hover:from-sky-600 hover:to-indigo-700 active:scale-95 transition cursor-pointer"
            >
              <Smartphone className="w-4 h-4" />
            </button>
          )}

          {/* Happy & Dungeons — the adventure is reachable from the game too */}
          {onOpenDungeons && (
            <button
              onClick={onOpenDungeons}
              title={t("Open Happy & Dungeons — the island adventure")}
              className="px-3 py-2.5 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 text-white font-black text-xs shadow-md flex items-center gap-1.5 cursor-pointer active:scale-95 transition-transform"
            >
              <Swords className="w-4 h-4" />
              <span className="hidden sm:inline">{t("Dungeons")}</span>
            </button>
          )}

          {/* Pause: back to the title screen */}
          {onPauseToTitle && (
            <button
              onClick={onPauseToTitle}
              title={t("Pause & return to the title screen")}
              className="p-2.5 rounded-2xl bg-[#386641] hover:bg-[#2c5234] active:scale-95 text-[#F2E8CF] transition-colors cursor-pointer"
            >
              <Pause className="w-4 h-4 fill-current" />
            </button>
          )}
        </div>
      </div>
      )}

      {/* Multi-room House switcher: Living <-> Hallway <-> Kitchen */}
      {isHouse && onSwitchRoom && (
        <div className="pointer-events-auto self-start flex items-center gap-1.5 bg-[#1f2937]/85 backdrop-blur-md border border-white/15 rounded-full p-1.5 shadow-xl">
          <button
            onClick={() => onSwitchRoom("living")}
            title={t("Go to Living Room (toys, lamp)")}
            className={`px-3.5 py-1.5 rounded-full text-xs font-black transition-all cursor-pointer ${
              houseRoom === "living" ? "bg-[#F2E8CF] text-[#386641] shadow" : "text-white/80 hover:text-white hover:bg-white/10"
            }`}
          >
            🛋️ {t("Living Room")}
          </button>
          <button
            onClick={() => onSwitchRoom("hallway")}
            title={t("Go to Hallway (doors + stairs up)")}
            className={`px-3.5 py-1.5 rounded-full text-xs font-black transition-all cursor-pointer ${
              isHallway ? "bg-violet-500 text-white shadow" : "text-white/80 hover:text-white hover:bg-white/10"
            }`}
          >
            🚪 {t("Hallway")}
          </button>
          <button
            onClick={() => onSwitchRoom("kitchen")}
            title={t("Go to Kitchen (cooking pot)")}
            className={`px-3.5 py-1.5 rounded-full text-xs font-black transition-all cursor-pointer ${
              isKitchen ? "bg-orange-500 text-white shadow" : "text-white/80 hover:text-white hover:bg-white/10"
            }`}
          >
            🍳 {t("Kitchen")}
          </button>
          <button
            onClick={() => onSwitchRoom("bathroom")}
            title={t("Go to Bathroom (shower + bathtub)")}
            className={`px-3.5 py-1.5 rounded-full text-xs font-black transition-all cursor-pointer ${
              isBathroom ? "bg-sky-500 text-white shadow" : "text-white/80 hover:text-white hover:bg-white/10"
            }`}
          >
            🛁 {t("Bathroom")}
          </button>
          {onOpenCooking && (
            <button
              onClick={onOpenCooking}
              title={t("Open cooking pot to cook for {name}", { name: stats.name })}
              className="px-3.5 py-1.5 rounded-full text-xs font-black bg-amber-400 hover:bg-amber-300 text-amber-950 transition-all cursor-pointer shadow"
            >
              🍲 {t("Cook!")}
            </button>
          )}
        </div>
      )}

      {/* Floating Canine Tricks Panel (Right Side) — collapsible via little arrows */}
      {tricksHidden ? (
        <div className="self-end pointer-events-auto">
          <button className={arrowBtn} onClick={() => setTricksHidden(false)} aria-label={t("Show tricks")} title={t("Show tricks panel")}>
            <ChevronUp className="w-5 h-5" />
          </button>
        </div>
      ) : (
      <div className="self-end pointer-events-auto flex flex-col gap-1.5 max-h-[38vh] sm:max-h-[46vh] overflow-y-auto no-scrollbar py-1">
        <div className="flex items-center justify-between gap-2 px-2.5 py-1 bg-[#386641] text-[#F2E8CF] rounded-full self-end mb-1 shadow-sm">
          <button
            onClick={() => setTricksHidden(true)}
            aria-label={t("Hide tricks")}
            title={t("Hide tricks (tap ▲ to bring back)")}
            className="p-1 rounded-full hover:bg-white/15 transition cursor-pointer"
          >
            <ChevronDown className="w-3.5 h-3.5" />
          </button>
          <span className="text-[10px] font-black uppercase tracking-wider">{t("Tricks & Behavior")}</span>
          <button
            onClick={onOpenSkillTree}
            title={t("Unlock more tricks in Skill Tree")}
            className="text-[10px] underline hover:text-[#A7C957] cursor-pointer"
          >
            {t("Tree 🌳")}
          </button>
        </div>

        {ALL_TRICKS.map((trick) => {
          const isSkillUnlocked = !trick.skillId || unlockedSet.has(trick.skillId);
          const isActive = currentAction === trick.action;
          const isLowEnergy = trick.energyCost > 0 && stats.energy < trick.energyCost;

          if (!isSkillUnlocked) {
            // Locked trick button
            return (
              <button
                key={trick.action}
                onClick={onOpenSkillTree}
                title={t("Locked! Unlock in Skill Tree to teach {name} this trick.", { name: stats.name })}
                className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-2xl text-[11px] font-bold bg-[#e8dcb8]/60 hover:bg-[#e8dcb8] text-[#386641]/60 border border-[#386641]/15 backdrop-blur-xs transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-1.5">
                  <span className="text-sm opacity-60">{trick.icon}</span>
                  <span>{t(trick.label)}</span>
                </div>
                <Lock className="w-3 h-3 text-[#386641]/50" />
              </button>
            );
          }

          return (
            <button
              key={trick.action}
              onClick={() => onActionClick(trick.action)}
              disabled={isLowEnergy}
              title={
                isLowEnergy
                  ? t("Too tired for this trick! Feed a treat to restore energy.")
                  : trick.energyCost < 0
                  ? t("Restores +20% Energy")
                  : t("Cost: -{n}% Energy", { n: trick.energyCost })
              }
              className={`group flex items-center justify-between gap-2 px-3 py-2 rounded-2xl text-xs font-bold shadow-xs backdrop-blur-md border transition-all active:scale-95 cursor-pointer ${
                isActive
                  ? "bg-[#386641] text-white border-[#386641] shadow-[#386641]/30 scale-105"
                  : isLowEnergy
                  ? "bg-[#F2E8CF]/60 text-[#386641]/40 border-[#386641]/10 cursor-not-allowed opacity-60"
                  : "bg-white/90 hover:bg-white text-[#386641] border-[#386641]/15 shadow-[#386641]/5 hover:border-[#A7C957]"
              }`}
            >
              <div className="flex items-center gap-1.5">
                <span className="text-sm group-hover:scale-110 transition-transform">
                  {trick.icon}
                </span>
                <span className="whitespace-nowrap">{t(trick.label)}</span>
              </div>

              {trick.energyCost > 0 ? (
                <span className="text-[10px] text-[#6A994E] group-hover:text-[#386641]">
                  -{trick.energyCost}⚡
                </span>
              ) : trick.energyCost < 0 ? (
                <span className="text-[10px] text-[#A7C957] font-black">+⚡</span>
              ) : null}
            </button>
          );
        })}
      </div>
      )}

      {/* Park axe hint removed — trees are pure scenery now */}

      {/* Primary Action Buttons Bar (Feed, Play/Cook, Pet, Train, Dog Chat, Games/Sleep) */}
      {bottomHidden ? (
        <div className="pointer-events-auto w-full flex justify-center">
          <button className={arrowBtn} onClick={() => setBottomHidden(false)} aria-label={t("Show action bar")} title={t("Show action buttons")}>
            <ChevronUp className="w-5 h-5" />
          </button>
        </div>
      ) : (
      <div className="pointer-events-auto w-full max-w-4xl mx-auto">
        <div className="flex justify-center mb-1">
          <button
            onClick={() => setBottomHidden(true)}
            aria-label={t("Hide action bar")}
            title={t("Hide actions (tap ▲ to bring back)")}
            className="p-1.5 rounded-full bg-[#1f2937]/80 hover:bg-[#1f2937] text-white border border-white/20 shadow-lg transition-all active:scale-95 cursor-pointer"
          >
            <ChevronDown className="w-4 h-4" />
          </button>
        </div>
        <div className="bg-[#F2E8CF]/95 backdrop-blur-md border border-[#386641]/20 rounded-3xl p-2 sm:p-2.5 shadow-2xl shadow-[#386641]/20 grid grid-cols-4 sm:grid-cols-8 gap-1.5 sm:gap-2">
          {/* 1. Feed */}
          <button
            onClick={onFeedClick}
            title={t("Feed tasty treats to restore hunger and energy")}
            className="flex flex-col items-center justify-center gap-1 py-2.5 px-2 bg-white hover:bg-[#A7C957]/20 active:bg-white border border-[#386641]/15 rounded-2xl shadow-xs transition-all active:scale-95 group cursor-pointer"
          >
            <div className="w-8 h-8 rounded-xl bg-[#6A994E]/15 group-hover:bg-[#6A994E] text-[#386641] group-hover:text-[#F2E8CF] flex items-center justify-center transition-colors">
              <Utensils className="w-4 h-4" />
            </div>
            <span className="text-xs font-black text-[#386641]">{t("Feed")}</span>
            <span className="text-[9px] font-bold text-[#6A994E] -mt-0.5">{t("+Energy")}</span>
          </button>

          {/* 2. Play Fetch (Park) / Toy (Living) / Cook (Kitchen) / Games (City) */}
          {isAway ? (
            <button
              onClick={onOpenMiniGames}
              title={t("Mini-Games: Subway Pup Bone Rush, Paw Shuffle, Backyard Digger & more!")}
              className="flex flex-col items-center justify-center gap-1 py-2.5 px-2 bg-white hover:bg-[#A7C957]/20 active:bg-white border border-[#386641]/15 rounded-2xl shadow-xs transition-all active:scale-95 group cursor-pointer"
            >
              <div className="w-8 h-8 rounded-xl bg-[#A7C957]/30 group-hover:bg-[#386641] text-[#386641] group-hover:text-[#F2E8CF] flex items-center justify-center transition-colors">
                <Gamepad2 className="w-4 h-4" />
              </div>
              <span className="text-xs font-black text-[#386641]">{t("Games")}</span>
              <span className="text-[9px] font-bold text-[#386641]/70 -mt-0.5">{t("Mini-Games")}</span>
            </button>
          ) : !isHouse ? (
            <button
              onClick={onPlayFetch}
              title={t("Throw tennis ball across the 3D park for dog to retrieve")}
              className="flex flex-col items-center justify-center gap-1 py-2.5 px-2 bg-white hover:bg-[#A7C957]/20 active:bg-white border border-[#386641]/15 rounded-2xl shadow-xs transition-all active:scale-95 group cursor-pointer"
            >
              <div className="w-8 h-8 rounded-xl bg-[#A7C957]/30 group-hover:bg-[#386641] text-[#386641] group-hover:text-[#F2E8CF] flex items-center justify-center transition-colors text-base">
                🎾
              </div>
              <span className="text-xs font-black text-[#386641]">{t("Play Fetch")}</span>
              <span className="text-[9px] font-bold text-[#386641]/70 -mt-0.5">{t("+Fun & Coins")}</span>
            </button>
          ) : isKitchen ? (
            <button
              id="kitchen-cook-button"
              onClick={() => onOpenCooking?.()}
              title={t("Cook in the central pot for {name}", { name: stats.name })}
              className="flex flex-col items-center justify-center gap-1 py-2.5 px-2 bg-gradient-to-tr from-orange-600 to-amber-500 hover:from-orange-700 hover:to-amber-600 text-white border border-orange-400 rounded-2xl shadow-md transition-all active:scale-95 group cursor-pointer"
            >
              <div className="w-8 h-8 rounded-xl bg-white/25 text-white flex items-center justify-center transition-colors text-base">
                🍲
              </div>
              <span className="text-xs font-black text-white">{t("Cook")}</span>
              <span className="text-[9px] font-bold text-amber-100 -mt-0.5">{t("Pot Meal")}</span>
            </button>
          ) : (
            <button
              id="house-toy-button"
              onClick={() => onActionClick("eat")}
              title={t("Play and squeak the house toy on the rug")}
              className="flex flex-col items-center justify-center gap-1 py-2.5 px-2 bg-white hover:bg-amber-100 active:bg-white border border-amber-300 rounded-2xl shadow-xs transition-all active:scale-95 group cursor-pointer"
            >
              <div className="w-8 h-8 rounded-xl bg-amber-100 group-hover:bg-amber-500 text-amber-800 group-hover:text-white flex items-center justify-center transition-colors text-base">
                🦴
              </div>
              <span className="text-xs font-black text-[#386641]">{t("Toy")}</span>
              <span className="text-[9px] font-bold text-amber-700 -mt-0.5">{t("Squeak!")}</span>
            </button>
          )}

          {/* 3. Pet */}
          <button
            onClick={onPetClick}
            title={t("Pet and cuddle your dog to boost happiness and bond")}
            className="flex flex-col items-center justify-center gap-1 py-2.5 px-2 bg-white hover:bg-[#BC4749]/10 active:bg-white border border-[#386641]/15 rounded-2xl shadow-xs transition-all active:scale-95 group cursor-pointer"
          >
            <div className="w-8 h-8 rounded-xl bg-[#BC4749]/15 group-hover:bg-[#BC4749] text-[#BC4749] group-hover:text-white flex items-center justify-center transition-colors">
              <Heart className="w-4 h-4 fill-current group-hover:scale-110 transition-transform" />
            </div>
            <span className="text-xs font-black text-[#386641]">{t("Pet")}</span>
            <span className="text-[9px] font-bold text-[#BC4749] -mt-0.5">{t("+Joy")}</span>
          </button>

          {/* 4. Train */}
          <button
            onClick={onTrainClick}
            title={t("Train obedience tricks & spend in-game rewards in the Skill Tree")}
            className="flex flex-col items-center justify-center gap-1 py-2.5 px-2 bg-[#6A994E] hover:bg-[#58813f] active:bg-[#486b34] text-[#F2E8CF] border border-[#386641]/20 rounded-2xl shadow-md transition-all active:scale-95 group cursor-pointer"
          >
            <div className="w-8 h-8 rounded-xl bg-white/20 group-hover:bg-white/30 text-[#F2E8CF] flex items-center justify-center transition-colors">
              <GraduationCap className="w-4 h-4 text-[#F2E8CF]" />
            </div>
            <span className="text-xs font-black text-white">{t("Train")}</span>
            <span className="text-[9px] font-bold text-[#A7C957] -mt-0.5">{t("Skill Tree")}</span>
          </button>

          {/* 5. Dog Chat — named after YOUR dog (always visible) */}
          <button
            onClick={onOpenChat}
            title={t("Chat with {name} — Conversational Gemini Chatbot & Live Voice", { name: stats.name })}
            className="flex flex-col items-center justify-center gap-1 py-2.5 px-2 bg-[#386641] hover:bg-[#2c5234] active:bg-[#224028] text-[#F2E8CF] border border-[#386641] rounded-2xl shadow-md transition-all active:scale-95 group cursor-pointer relative overflow-hidden"
          >
            <div className="w-8 h-8 rounded-xl bg-[#A7C957]/30 text-[#F2E8CF] flex items-center justify-center transition-colors">
              <MessageCircle className="w-4 h-4 fill-current text-[#A7C957]" />
            </div>
            <span className="text-xs font-black text-[#F2E8CF] flex items-center gap-1 max-w-full">
              <span className="truncate max-w-[64px]">{stats.name}</span>
              <Mic className="w-3 h-3 text-[#A7C957] shrink-0" />
            </span>
            <span className="text-[9px] font-bold text-[#A7C957] -mt-0.5">{t("Chat 💬")}</span>
          </button>

          {/* 6. Bed Sleep (in House) or Mini-Games (in Park) */}
          {isHouse ? (
            isBedroom ? (
              /* Upstairs is his room: the arcade and the cozy blanket live here. */
              <>
                <button
                  id="house-bottom-arcade-button"
                  onClick={onOpenArcade}
                  title={t("Play in the Galaxy Arcade")}
                  className="flex flex-col items-center justify-center gap-1 py-2.5 px-2 bg-[#7c3aed] hover:bg-[#6d28d9] active:bg-[#5b21b6] text-white border border-[#a78bfa]/50 rounded-2xl shadow-md transition-all active:scale-95 group cursor-pointer"
                >
                  <div className="w-8 h-8 rounded-xl bg-white/20 group-hover:bg-white/30 text-white flex items-center justify-center transition-colors">
                    <Gamepad2 className="w-4 h-4" />
                  </div>
                  <span className="text-xs font-black text-white">{t("Arcade")}</span>
                  <span className="text-[9px] font-bold text-purple-200 -mt-0.5">{t("6 Games")}</span>
                </button>
                <button
                  id="house-bottom-cozy-button"
                  onClick={onOpenCozyRoom}
                  title={t("Curl up under the blanket with a bowl of chocolate milk")}
                  className="flex flex-col items-center justify-center gap-1 py-2.5 px-2 bg-purple-700 hover:bg-purple-800 text-white border border-purple-500 rounded-2xl shadow-md transition-all active:scale-95 group cursor-pointer"
                >
                  <div className="w-8 h-8 rounded-xl bg-white/20 group-hover:bg-white/30 text-white flex items-center justify-center transition-colors">
                    <Milk className="w-4 h-4" />
                  </div>
                  <span className="text-xs font-black text-white">{t("Cozy")}</span>
                  <span className="text-[9px] font-bold text-purple-200 -mt-0.5">{t("Chocolate Milk")}</span>
                </button>
              </>
            ) : (
              <button
                id="house-bottom-sleep-button"
                onClick={onGoToBed}
                title={t("Put dog to sleep in the bed for a fresh day with 100% energy")}
                className="flex flex-col items-center justify-center gap-1 py-2.5 px-2 bg-indigo-600 hover:bg-indigo-700 text-white border border-indigo-500 rounded-2xl shadow-md transition-all active:scale-95 group cursor-pointer"
              >
                <div className="w-8 h-8 rounded-xl bg-white/20 group-hover:bg-white/30 text-white flex items-center justify-center transition-colors">
                  <Bed className="w-4 h-4" />
                </div>
                <span className="text-xs font-black text-white">{t("Sleep")}</span>
                <span className="text-[9px] font-bold text-indigo-200 -mt-0.5">{t("Full Energy")}</span>
              </button>
            )
          ) : isArcade ? (
            /* In the Galaxy Arcade: reopen the always-available game list. */
            <button
              id="arcade-menu-button"
              onClick={onOpenArcadeMenu}
              title={t("Open the Galaxy Arcade game list")}
              className="flex flex-col items-center justify-center gap-1 py-2.5 px-2 bg-[#7c3aed] hover:bg-[#6d28d9] active:bg-[#5b21b6] text-white border border-[#a78bfa]/50 rounded-2xl shadow-md transition-all active:scale-95 group cursor-pointer"
            >
              <div className="w-8 h-8 rounded-xl bg-white/20 group-hover:bg-white/30 text-white flex items-center justify-center transition-colors">
                <Gamepad2 className="w-4 h-4" />
              </div>
              <span className="text-xs font-black text-white">{t("Games")}</span>
              <span className="text-[9px] font-bold text-purple-200 -mt-0.5">{t("Arcade List")}</span>
            </button>
          ) : (
            <button
              onClick={onOpenMiniGames}
              title={t("Agility Course, Treat Catch, and Fetch Challenges")}
              className="flex flex-col items-center justify-center gap-1 py-2.5 px-2 bg-[#A7C957] hover:bg-[#97b949] active:bg-[#86a63d] text-[#386641] border border-[#6A994E]/40 rounded-2xl shadow-xs transition-all active:scale-95 group cursor-pointer"
            >
              <div className="w-8 h-8 rounded-xl bg-white/40 group-hover:bg-white/60 text-[#386641] flex items-center justify-center transition-colors">
                <Gamepad2 className="w-4 h-4 text-[#386641]" />
              </div>
              <span className="text-xs font-black text-[#386641]">{t("Games")}</span>
              <span className="text-[9px] font-bold text-[#386641]/80 -mt-0.5">{t("Earn Coins")}</span>
            </button>
          )}
        </div>
      </div>
      )}
    </div>
  );
};
