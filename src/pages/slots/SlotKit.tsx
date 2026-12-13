// Small helpers shared by the slot screens.
import type { ResultKind } from "../../components/ResultBanner";
import { formatTokens } from "../../lib/format";
import { secureInt } from "../../lib/random";
import type { Pick } from "./machine";

/** crypto random for the real game */
export const cryptoPick: Pick = (n) => secureInt(0, n - 1);
/** cheap random for the blurred symbols while the reels spin (no influence on the result) */
export const visualPick: Pick = (n) => Math.floor(Math.random() * n);

/** tokens for a stake and a multiplier; rounds the multiplier first so 0.1 + 0.2 never loses a token */
export function payoutTokens(stake: number, multiplier: number): number {
  const m = Math.round(multiplier * 10000) / 10000;
  return Math.max(0, Math.floor(stake * m + 1e-9));
}

/** Honest wording: only a real gain is a win. Getting part of the stake back is called that,
 *  not celebrated (no "loss disguised as a win"). */
export function outcome(stake: number, payout: number): { kind: ResultKind; text: string; gain: boolean } {
  if (payout > stake) return { kind: "win", gain: true, text: `${formatTokens(payout)} TOKEN ausgezahlt (+${formatTokens(payout - stake)}).` };
  if (payout === stake) return { kind: "neutral", gain: false, text: "Einsatz zurück, kein Gewinn." };
  if (payout > 0) return { kind: "neutral", gain: false, text: `${formatTokens(payout)} von ${formatTokens(stake)} TOKEN zurück – unterm Strich −${formatTokens(stake - payout)}.` };
  return { kind: "loss", gain: false, text: "Kein Gewinn in dieser Runde." };
}

export const LINE_COLORS = ["#ffd66b", "#6ff0d2", "#ff8fb1", "#9fc4ff", "#c6a0ff", "#ffb36b", "#8cf58c", "#ff7a7a", "#7ae3ff", "#f5f08a"];

/** "1,5×" in German number format */
export function times(value: number) {
  return `${new Intl.NumberFormat("de-DE", { maximumFractionDigits: 2 }).format(value)}×`;
}

const FAST_KEY = "nc-slot-fast";
export function readFast(): boolean {
  try {
    return window.localStorage.getItem(FAST_KEY) === "1";
  } catch {
    return false;
  }
}
export function writeFast(on: boolean) {
  try {
    window.localStorage.setItem(FAST_KEY, on ? "1" : "0");
  } catch {
    /* private mode: not remembered */
  }
}
