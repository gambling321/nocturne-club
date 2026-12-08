// Where things are on the rendered table images (public/tables/*.webp).
// tables.json is written by the Blender script blender_casino/scripts/render_tables.py:
// every point is [x, y] in percent of the image width / height.
import data from "./tables.json";

export type Pt = [number, number];
export type Box = [number, number, number, number]; // x, y, w, h in percent

type CardTableBase = { image: string; w: number; h: number; card: Pt; chip: number; shoe: Pt; discard: Pt; rack: Pt; dealer: Pt };

export type BlackjackLayout = CardTableBase & { seats: { angle: number; bet: Pt; cards: Pt }[] };
export type BaccaratLayout = CardTableBase & {
  seats: { angle: number; player: Pt; banker: Pt; tie: Pt }[];
  playerBox: Pt; bankerBox: Pt; center: Pt;
};
export type DragonTigerLayout = CardTableBase & {
  seats: { angle: number; dragon: Pt; tiger: Pt }[];
  dragonBox: Pt; tigerBox: Pt; center: Pt;
};
export type HiLoLayout = CardTableBase & {
  seats: { angle: number; higher: Pt; lower: Pt }[];
  slots: Pt[]; up: Pt; down: Pt;
};
export type RouletteLayout = {
  image: string; w: number; h: number; chip: number;
  numbers: Record<string, Pt>; cell: Pt; zero: Box;
  columns: Pt[]; dozens: Pt[]; dozenSize: Pt; outside: Pt[]; outsideSize: Pt;
  rotorBox: Box;
  wheel: { center: Pt; trackR: number; pocketR: number; rotorR: number; pockets: [number, number][] };
};
export type SlotsLayout = { image: string; w: number; h: number; window: Box; buttons: Pt[]; lever: Pt; crown: Pt };
export type CrapsLayout = { image: string; w: number; h: number; felt: [Pt, Pt]; center: Pt };
export type CoinLayout = { image: string; w: number; h: number; center: Pt; heads: Pt; tails: Pt };

const all = data as unknown as {
  blackjack: BlackjackLayout; baccarat: BaccaratLayout; dragontiger: DragonTigerLayout; hilo: HiLoLayout;
  roulette: RouletteLayout; slots: SlotsLayout; craps: CrapsLayout; coin: CoinLayout;
};

export const tables = all;

/** The seat in the middle of the arc is "your" seat. */
export function mySeat<T>(seats: T[]): T {
  return seats[Math.floor(seats.length / 2)]!;
}

/** The website draws cards and chips a bit larger than true scale so they stay readable. */
export const CARD_SCALE = 1.8;
export const CHIP_SCALE = 2.4;

export const imageUrl = (name: string, small = false) => `/tables/${name}${small ? "_sm" : ""}.webp`;
