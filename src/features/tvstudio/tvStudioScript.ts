import type { DogAction } from "../../types/pet";

/**
 * The Happy TV script. Two co-hosts (Biscuit & Waffles — the same dog model)
 * run a live update show: banter beats, poll questions the trainer answers,
 * and a SPECIFIC scripted response + unique 3D animation for every option.
 */

export type HostId = "biscuit" | "waffles";
export type HostSide = "left" | "right";

export interface ShowContext {
  dogName: string;
  level: number;
  coins: number;
  happiness: number;
  energy: number;
}

export interface ShowLine {
  host: HostId;
  text: string;
}

export interface ShowOption {
  /** Button label shown to the trainer. */
  label: string;
  icon: string;
  /** Which host answers — drives the spotlight + talk animation. */
  responder: HostId;
  /** Unique celebration animation for THIS option (never reused). */
  anim: DogAction;
  animDuration: number;
  /** The other host reacts — a different animation again. */
  coAnim: DogAction;
  coAnimDuration: number;
  /** One-liner the trainer sees echoed on the poll card after voting. */
  tally: string;
  /** The hosts' specific response lines. */
  response: ShowLine[];
}

export type ShowBeat =
  | { kind: "lines"; lines: ShowLine[] }
  | { kind: "question"; prompt: ShowLine; question: string; hint?: string; options: ShowOption[] };

export const HOST_NAMES: Record<HostId, string> = {
  biscuit: "Biscuit",
  waffles: "Waffles",
};

export const HOST_SIDE: Record<HostId, HostSide> = {
  biscuit: "left",
  waffles: "right",
};

const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];

/**
 * Builds the full episode for this trainer. Every run is slightly different:
 * the cold open, a couple of banter variants and personalised stats change
 * the show so it feels live rather than canned.
 */
