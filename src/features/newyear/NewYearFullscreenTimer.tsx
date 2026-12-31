import React, { useEffect, useState } from "react";
import { isNewYearCountdownActive } from "../seasonal/holidays";

const pad = (n: number) => String(n).padStart(2, "0");

const JOKES = [
  "Why did the dog sit in the shade? Because he didn't want to be a hot dog!",
  "What do you call a dog magician? A labracadabrador!",
  "Why don't dogs make good dancers? Because they have two left feet!",
  "What's a dog's favorite city? New Yorkie!",
  "Why did the puppy bring a ladder? To reach the high notes!",
  "What do you get if you cross a dog with a calculator? A friend you can count on!",
  "Why are dogs bad at hide and seek? Because they always wag their tails!",
  "What do you call a sleeping dinosaur? A dino-snore!",
  "Why did the cat join the band? Because it had perfect purr-cussion!",
  "What's a snowman's favorite snack? Ice Krispies!",
  "Why did the cookie go to the hospital? Because it felt crummy!",
  "What do you call a bear with no teeth? A gummy bear!",
  "Why don't eggs tell jokes? They'd crack up!",
  "What's orange and sounds like a parrot? A carrot!",
  "Why did the scarecrow win an award? He was outstanding in his field!",
  "What do you call a fish wearing a bowtie? Sofishticated!",
  "Why can't your nose be 12 inches long? Because then it'd be a foot!",
  "What do you call a fake noodle? An impasta!",
  "Why did the bicycle fall over? It was two-tired!",
  "What do you call cheese that isn't yours? Nacho cheese!",
  "Why did the picture go to jail? It was framed!",
  "What do you call a sleeping bull? A bulldozer!",
  "Why don't scientists trust atoms? They make up everything!",
  "What do you call a snowman with a six-pack? An abdominal snowman!",
  "Why did the golfer bring two pairs of pants? In case he got a hole in one!",
  "What do you call a dinosaur that sings? A Tyrannosaurus Rex!",
  "Why did the math book look sad? It had too many problems!",
  "What do you call a pig that does karate? A pork chop!",
  "Why did the teddy bear say no to dessert? Because it was stuffed!",
  "What do you call a cow with no legs? Ground beef!",
];

const SUGGESTIONS = [
  "Call a friend you haven't spoken to in a while.",
  "Write down three things you're grateful for.",
  "Start a small daily walk habit.",
  "Learn one new word every day.",
  "Drink a glass of water right now.",
  "Smile at a stranger today.",
  "Read one page of a book tonight.",
  "Tidy one small corner of your room.",
  "Take a photo of something beautiful.",
  "Compliment someone sincerely.",
  "Try a new food this week.",
  "Stretch for five minutes.",
  "Save a little money each week.",
  "Forgive someone (even yourself).",
  "Plant something green.",
  "Listen to a song that makes you happy.",
  "Write a kind note to a loved one.",
  "Take a deep breath and relax.",
  "Help someone with a small task.",
  "Sleep a little earlier tonight.",
  "Learn to say 'no' kindly.",
  "Spend time in nature.",
  "Try a new hobby for 10 minutes.",
  "Organize your digital photos.",
  "Cook a meal from scratch.",
  "Donate something you don't use.",
  "Practice saying thank you.",
  "Set one realistic goal for January.",
  "Call your family.",
  "Be kind to yourself today.",
];

const FESTIVE = [
  "Happy New Year!",
  "Feliz Año Nuevo!",
  "Bonne Année!",
  "Frohes Neues Jahr!",
  "Felice Anno Nuovo!",
  "Akemashite Omedetou!",
  "Gong Xi Fa Cai!",
  "S Novym Godom!",
  "Happy New Year with color and joy!",
  "Cheers to new beginnings!",
  "May your year sparkle and shine!",
  "New year, new adventures!",
  "Wishing you health and happiness!",
  "Let the fireworks begin!",
  "A fresh start awaits!",
  "Dream big this year!",
  "Make every day count!",
  "Peace, love and laughter!",
  "May all your wishes come true!",
  "Shine bright in the new year!",
  "Hope and joy to you!",
  "Celebrate the moment!",
  "New year, new you!",
  "Embrace the possibilities!",
  "Stay curious and kind!",
  "Make memories that last!",
  "Here's to a wonderful year!",
  "Let happiness guide you!",
  "Believe in yourself!",
  "Happy New Year, friend!",
];

export const NewYearFullscreenTimer: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const el = document.documentElement;
    if (el.requestFullscreen) void el.requestFullscreen().catch(() => {});
    return () => {
      if (document.fullscreenElement && document.exitFullscreen) void document.exitFullscreen().catch(() => {});
    };
  }, []);

  const date = new Date(now);
  const jan1ThisYear = new Date(date.getFullYear(), 0, 1).getTime();
  const justPassed = date.getMonth() === 0 && date.getDate() <= 3 && now >= jan1ThisYear;
  const target = justPassed ? jan1ThisYear : new Date(date.getFullYear() + 1, 0, 1).getTime();
  const remaining = Math.max(0, target - now);
  const totalSec = Math.floor(remaining / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  const year = new Date(target).getFullYear();

  // Rotate content every 30 minutes until New Year.
  const slot = Math.floor(now / (30 * 60 * 1000));
  const joke = JOKES[slot % JOKES.length];
  const suggestion = SUGGESTIONS[slot % SUGGESTIONS.length];
  const festive = FESTIVE[slot % FESTIVE.length];

  return (
    <div
      className="fixed inset-0 z-[95] flex flex-col items-center justify-center bg-black/85 backdrop-blur-md p-4"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full flex-col items-center justify-center rounded-3xl border-4 border-amber-300/60 bg-[#0f172a]/95 px-6 py-8 text-center shadow-2xl shadow-amber-500/30 backdrop-blur-md"
        onClick={(e) => e.stopPropagation()}
        style={{ resize: "both", overflow: "auto" }}
      >
        <p className="text-sm font-black uppercase tracking-[0.24em] text-amber-300 sm:text-base">
          🎆 {year} starts in
        </p>
        <p className="mt-4 flex items-center justify-center gap-2 text-[18vw] font-black tabular-nums text-white leading-none">
          <span>{days}</span>
          <span className="text-amber-300/50">:</span>
          <span>{pad(hours)}</span>
          <span className="text-amber-300/50">:</span>
          <span>{pad(minutes)}</span>
          <span className="text-amber-300/50">:</span>
          <span className="ny-tick">{pad(seconds)}</span>
        </p>
        <div className="mt-6 space-y-2">
          <p className="text-lg font-black text-amber-200">{festive}</p>
          <p className="text-sm text-sky-200">{joke}</p>
          <p className="text-xs text-emerald-200">Suggestion: {suggestion}</p>
        </div>
        <p className="mt-4 text-xs text-amber-200/80">Tap anywhere to close</p>
      </div>
    </div>
  );
};