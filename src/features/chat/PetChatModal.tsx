import React, { useState, useEffect, useRef } from "react";
import {
  Send,
  Sparkles,
  X,
  Volume2,
  VolumeX,
  MessageSquare,
  Heart,
  Mic,
  MicOff,
  Radio,
  Play,
  BookOpen,
} from "lucide-react";
import { ChatMessage, DogAction, HolidayId, PetStats } from "../../types/pet";
import { deriveEmotion, getEmotionMeta } from "../emotions/emotion";
import { getHolidayMeta } from "../seasonal/holidays";
import { matchSecretCode } from "../secret/secretCodes";
import { logDayEvent } from "../journal/dayJournal";
import { sound } from "../../utils/audio";
import dogAvatar from "../../assets/images/dog_avatar_1788547305164.jpg";
import {
  GeminiLiveSession,
  playPcmAudioChunk,
  resetAudioSchedule,
} from "../../utils/geminiLiveVoice";
import { VoiceJournal } from "./VoiceJournal";
import { useT } from "../i18n/I18nContext";
import type { LanguageId } from "../i18n/i18n";
import {
  getCommunityButtonLabel,
  getCommunityCaption,
  getCommunityGreeting,
  getCommunityInvite,
  getCommunityLink,
} from "../community/community";

interface PetChatModalProps {
  petStats: PetStats;
  holiday?: HolidayId;
  language?: LanguageId;
  onSecretCodeFound?: (codeId: string) => void;
  onClose: () => void;
  onTriggerDogAction: (action: DogAction) => void;
}

const QUICK_PROMPTS = [
  "I love you so much! ❤️",
  "Who's the best boy? 🏆",
  "Sit and stay! 🐾",
  "Can you do a backflip? 🤸",
  "Let's cuddle up! 🧸",
  "Sing a happy howl! 🎶",
  "Roll over for belly rubs! 🔄",
  "Do a tap dance! 🕺",
  "Do you want a steak treat? 🥩",
  "Let's play fetch! 🎾",
  "How are you feeling right now? 🐶",
];