export function buildEpisode(ctx: ShowContext): ShowBeat[] {
  const { dogName, level, coins, happiness, energy } = ctx;
  const beats: ShowBeat[] = [];

  // ---- 1. Cold open -------------------------------------------------------
  beats.push({
    kind: "lines",
    lines: [
      {
        host: "biscuit",
        text: pick([
          "Good evening, Happy City! You're watching HAPPY TV — the Update Show, LIVE from Studio One!",
          "Hello Happy City! It's HAPPY TV — the one and only Update Show — and we are LIVE!",
        ]),
      },
      {
        host: "waffles",
        text: pick([
          "That's right, and I'm Waffles — alongside my co-anchor Biscuit. Same collar energy, different dog!",
          "And I'm Waffles, reporting live next to Biscuit. Two anchors, one model, zero chill.",
        ]),
      },
      {
        host: "biscuit",
        text: `A brand-new HAPPY update just landed — and tonight we break down EVERYTHING in it.`,
      },
      {
        host: "waffles",
        text: `Plus we've got YOU in the studio audience! Word is ${dogName} hit level ${level} and keeps the whole town talking. Great dog, great trainer!`,
      },
    ],
  });

  // ---- 2. The update rundown ---------------------------------------------
  beats.push({
    kind: "lines",
    lines: [
      { host: "biscuit", text: "First up — the headline story: Happy & Dungeons! Two whole islands to explore, and the Bone King is NOT happy about it." },
      { host: "waffles", text: "Two islands! Biscuit, I tried the first one and got thoroughly boned. Terrifying. Lovely." },
      { host: "biscuit", text: "Also new: a Christmas tree in the park and a 25-door Advent calendar — one surprise behind every door, all the way to Christmas Day." },
      { host: "waffles", text: `And can we talk about the morning paper? ${dogName} now delivers Happy News in his mouth. Front page, every day.` },
      { host: "biscuit", text: "New tricks, new outfits, and TWO new minigames in the arcade. Your paws won't know what to do." },
    ],
  });

  // ---- 3. Poll: what do YOU think is better? ------------------------------
  beats.push({
    kind: "question",
    prompt: {
      host: "waffles",
      text: "Okay, time for the people's verdict. We've been arguing all week — trainer, settle it for us!",
    },
    question: "What do you think is better?",
    hint: "Your vote goes straight on air 📺",
    options: [
      {
        label: "The Dungeons!",
        icon: "🏰",
        responder: "biscuit",
        anim: "dance",
        animDuration: 3.2,
        coAnim: "bark",
        coAnimDuration: 1.2,
        tally: "Dungeons take the studio!",
        response: [
          { host: "biscuit", text: "A person of BOLD choices! The dungeons deserve it — two islands, treasure, and a Bone King with main-character energy." },
          { host: "waffles", text: `${dogName} is already down there somewhere, level ${level} and unbothered. Respect.`, },
        ],
      },
      {
        label: "The Advent calendar!",
        icon: "🎄",
        responder: "waffles",
        anim: "jump",
        animDuration: 2.4,
        coAnim: "wave",
        coAnimDuration: 2.6,
        tally: "Team Advent calendar!",
        response: [
          { host: "waffles", text: "YES! Twenty-five doors, twenty-five surprises! It's the most cosy thing in this whole update." },
          { host: "biscuit", text: "Waffles is doing a little on-air victory hop. Nobody asked him to. That's commitment." },
        ],
      },
      {
        label: "The Racing Island!",
        icon: "🏎️",
        responder: "biscuit",
        anim: "spin",
        animDuration: 2.6,
        coAnim: "bark",
        coAnimDuration: 1.2,
        tally: "Full throttle it is!",
        response: [
          { host: "biscuit", text: "VROOOM! The Racing Island! Tickets cost 500 coins but watching the race cars drift is worth every single one." },
          { host: "waffles", text: `With ${coins} coins in the piggy bank, I think SOMEONE in this audience is ready to buy a ticket. No names. 🐾`, },
        ],
      },
    ],
  });

  // ---- 4. "How are YOU doing?" --------------------------------------------
  beats.push({
    kind: "question",
    prompt: {
      host: "biscuit",
      text: "Now the part we ALL look forward to — audience check-in. How are YOU doing tonight?",
    },
    question: "How is it going out there?",
    hint: "The hosts are listening 🎙️",
    options: [
      {
        label: "Super pumped!",
        icon: "🤩",
        responder: "biscuit",
        anim: "zoomies",
        animDuration: 2.8,
        coAnim: "dance",
        coAnimDuration: 3.0,
        tally: "Zoomies reported on air!",
        response: [
          { host: "biscuit", text: "I can FEEL the energy from the studio! Look at both of us — full zoomies protocol activated!" },
          { host: "waffles", text: `That's the good stuff. ${dogName} would be proud — and honestly, so are we.`, },
        ],
      },
      {
        label: "A little sleepy…",
        icon: "😴",
        responder: "waffles",
        anim: "yawn",
        animDuration: 2.6,
        coAnim: "cuddle",
        coAnimDuration: 3.0,
        tally: "Cozy mode: approved",
        response: [
          { host: "waffles", text: "*yawn* Oh no, you've got the yawns too! Okay, official Happy TV advice: blanket, snack, and one very good dog." },
          { host: "biscuit", text: `Speaking of good dogs — go give ${dogName} a cuddle. Happiness is at ${Math.round(happiness)}% and climbing. Trust us.`, },
        ],
      },
      {
        label: "Very hungry!",
        icon: "🍖",
        responder: "biscuit",
        anim: "beg",
        animDuration: 3.0,
        coAnim: "eat",
        coAnimDuration: 2.6,
        tally: "Treat budget: unlocked",
        response: [
          { host: "biscuit", text: "*begs on air* Is it snack o'clock already? It's snack o'clock. It's ALWAYS snack o'clock." },
          { host: "waffles", text: `Treats are in the tray and ${coins} coins say you can afford the good ones. Feed a dog, feed your soul.`, },
        ],
      },
    ],
  });

  // ---- 5. Poll: what should Happy try next? --------------------------------
  beats.push({
    kind: "question",
    prompt: {
      host: "waffles",
      text: "Last poll of the night — and it goes straight to the update team. What should Happy try next?",
    },
    question: "What should Happy do next?",
    hint: "The studio votes with you 🗳️",
    options: [
      {
        label: "A backflip showcase!",
        icon: "🤸",
        responder: "biscuit",
        anim: "backflip",
        animDuration: 2.2,
        coAnim: "jump",
        coAnimDuration: 2.0,
        tally: "Backflips it is!",
        response: [
          { host: "biscuit", text: "AERIALS EVERYWHERE! *attempts a nervous studio backflip* …okay, back to the desk. Five more minutes, please." },
          { host: "waffles", text: "The update team is taking notes. You heard it here first, folks: BACKFLIPS.", },
        ],
      },
      {
        label: "A wardrobe makeover!",
        icon: "🎩",
        responder: "waffles",
        anim: "spin",
        animDuration: 2.6,
        coAnim: "handshake",
        coAnimDuration: 2.8,
        tally: "Fashion week: Happy City",
        response: [
          { host: "waffles", text: "Finally, someone with taste! Sweater, cape, sunglasses — the Boutique Row has NEVER been busier." },
          { host: "biscuit", text: "I'm wearing the top hat tonight, so I supported this vote 100%. Objectively the best accessory in the game." },
        ],
      },
      {
        label: "An endless game of fetch!",
        icon: "🎾",
        responder: "biscuit",
        anim: "run",
        animDuration: 3.0,
        coAnim: "bark",
        coAnimDuration: 1.2,
        tally: "Fetch: all night long",
        response: [
          { host: "biscuit", text: "THROW IT! *sprints the length of the studio* …the ball came back on its own, which honestly is the real magic." },
          { host: "waffles", text: "Every dog, every night. It never gets old. Ask the Ball. Oh wait — the Ball doesn't talk. We do. HAPPY TV!", },
        ],
      },
    ],
  });

  // ---- 6. Sign-off ---------------------------------------------------------
  beats.push({
    kind: "lines",
    lines: [
      { host: "biscuit", text: "And that's the whole update, Happy City! What did you think? Tell the park dogs — they love gossip." },
      { host: "waffles", text: "Huge thanks to our studio audience of ONE legendary trainer. You were fantastic." },
      { host: "biscuit", text: "Keep the coins clinking, the tail wagging, and the update installed." },
      { host: "waffles", text: "From all of us at HAPPY TV — bye from Biscuit…" },
      { host: "biscuit", text: "…and bye from Waffles! GOOD NIGHT, HAPPY CITY! 🐾", },
    ],
  });

  return beats;
}