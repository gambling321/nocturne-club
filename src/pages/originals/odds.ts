// Fair odds for the "originals" (Mines, Crash, Limbo, Keno, Glücksrad).
// Every game pays back about 97 % (Keno about 96 %) in the long run – like real online casinos,
// never more than the stake, never far less.
import { secureInt, shuffled } from "../../lib/random";

/** share of all stakes that comes back in the long run */
export const RETURN = 0.97;

/** uniform random number in [0, 1) */
export function secureUnit(): number {
  return secureInt(0, 0xffff_ffff) / 0x1_0000_0000;
}

const floor2 = (value: number) => Math.floor(value * 100 + 1e-9) / 100;

/* ---------- Crash & Limbo ---------- */

export const MAX_MULTIPLIER = 1_000_000;

/** result for Crash and Limbo: the chance to reach at least ×x is exactly 0.97 / x */
export function multiplierFromUnit(u: number): number {
  return Math.min(MAX_MULTIPLIER, Math.max(1, floor2(RETURN / (1 - u))));
}

export const rollMultiplier = () => multiplierFromUnit(secureUnit());

/** chance (0..1) that the result reaches the target */
export const reachChance = (target: number) => Math.min(1, RETURN / Math.max(1, target));

/** target that gives the wanted chance (0..1) */
export const targetForChance = (chance: number) => floor2(RETURN / chance);

/* ---------- Mines ---------- */

export const MINE_FIELDS = 25;
export const MINE_OPTIONS = [1, 3, 5, 10, 24] as const;

/** chance that all of the first `gems` opened fields are safe */
export function minesSurvival(mines: number, gems: number): number {
  let chance = 1;
  for (let i = 0; i < gems; i += 1) chance *= (MINE_FIELDS - mines - i) / (MINE_FIELDS - i);
  return chance;
}

/** value of the round after `gems` safe fields */
export function minesMultiplier(mines: number, gems: number): number {
  if (gems <= 0) return 1;
  return floor2(RETURN / minesSurvival(mines, gems));
}

/** chance that the next field is safe */
export const minesNextChance = (mines: number, gems: number) =>
  Math.max(0, (MINE_FIELDS - mines - gems) / (MINE_FIELDS - gems));

export function placeMines(count: number): Set<number> {
  return new Set(shuffled(Array.from({ length: MINE_FIELDS }, (_, i) => i)).slice(0, count));
}

/* ---------- Keno ---------- */

export const KENO_NUMBERS = 40;
export const KENO_DRAWN = 10;
export const KENO_MAX_PICKS = 10;
export type KenoRisk = "low" | "medium" | "high";

/** multiplier by hits, for 1..10 picked numbers */
export const KENO_TABLES: Record<KenoRisk, number[][]> = {
  low: [
    [0, 3.8],
    [0, 1.9, 4],
    [0, 1.2, 2.6, 5.5],
    [0, 0, 3.1, 6.6, 14],
    [0, 0, 1.9, 4.2, 9, 18],
    [0, 0, 1.4, 2.8, 5.8, 12, 25],
    [0, 0, 0, 3.2, 6.7, 14, 29, 62],
    [0, 0, 0, 2.1, 4.5, 9.5, 20, 42, 88],
    [0, 0, 0, 1.5, 3.2, 6.7, 14, 29, 62, 130],
    [0, 0, 0, 1.1, 2.4, 5, 10, 22, 46, 96, 200],
  ],
  medium: [
    [0, 3.8],
    [0, 1.7, 5.3],
    [0, 0, 5.5, 17],
    [0, 0, 2.6, 8.5, 25],
    [0, 0, 1.4, 4.2, 15, 250],
    [0, 0, 0, 4.2, 14, 43, 140],
    [0, 0, 0, 2.4, 7.7, 25, 80, 270],
    [0, 0, 0, 0, 7.3, 23, 75, 240, 800],
    [0, 0, 0, 0, 4, 14, 43, 140, 445, 1400],
    [0, 0, 0, 0, 2.6, 8.2, 26, 84, 270, 860, 2750],
  ],
  high: [
    [0, 3.8],
    [0, 0, 16.5],
    [0, 0, 4.7, 26],
    [0, 0, 0, 19, 95],
    [0, 0, 0, 6.7, 37, 200],
    [0, 0, 0, 0, 27, 140, 800],
    [0, 0, 0, 0, 11, 58, 320, 1750],
    [0, 0, 0, 0, 0, 45, 245, 1350, 7500],
    [0, 0, 0, 0, 0, 20, 105, 590, 3250, 17900],
    [0, 0, 0, 0, 0, 0, 90, 495, 2700, 14900, 80000],
  ],
};

export const kenoPays = (risk: KenoRisk, picks: number) => KENO_TABLES[risk][picks - 1] ?? [];

function choose(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  let result = 1;
  for (let i = 0; i < k; i += 1) result = (result * (n - i)) / (i + 1);
  return result;
}

/** exact chance to hit exactly `hits` of `picks` numbers */
export const kenoChance = (picks: number, hits: number) =>
  (choose(KENO_DRAWN, hits) * choose(KENO_NUMBERS - KENO_DRAWN, picks - hits)) / choose(KENO_NUMBERS, picks);

export function kenoReturn(risk: KenoRisk, picks: number): number {
  return kenoPays(risk, picks).reduce((sum, mult, hits) => sum + mult * kenoChance(picks, hits), 0);
}

export function drawKeno(): number[] {
  return shuffled(Array.from({ length: KENO_NUMBERS }, (_, i) => i + 1)).slice(0, KENO_DRAWN);
}

/* ---------- Glücksrad ---------- */

export type WheelRisk = "low" | "medium" | "high";

/** 20 equal fields per wheel, clockwise from the pointer */
export const WHEEL_LAYOUTS: Record<WheelRisk, number[]> = {
  low: [2, 0, 1.2, 1.2, 1.5, 0, 1.2, 1.2, 1.2, 0, 1.2, 1.2, 1.5, 0, 1.2, 1.2, 1.2, 0, 1.2, 1.2],
  medium: [4, 0, 1.5, 0, 1.8, 0, 2, 0, 1.5, 0, 1.8, 0, 1.5, 0, 2, 0, 1.8, 0, 1.5, 0],
  high: [19.4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
};

export const wheelReturn = (risk: WheelRisk) =>
  WHEEL_LAYOUTS[risk].reduce((sum, mult) => sum + mult, 0) / WHEEL_LAYOUTS[risk].length;

/** distinct multipliers with how many fields carry them */
export function wheelLegend(risk: WheelRisk): { mult: number; count: number }[] {
  const counts = new Map<number, number>();
  for (const mult of WHEEL_LAYOUTS[risk]) counts.set(mult, (counts.get(mult) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => a[0] - b[0]).map(([mult, count]) => ({ mult, count }));
}
