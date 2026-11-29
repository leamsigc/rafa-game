import type { DayJournal } from "../journal/dayJournal";
import type { HolidayId } from "../../types/pet";

/** A tiny in-world newspaper. Copy is generated from the trainer's own save. */

export interface HappyArticle {
  id: string;
  section: string;
  emoji: string;
  headline: string;
  body: string;
}

export interface NewsContext {
  dogName: string;
  level: number;
  coins: number;
  holiday: HolidayId;
  streakDays: number;
  badges: number;
  bestDungeonFloor: number;
  adventOpened: number;
  today: DayJournal | null;
}

type TFn = (text: string, vars?: Record<string, string | number>) => string;

export function makeHeadlines(ctx: NewsContext, t: TFn): HappyArticle[] {
  const articles: HappyArticle[] = [];
  const name = ctx.dogName;

  articles.push({
    id: "front",
    section: "FRONT PAGE",
    emoji: "🐾",
    headline: t("{name} reaches level {level}!", { name, level: ctx.level }),
    body:
      ctx.level >= 10
        ? t("The whole park turned out to cheer as {name} hit level {level}. Bruno the clerk called it \"a truly goodest achievement.\"", { name, level: ctx.level })
        : t("{name} is climbing the ranks fast. Keep training, treating and exploring to unlock the next milestone!", { name }),
  });

  if (ctx.holiday !== "none") {
    const festive: Record<string, string> = {
      christmas: t("Christmas is here! The town Christmas tree is lit and the Advent calendar is handing out daily surprises."),
      halloween: t("Trick-or-treat season has begun. Pumpkins glow along the park path and Happy has a brand-new witch hat."),
      july4: t("The city is red, white and blue. Even the cooking cauldron is wearing a flag today!"),
      valentines: t("Love is in the air — extra cuddles reported all across the park."),
      newyear: t("A brand-new year begins. Same good dog, bigger adventures."),
    };
    articles.push({
      id: "holiday",
      section: "SEASONAL",
      emoji: "🎉",
      headline: t("Festive fun across Happy City"),
      body: festive[ctx.holiday] || t("Something special is happening in town!"),
    });
  }

  if (ctx.bestDungeonFloor > 0) {
    articles.push({
      id: "dungeon",
      section: "ADVENTURE",
      emoji: "🏰",
      headline: t("{name} braved the dungeons", { name }),
      body: t("A local hero made it to floor {floor} of Happy & Dungeons. The Bone King is said to be watching...", { floor: ctx.bestDungeonFloor }),
    });
  }

  if (ctx.adventOpened > 0) {
    articles.push({
      id: "advent",
      section: "COUNTDOWN",
      emoji: "🎁",
      headline: t("{opened} of 24 doors opened", { opened: ctx.adventOpened }),
      body: t("{name} has been checking the Advent calendar every day. Every door hides coins, XP or a tasty treat!", { name }),
    });
  }

  articles.push({
    id: "streak",
    section: "COMMUNITY",
    emoji: "📅",
    headline: t("{days}-day visiting streak!", { days: ctx.streakDays }),
    body: t("{name} has shown up for their trainer {days} day(s) in a row. The park dogs are calling it \"very good behaviour.\"", { name, days: ctx.streakDays }),
  });

  const today = ctx.today;
  if (today) {
    const c = today.counts || {};
    const bits = [
      c.feeds > 0 ? t("{n} meal(s)", { n: c.feeds }) : "",
      c.miniGames > 0 ? t("{n} game(s)", { n: c.miniGames }) : "",
      c.trainingSessions > 0 ? t("{n} training session(s)", { n: c.trainingSessions }) : "",
      c.fetches > 0 ? t("{n} fetch(es)", { n: c.fetches }) : "",
    ].filter(Boolean);
    articles.push({
      id: "today",
      section: "TODAY IN THE PARK",
      emoji: "📸",
      headline: bits.length ? t("A busy day: {list}", { list: bits.join(", ") }) : t("A quiet, cosy day in the park"),
      body: bits.length
        ? t("{name} kept everyone on their paws. The mayor says the whole town is talking about it.", { name })
        : t("Even slow days are good days when you spend them together. {name} took a long nap by the fire.", { name }),
    });
  }

  if (ctx.badges > 0) {
    articles.push({
      id: "badges",
      section: "ACHIEVEMENTS",
      emoji: "🏅",
      headline: t("{badges} shiny badge(s) on display", { badges: ctx.badges }),
      body: t("{name}'s badge case is the envy of the dog park. Each one was earned the hard way — with tail wags.", { name }),
    });
  }

  articles.push({
    id: "market",
    section: "TOWN NOTES",
    emoji: "🪙",
    headline: t("{coins} coins in the piggy bank", { coins: ctx.coins.toLocaleString() }),
    body: t("The Boutique reports a rush on scarves and sunglasses. The Tool Store can't keep enough bones on the shelf."),
  });

  return articles;
}
