// Pure math for the scroll engine: t -> frame progress, chapter layout, caption fades, damping.
import type { FrameRange, SpeedRange } from "../frames";

export const clamp01 = (v: number) => (v <= 0 ? 0 : v >= 1 ? 1 : v);
export const smoothstep = (v: number) => {
  const x = clamp01(v);
  return x * x * (3 - 2 * x);
};

export type FrameMap = (t: number) => number;

/**
 * Piecewise-linear, monotonic, continuous map t (0..1) -> frame progress (0..1).
 * - A hold is a flat segment (slope 0).
 * - A speed range with factor f has slope f relative to normal playback.
 *   Overlapping speed ranges multiply; a hold always wins.
 * The result is renormalised so that f(0) = 0 and f(1) = 1.
 * If everything is held (no slope left), it falls back to the identity.
 */
export function createFrameMap(holds: FrameRange[] = [], speed: SpeedRange[] = []): FrameMap {
  const validHolds = holds.filter((h) => Number.isFinite(h.from) && Number.isFinite(h.to) && h.to > h.from);
  const validSpeed = speed.filter((s) => Number.isFinite(s.from) && Number.isFinite(s.to) && s.to > s.from && Number.isFinite(s.factor) && s.factor > 0);
  const cuts = new Set<number>([0, 1]);
  for (const r of [...validHolds, ...validSpeed]) { cuts.add(clamp01(r.from)); cuts.add(clamp01(r.to)); }
  const xs = [...cuts].sort((a, b) => a - b);

  // Cumulative (unnormalised) value at each breakpoint.
  const ys: number[] = [0];
  for (let i = 1; i < xs.length; i++) {
    const a = xs[i - 1]!, b = xs[i]!, mid = (a + b) / 2;
    let slope = 1;
    if (validHolds.some((h) => mid > h.from && mid < h.to)) slope = 0;
    else for (const s of validSpeed) if (mid > s.from && mid < s.to) slope *= s.factor;
    ys.push(ys[i - 1]! + slope * (b - a));
  }
  const total = ys[ys.length - 1]!;
  if (!(total > 1e-9)) return (t) => clamp01(t);

  return (t: number) => {
    const x = clamp01(Number.isFinite(t) ? t : 0);
    if (x >= 1) return 1;
    let i = 1;
    while (i < xs.length - 1 && x > xs[i]!) i++;
    const a = xs[i - 1]!, b = xs[i]!;
    const y = ys[i - 1]! + (b > a ? ((x - a) / (b - a)) * (ys[i]! - ys[i - 1]!) : 0);
    return clamp01(y / total);
  };
}

export type ChapterLayout = {
  /** Start/end of each chapter in "scroll vh" units. */
  starts: number[];
  ends: number[];
  /** Crossfade length (vh) at the end of each chapter into the next one. */
  fades: number[];
  total: number;
};

/** `fadeVh`: one value for all chapters or one per chapter (0 = hard cut, for continuous footage). */
export function buildLayout(scrollVh: number[], fadeVh: number | number[] = 45): ChapterLayout {
  const starts: number[] = [], ends: number[] = [], fades: number[] = [];
  let pos = 0;
  scrollVh.forEach((vh, i) => {
    const len = Math.max(1, vh);
    starts.push(pos);
    pos += len;
    ends.push(pos);
    const fade = Math.max(0, Array.isArray(fadeVh) ? (fadeVh[i] ?? 45) : fadeVh);
    fades.push(i < scrollVh.length - 1 ? Math.min(fade, len * 0.25) : 0);
  });
  return { starts, ends, fades, total: pos };
}

export type Location = {
  index: number;
  /** Local scroll progress within the chapter (0..1, linear). */
  t: number;
  /** 0..1: how much of the next chapter's first frame is blended over this one. */
  blend: number;
};

export function locate(p: number, layout: ChapterLayout): Location {
  const n = layout.starts.length;
  if (n === 0) return { index: 0, t: 0, blend: 0 };
  const pos = clamp01(p) * layout.total;
  let index = 0;
  while (index < n - 1 && pos >= layout.ends[index]!) index++;
  const start = layout.starts[index]!, end = layout.ends[index]!, fade = layout.fades[index]!;
  const t = clamp01((pos - start) / Math.max(1e-9, end - start));
  const blend = fade > 0 && index < n - 1 ? smoothstep((pos - (end - fade)) / fade) : 0;
  return { index, t, blend };
}

/**
 * Caption opacity for local t. Ramp is a fraction of the chapter (fade width).
 * captionIn <= 0 means "already visible at the start", captionOut >= 1 "stays until the end".
 */
export function captionOpacity(t: number, captionIn: number, captionOut: number, ramp: number): number {
  if (captionOut <= captionIn) return 0;
  const r = Math.max(1e-4, ramp);
  const a = captionIn <= 0 ? 1 : clamp01((t - captionIn) / r);
  const b = captionOut >= 1 ? 1 : clamp01((captionOut - t) / r);
  return smoothstep(Math.min(a, b));
}

/** Frame-rate independent exponential damping: lerp `factor` per 1/60 s. */
export function damp(current: number, target: number, factor: number, dtSeconds: number): number {
  const k = 1 - Math.pow(1 - factor, Math.max(0, dtSeconds) * 60);
  return current + (target - current) * k;
}
