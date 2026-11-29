/** Compact QR trade payloads shared between two devices. */

export const TRADE_CODE_PREFIX = "HAPPY1.";

export interface TradeOfferPayload {
  v: 1;
  t: "offer";
  /** Card offered by the sender. */
  c: number;
  /** Optional card the sender would like back. */
  w: number | null;
  /** Trade nonce — the return code must echo it. */
  n: string;
  /** Sender's dog name. */
  s: string;
  ts: number;
}

export interface TradeReturnPayload {
  v: 1;
  t: "return";
  /** Card sent back by the friend (0 = accepting a gift). */
  c: number;
  /** Echo of the offer nonce. */
  n: string;
  /** Friend's dog name. */
  s: string;
  ts: number;
}

export type TradePayload = TradeOfferPayload | TradeReturnPayload;

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(value: string): string {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(padded.padEnd(Math.ceil(padded.length / 4) * 4, "="));
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export function encodeTradeCode(payload: TradePayload): string {
  return TRADE_CODE_PREFIX + toBase64Url(JSON.stringify(payload));
}

function isCardId(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 100;
}

export function decodeTradeCode(input: string): TradePayload | null {
  const trimmed = input.trim();
  if (!trimmed.startsWith(TRADE_CODE_PREFIX)) return null;
  const body = trimmed.slice(TRADE_CODE_PREFIX.length);
  if (!/^[A-Za-z0-9_-]+$/.test(body)) return null;
  try {
    const parsed = JSON.parse(fromBase64Url(body)) as Record<string, unknown>;
    if (parsed.v !== 1 || (parsed.t !== "offer" && parsed.t !== "return")) return null;
    if (!isCardId(parsed.c)) return null;
    if (typeof parsed.n !== "string" || parsed.n.length < 6) return null;
    if (typeof parsed.s !== "string") return null;

    if (parsed.t === "offer") {
      const wantId = isCardId(parsed.w) && parsed.w > 0 ? parsed.w : null;
      return {
        v: 1,
        t: "offer",
        c: parsed.c,
        w: wantId,
        n: parsed.n,
        s: parsed.s.slice(0, 24),
        ts: Number(parsed.ts) || 0,
      };
    }
    if (parsed.c <= 0) {
      // A return code may be a pure gift (c = 0).
      if (parsed.c !== 0) return null;
    }
    return {
      v: 1,
      t: "return",
      c: parsed.c,
      n: parsed.n,
      s: parsed.s.slice(0, 24),
      ts: Number(parsed.ts) || 0,
    };
  } catch {
    return null;
  }
}