export const PetChatModal: React.FC<PetChatModalProps> = ({
  petStats,
  holiday = "none" as HolidayId,
  language = "en-US" as LanguageId,
  onSecretCodeFound,
  onClose,
  onTriggerDogAction,
}) => {
  const t = useT();
  const [activeTab, setActiveTab] = useState<"chat" | "live" | "journal">("chat");
  const holidayMeta = getHolidayMeta(holiday);
  const communityLink = getCommunityLink(language);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "initial",
      sender: "dog",
      text:
        (holidayMeta?.chatGreeting ? t(holidayMeta.chatGreeting) : getCommunityGreeting(language, petStats.name)).replace(
          "{name}",
          petStats.name
        ),
      timestamp: Date.now(),
    },
    {
      id: "community",
      sender: "dog",
      text: getCommunityInvite(language),
      timestamp: Date.now() + 1,
    },
  ]);
  const [inputText, setInputText] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [speechEnabled, setSpeechEnabled] = useState<boolean>(true);

  // Gemini Live Voice State
  const [isLiveActive, setIsLiveActive] = useState<boolean>(false);
  const [liveStatusText, setLiveStatusText] = useState<string>(() => t("Ready to talk"));
  const [isDogSpeaking, setIsDogSpeaking] = useState<boolean>(false);

  const liveSessionRef = useRef<GeminiLiveSession | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const emotionMeta = getEmotionMeta(
    deriveEmotion({
      energy: petStats.energy,
      happiness: petStats.happiness,
      hunger: petStats.hunger,
      lastInteractionAt: petStats.lastInteractionAt ?? Date.now(),
      isSleeping: false,
    })
  );

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  // Clean up Live Session on unmount
  useEffect(() => {
    return () => {
      if (liveSessionRef.current) {
        liveSessionRef.current.stop();
        liveSessionRef.current = null;
      }
      resetAudioSchedule();
    };
  }, []);

  const speakWithGeminiVoice = async (text: string) => {
    if (!speechEnabled) {
      sound.playSoftWoof();
      return;
    }

    try {
      // Call Gemini TTS endpoint
      const res = await fetch("/api/pet/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, language }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data.audio) {
          playPcmAudioChunk(data.audio);
          return;
        }
      }
    } catch (e) {
      console.warn("Gemini TTS fetch error, fallback to browser synthesis:", e);
    }

    // Fallback: friendly male dog voice (low pitch + happy barks)
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        sound.speakDogVoice(text);
        return;
      } catch {
        // ignore
      }
    }

    sound.playSoftWoof();
  };

  const handleSendMessage = async (userPrompt?: string) => {
    const textToSend = (userPrompt || inputText).trim();
    if (!textToSend || isLoading) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      sender: "user",
      text: textToSend,
      timestamp: Date.now(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputText("");
    setIsLoading(true);
    logDayEvent("chatMessages", "Chatted with the pup");

    // ---- SECRET CODES (exact, case-sensitive easter eggs) ----
    const secret = matchSecretCode(textToSend);
    if (secret) {
      const dogMsg: ChatMessage = {
        id: `dog-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        sender: "dog",
        text: secret.dogMessage,
        timestamp: Date.now(),
      };
      setMessages((prev) => [...prev, dogMsg]);
      speakWithGeminiVoice(secret.dogMessage);
      logDayEvent("secretCodes", `Found secret code: ${secret.title}`);
      setIsLoading(false);
      if (onSecretCodeFound) onSecretCodeFound(secret.id);
      return;
    }

    try {
      const response = await fetch("/api/pet/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: textToSend,
          language,
          petState: {
            name: petStats.name,
            energy: petStats.energy,
            happiness: petStats.happiness,
            hunger: petStats.hunger,
            breed: petStats.breed,
            trickProgress: petStats.trickProgress || {},
            emotion: emotionMeta.emotion,
            holiday,
          },
          history: messages.slice(-6).map((m) => ({
            role: m.sender,
            text: m.text,
          })),
        }),
      });

      if (!response.ok) {
        throw new Error("Chat request failed");
      }

      const data = await response.json();
      const reply = data.reply || t("*Happy bark and tail wag* Woof!");
      const detectedAction = data.detectedAction as DogAction | null;

      const dogMsg: ChatMessage = {
        id: `dog-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        sender: "dog",
        text: reply,
        timestamp: Date.now(),
        actionTriggered: detectedAction || undefined,
      };

      setMessages((prev) => [...prev, dogMsg]);
      speakWithGeminiVoice(reply);

      // Trigger 3D dog action in real-time
      if (detectedAction) {
        onTriggerDogAction(detectedAction);
      } else {
        sound.playSoftWoof();
      }
    } catch (err) {
      console.error("Dog chat error:", err);
      const fallbackMsg: ChatMessage = {
        id: `dog-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        sender: "dog",
        text: t("*Tilts head and lets out a soft joyful woof* Woof! I always love hearing your voice, best friend!"),
        timestamp: Date.now(),
      };
      setMessages((prev) => [...prev, fallbackMsg]);
      sound.playSoftWoof();
    } finally {
      setIsLoading(false);
    }
  };

  // Toggle Gemini Live Voice Session
  const toggleGeminiLive = async () => {
    if (isLiveActive) {
      liveSessionRef.current?.stop();
      liveSessionRef.current = null;
      setIsLiveActive(false);
      setLiveStatusText(t("Live conversation paused"));
      setIsDogSpeaking(false);
    } else {
      setLiveStatusText(t("Connecting to live voice..."));
      const session = new GeminiLiveSession();

      session.onStatusChange = (active) => {
        setIsLiveActive(active);
        if (active) {
          setLiveStatusText(
            t("Listening... Say \"{name} sit\", \"Who's a good boy\", or \"Dance!\"", { name: petStats.name })
          );
        }
      };

      session.onAudioReceived = () => {
        setIsDogSpeaking(true);
        setLiveStatusText(t("{name} is speaking!", { name: petStats.name }));
        setTimeout(() => setIsDogSpeaking(false), 2000);
      };

      session.onTextReceived = (text) => {
        // Detect action in live speech
        const lower = text.toLowerCase();
        if (lower.includes("sit")) onTriggerDogAction("sit");
        else if (lower.includes("stay") || lower.includes("statue") || lower.includes("freeze")) onTriggerDogAction("stay");
        else if (lower.includes("roll")) onTriggerDogAction("roll");
        else if (lower.includes("dance")) onTriggerDogAction("dance");
        else if (lower.includes("backflip")) onTriggerDogAction("backflip");
        else if (lower.includes("cuddle")) onTriggerDogAction("cuddle");
        else if (lower.includes("spin")) onTriggerDogAction("spin");
        else if (lower.includes("zoom")) onTriggerDogAction("zoomies");
        else if (lower.includes("howl") || lower.includes("awoo")) onTriggerDogAction("howl");
        else if (lower.includes("paw") || lower.includes("shake")) onTriggerDogAction("handshake");
        else if (lower.includes("wave") || lower.includes("hello")) onTriggerDogAction("wave");
        else if (lower.includes("beg") || lower.includes("please")) onTriggerDogAction("beg");
        else if (lower.includes("dead") || lower.includes("flop")) onTriggerDogAction("playdead");
        else if (lower.includes("yawn") || lower.includes("sleepy")) onTriggerDogAction("yawn");
      };

      session.onError = () => {
        setLiveStatusText(t("Live voice ready via audio fallback."));
      };

      const success = await session.start();
      if (success) {
        liveSessionRef.current = session;
        setIsLiveActive(true);
      } else {
        setLiveStatusText(t("Microphone access needed for live streaming."));
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-2 sm:p-4 animate-in fade-in duration-150">
      <div className="relative w-full max-w-lg bg-[#F2E8CF] border border-[#386641]/20 rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden text-[#386641] flex flex-col h-[88vh] max-h-[660px]">
        {/* Chat Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#386641]/20 bg-[#386641] text-[#F2E8CF]">
          <div className="flex items-center gap-3">
            <div className="relative">
              <img
                src={dogAvatar}
                alt={petStats.name}
                referrerPolicy="no-referrer"
                className="w-11 h-11 rounded-full object-cover border-2 border-[#A7C957] shadow-sm"
              />
              <span className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-[#A7C957] border-2 border-[#386641] rounded-full" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-black text-white leading-none">
                  {t("{name} Chat", { name: petStats.name })}
                </h3>
                <span className="text-[10px] uppercase font-black tracking-wider px-2 py-0.5 rounded-full bg-[#A7C957] text-[#386641]">
                  {petStats.name}
                </span>
              </div>
              <p className="text-xs text-[#F2E8CF]/80 mt-0.5">
                {t("{emoji} Feeling {emotion} • Energy {energy}% • {joy}% Joy", {
                  emoji: emotionMeta.emoji,
                  emotion: t(emotionMeta.label),
                  energy: petStats.energy,
                  joy: petStats.happiness,
                })}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setSpeechEnabled(!speechEnabled)}
              title={speechEnabled ? t("Mute Voice") : t("Enable Voice")}
              className="p-2 rounded-xl hover:bg-[#2c5234] text-[#F2E8CF] transition-colors cursor-pointer"
            >
              {speechEnabled ? (
                <Volume2 className="w-4 h-4 text-[#A7C957]" />
              ) : (
                <VolumeX className="w-4 h-4 text-[#F2E8CF]/50" />
              )}
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-xl hover:bg-[#2c5234] text-[#F2E8CF] transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Mode Selector (Live Voice Mode vs Text Chat) */}
        <div className="bg-[#e8dcb8] px-4 py-2 border-b border-[#386641]/15 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab("chat")}
              className={`px-3 py-1 rounded-full text-xs font-black transition-all cursor-pointer ${
                activeTab === "chat"
                  ? "bg-[#386641] text-[#F2E8CF] shadow-xs"
                  : "bg-white/80 hover:bg-white text-[#386641]"
              }`}
            >
              {t("Chat & Commands")}
            </button>
            <button
              onClick={() => {
                setActiveTab("live");
                if (!isLiveActive) toggleGeminiLive();
              }}
              className={`px-3 py-1 rounded-full text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer ${
                activeTab === "live"
                  ? "bg-[#BC4749] text-white shadow-xs"
                  : "bg-white/80 hover:bg-white text-[#386641]"
              }`}
            >
              <Radio className="w-3 h-3 animate-pulse" />
              <span>{t("{name} Voice", { name: petStats.name })}</span>
            </button>
            <button
              onClick={() => setActiveTab("journal")}
              className={`px-3 py-1 rounded-full text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer ${
                activeTab === "journal"
                  ? "bg-[#6A994E] text-white shadow-xs"
                  : "bg-white/80 hover:bg-white text-[#386641]"
              }`}
              title={t("{name} summarizes your day & reads it aloud", { name: petStats.name })}
            >
              <BookOpen className="w-3 h-3" />
              <span>{t("Voice Journal 🎙️")}</span>
            </button>
          </div>

          {activeTab === "live" && (
            <span className="text-[11px] font-bold text-[#386641] flex items-center gap-1">
              <span
                className={`w-2 h-2 rounded-full ${
                  isLiveActive ? "bg-[#6A994E] animate-ping" : "bg-[#BC4749]"
                }`}
              />
              {isLiveActive ? t("Live Connected") : t("Off")}
            </span>
          )}
        </div>

        {/* LIVE VOICE MODE VIEW */}
        {activeTab === "live" ? (
          <div className="flex-1 flex flex-col items-center justify-between p-6 bg-[#F2E8CF]/80 text-center">
            <div className="max-w-xs space-y-2 mt-4">
              <div className="relative mx-auto w-24 h-24">
                {/* Glowing audio waveform ring */}
                {isLiveActive && (
                  <div className="absolute inset-0 rounded-full border-4 border-[#A7C957] animate-ping opacity-40 pointer-events-none" />
                )}
                {isDogSpeaking && (
                  <div className="absolute -inset-2 rounded-full border-4 border-[#BC4749] animate-pulse opacity-60 pointer-events-none" />
                )}
                <img
                  src={dogAvatar}
                  alt={petStats.name}
                  referrerPolicy="no-referrer"
                  className="w-24 h-24 rounded-full object-cover border-4 border-[#386641] shadow-xl relative z-10"
                />
              </div>

              <h3 className="text-base font-black text-[#386641]">{t("Talk with {name}", { name: petStats.name })}</h3>
              <p className="text-xs font-medium text-[#386641]/80 leading-relaxed">
                {liveStatusText}
              </p>
            </div>

            {/* Audio Wave Visualizer Simulation */}
            <div className="flex items-center justify-center gap-1.5 h-12 my-4">
              {[40, 65, 90, 45, 80, 100, 70, 50, 85, 60, 40].map((h, i) => (
                <div
                  key={i}
                  className={`w-1.5 rounded-full transition-all duration-150 ${
                    isLiveActive
                      ? isDogSpeaking
                        ? "bg-[#BC4749]"
                        : "bg-[#386641]"
                      : "bg-[#386641]/20"
                  }`}
                  style={{
                    height: isLiveActive ? `${Math.max(12, (h * (isDogSpeaking ? 1 : 0.6)) / 2.2)}px` : "8px",
                  }}
                />
              ))}
            </div>

            {/* Interactive Voice Controls */}
            <div className="w-full space-y-3">
              <button
                onClick={toggleGeminiLive}
                className={`w-full py-3.5 px-4 rounded-2xl font-black text-sm shadow-md flex items-center justify-center gap-2 transition-all active:scale-98 cursor-pointer ${
                  isLiveActive
                    ? "bg-[#BC4749] hover:bg-[#a63a3c] text-white"
                    : "bg-[#386641] hover:bg-[#2c5234] text-[#F2E8CF]"
                }`}
              >
                {isLiveActive ? (
                  <>
                    <MicOff className="w-5 h-5" />
                    <span>{t("Mute Microphone & Pause Live")}</span>
                  </>
                ) : (
                  <>
                    <Mic className="w-5 h-5" />
                    <span>{t("Start Talking with {name}", { name: petStats.name })}</span>
                  </>
                )}
              </button>

              <div className="text-[11px] text-[#386641]/70 font-semibold">
                {t("Try saying: \"Sit down\", \"Roll over\", \"Do a tap dance\", or \"Good boy!\"")}
              </div>
            </div>
          </div>
        ) : activeTab === "journal" ? (
          /* VOICE JOURNAL — the dog's daily audio recap */
          <VoiceJournal petStats={petStats} holiday={holiday} language={language} />
        ) : (
          /* TEXT & COMMANDS STREAM */
          <>
            {/* Happy's community channel — press to join */}
            <a
              href={communityLink}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => {
                e.preventDefault();
                window.open(communityLink, "_blank", "noopener,noreferrer");
              }}
              className="flex items-center gap-3 px-4 py-2.5 bg-[#128C7E] hover:bg-[#0f7a6d] text-white transition-colors cursor-pointer"
            >
              <span className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center text-lg shrink-0">
                💬
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-xs font-black leading-tight">
                  {getCommunityButtonLabel(language)}
                </span>
                <span className="block text-[10px] text-white/80 font-medium">
                  {getCommunityCaption(language)}
                </span>
              </span>
              <span className="text-[10px] font-black bg-white/15 px-2 py-1 rounded-full shrink-0">
                {language.toLowerCase().startsWith("de") ? "DE" : "EN"}
              </span>
            </a>
            <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-[#F2E8CF]/60">
              {messages.map((m) => {
                const isDog = m.sender === "dog";
                return (
                  <div
                    key={m.id}
                    className={`flex gap-2.5 ${isDog ? "justify-start" : "justify-end"}`}
                  >
                    {isDog && (
                      <img
                        src={dogAvatar}
                        alt={petStats.name}
                        referrerPolicy="no-referrer"
                        className="w-8 h-8 rounded-full object-cover border border-[#BC4749] shrink-0 self-end mb-1"
                      />
                    )}

                    <div
                      className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed shadow-xs ${
                        isDog
                          ? "bg-white text-[#386641] border border-[#386641]/15 rounded-tl-xs"
                          : "bg-[#386641] text-[#F2E8CF] font-medium rounded-tr-xs"
                      }`}
                    >
                      {/* Highlight canine stage actions italicized */}
                      {isDog ? (
                        <div>
                          {m.text.split(/(\*[^*]+\*)/g).map((segment, idx) => {
                            if (segment.startsWith("*") && segment.endsWith("*")) {
                              return (
                                <span
                                  key={`${m.id}-action-${idx}`}
                                  className="italic text-[#6A994E] block my-0.5 text-xs font-serif"
                                >
                                  {segment}
                                </span>
                              );
                            }
                            const clean = segment.replace(/\[ACTION:[^\]]+\]/g, "");
                            // Make any channel URLs tappable inside the bubble.
                            const parts = clean.split(/(https?:\/\/[^\s]+)/g);
                            return (
                              <span key={`${m.id}-text-${idx}`} className="whitespace-pre-line">
                                {parts.map((part, pi) =>
                                  /^https?:\/\//.test(part) ? (
                                    <a
                                      key={`${m.id}-link-${idx}-${pi}`}
                                      href={part}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      onClick={(e) => {
                                        e.preventDefault();
                                        window.open(part, "_blank", "noopener,noreferrer");
                                      }}
                                      className="inline-flex items-center gap-1 font-bold text-[#128C7E] underline decoration-dotted break-all cursor-pointer"
                                    >
                                      {part}
                                    </a>
                                  ) : (
                                    <React.Fragment key={`${m.id}-frag-${idx}-${pi}`}>{part}</React.Fragment>
                                  )
                                )}
                              </span>
                            );
                          })}
                          {m.actionTriggered && (
                            <div className="flex items-center gap-1 text-[11px] font-bold text-[#386641] bg-[#A7C957]/40 border border-[#6A994E]/40 px-2 py-0.5 rounded-full mt-1.5 w-fit">
                              <Sparkles className="w-3 h-3 text-[#386641]" />
                              {t("Triggered: {action}", { action: m.actionTriggered.toUpperCase() })}
                            </div>
                          )}
                        </div>
                      ) : (
                        <span>{m.text}</span>
                      )}
                    </div>
                  </div>
                );
              })}

              {isLoading && (
                <div className="flex gap-2.5 justify-start items-center">
                  <img
                    src={dogAvatar}
                    alt={petStats.name}
                    referrerPolicy="no-referrer"
                    className="w-8 h-8 rounded-full object-cover border border-[#BC4749] shrink-0"
                  />
                  <div className="bg-white border border-[#386641]/15 rounded-2xl rounded-tl-xs px-3.5 py-2 text-xs text-[#386641] flex items-center gap-2 shadow-xs">
                    <span className="font-semibold">{t("{name} is perking ears...", { name: petStats.name })}</span>
                    <span className="flex gap-1">
                      <span
                        className="w-1.5 h-1.5 bg-[#6A994E] rounded-full animate-bounce"
                        style={{ animationDelay: "0ms" }}
                      />
                      <span
                        className="w-1.5 h-1.5 bg-[#6A994E] rounded-full animate-bounce"
                        style={{ animationDelay: "150ms" }}
                      />
                      <span
                        className="w-1.5 h-1.5 bg-[#6A994E] rounded-full animate-bounce"
                        style={{ animationDelay: "300ms" }}
                      />
                    </span>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Quick Suggestion Chips (Affectionate Phrases & Commands) */}
            <div className="px-4 py-2 bg-[#F2E8CF] border-t border-[#386641]/15 flex gap-2 overflow-x-auto no-scrollbar">
              {QUICK_PROMPTS.map((prompt, i) => (
                <button
                  key={`quick-prompt-${i}-${prompt}`}
                  onClick={() => handleSendMessage(t(prompt))}
                  disabled={isLoading}
                  className="text-xs shrink-0 px-3 py-1.5 bg-white hover:bg-[#F2E8CF] active:bg-[#e8dcb8] text-[#386641] rounded-full border border-[#386641]/20 font-bold transition-colors shadow-xs cursor-pointer"
                >
                  {t(prompt)}
                </button>
              ))}
            </div>

            {/* Input Bar */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage();
              }}
              className="p-3 bg-[#F2E8CF] border-t border-[#386641]/15 flex items-center gap-2"
            >
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder={t('Talk to {name}... (e.g. "Sit down", "I love you!")', { name: petStats.name })}
                disabled={isLoading}
                className="flex-1 bg-white border border-[#386641]/25 rounded-xl px-4 py-2.5 text-sm text-[#386641] placeholder-[#386641]/50 focus:outline-none focus:border-[#386641] focus:ring-1 focus:ring-[#386641] transition-colors"
              />
              <button
                type="submit"
                disabled={!inputText.trim() || isLoading}
                className={`p-2.5 rounded-xl font-bold flex items-center justify-center transition-all ${
                  inputText.trim() && !isLoading
                    ? "bg-[#386641] hover:bg-[#2c5234] text-[#F2E8CF] shadow-md cursor-pointer active:scale-95"
                    : "bg-[#386641]/20 text-[#386641]/40 cursor-not-allowed"
                }`}
              >
                <Send className="w-5 h-5" />
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
};
