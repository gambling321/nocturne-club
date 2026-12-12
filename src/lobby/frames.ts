// Manifest types + runtime validator for public/frames/frames.json.
// Broken chapters are skipped (never throw). The progress -> frame mapping
// lives in ./engine/mapping.ts.

export type FrameRange = { from: number; to: number };
export type SpeedRange = FrameRange & { factor: number };
export type FrameSet = { path: string; pattern: string; count: number; width: number };
/** One chapter as a video (scroll film like Apple's pages). frames must equal the frame set's count. */
export type VideoFile = { src: string; frames: number; bytes: number };
export type ChapterVideo = { fps: number; desktop?: VideoFile; mobile?: VideoFile };
export type FrameChapter = {
  id: string;
  game: string;
  /** Game route ("/blackjack"). Empty for non-game chapters (intro, arrival). */
  route: string;
  title: string;
  caption: string;
  desktop: FrameSet;
  mobile: FrameSet;
  scrollVh: number;
  /** Crossfade into the next chapter in vh (default 45). 0 = hard cut, for continuous footage. */
  fadeVh: number;
  holds: FrameRange[];
  speed: SpeedRange[];
  captionIn: number;
  captionOut: number;
  /** Relative to BASE_URL. Defaults to the first desktop frame. */
  poster: string;
  /** Still for the game overview panel (relative to BASE_URL). Defaults to poster. */
  cover: string;
  /** Optional colour grading tint (CSS colour) laid over the canvas. */
  tint?: string;
  /** Optional focal point for cover cropping (0..1), default 0.5/0.5. */
  focusX: number;
  focusY: number;
  /** Optional videos of the same footage (preferred over single pictures when the browser can play them). */
  video?: ChapterVideo;
};
export type FramesManifest = { version: 1; chapters: FrameChapter[] };

const PATTERN = /%0([1-9])d/;
const COLOR = /^(#[0-9a-f]{3,8}|(rgb|rgba|hsl|hsla)\(\s*[-0-9.,%\s/a-z]+\))$/i;

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const num = (v: unknown): number | undefined => (typeof v === "number" && Number.isFinite(v) ? v : undefined);
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const str = (v: unknown): string | undefined => (typeof v === "string" ? v.trim() : undefined);

/** Only relative paths inside the site: no protocol, no "//", no "..". */
export function isSafeRelativePath(path: string): boolean {
  if (!path || path.length > 300) return false;
  if (/^[a-z][a-z0-9+.-]*:/i.test(path) || path.startsWith("/") || path.includes("\\")) return false;
  return !path.split("/").some((part) => part === "..");
}

export function validateFrameSet(value: unknown): FrameSet | undefined {
  if (!isObj(value)) return undefined;
  const path = str(value.path)?.replace(/\/+$/, "");
  const pattern = str(value.pattern);
  const count = num(value.count);
  const width = num(value.width) ?? 0;
  if (!path || !isSafeRelativePath(path) || !pattern || !PATTERN.test(pattern) || pattern.includes("/")) return undefined;
  if (count === undefined || !Number.isInteger(count) || count < 1 || count > 5000) return undefined;
  return { path, pattern, count, width: width > 0 ? width : 0 };
}

function videoFile(value: unknown, count: number): VideoFile | undefined {
  if (!isObj(value)) return undefined;
  const src = str(value.src);
  const frames = num(value.frames);
  const bytes = num(value.bytes) ?? 0;
  if (!src || !isSafeRelativePath(src) || !/\.mp4$/i.test(src)) return undefined;
  if (frames === undefined || frames !== count) return undefined; // same frames as the pictures, or indices would drift
  return { src, frames, bytes: bytes > 0 ? Math.round(bytes) : 0 };
}

export function validateVideo(value: unknown, desktop: FrameSet, mobile: FrameSet): ChapterVideo | undefined {
  if (!isObj(value)) return undefined;
  const fps = num(value.fps);
  if (fps === undefined || fps < 1 || fps > 120) return undefined;
  const d = videoFile(value.desktop, desktop.count);
  const m = videoFile(value.mobile, mobile.count);
  return d || m ? { fps, desktop: d, mobile: m } : undefined;
}

function ranges(value: unknown): FrameRange[] {
  if (!Array.isArray(value)) return [];
  const out: FrameRange[] = [];
  for (const item of value) {
    if (!isObj(item)) continue;
    const from = num(item.from), to = num(item.to);
    if (from === undefined || to === undefined) continue;
    const a = clamp(from, 0, 1), b = clamp(to, 0, 1);
    if (b > a) out.push({ from: a, to: b });
  }
  return out;
}

function speeds(value: unknown): SpeedRange[] {
  if (!Array.isArray(value)) return [];
  const out: SpeedRange[] = [];
  for (const item of value) {
    if (!isObj(item)) continue;
    const factor = num(item.factor);
    const [range] = ranges([item]);
    if (!range || factor === undefined || factor <= 0) continue;
    out.push({ ...range, factor: clamp(factor, 0.05, 20) });
  }
  return out;
}

/** Builds the URL of frame `index` (0-based; files are numbered from 1 like ffmpeg output). */
export function frameUrl(set: FrameSet, index: number, base = "/"): string {
  const file = set.pattern.replace(PATTERN, (_, digits: string) => String(index + 1).padStart(Number(digits), "0"));
  return `${base}${set.path}/${file}`;
}

export function validateChapter(value: unknown): FrameChapter | undefined {
  if (!isObj(value)) return undefined;
  const id = str(value.id);
  if (!id || !/^[a-z0-9][a-z0-9_-]{0,40}$/i.test(id)) return undefined;
  const desktopRaw = validateFrameSet(value.desktop);
  const mobileRaw = validateFrameSet(value.mobile);
  const desktop = desktopRaw ?? mobileRaw;
  const mobile = mobileRaw ?? desktopRaw;
  if (!desktop || !mobile) return undefined;
  const scrollVh = num(value.scrollVh);
  if (scrollVh === undefined || scrollVh <= 0) return undefined;
  const route = str(value.route) ?? "";
  if (route && !/^\/[a-z0-9-]*$/i.test(route)) return undefined;
  const title = str(value.title) || str(value.game) || "";
  let captionIn = clamp(num(value.captionIn) ?? 0.2, 0, 1);
  let captionOut = clamp(num(value.captionOut) ?? 0.8, 0, 1);
  if (captionOut <= captionIn) { captionIn = 0.2; captionOut = 0.8; }
  const posterRaw = str(value.poster);
  const poster = posterRaw && isSafeRelativePath(posterRaw) ? posterRaw : frameUrl(desktop, 0, "");
  const coverRaw = str(value.cover);
  const cover = coverRaw && isSafeRelativePath(coverRaw) ? coverRaw : poster;
  const tintRaw = str(value.tint);
  return {
    id,
    game: str(value.game) ?? "",
    route,
    title,
    caption: str(value.caption) ?? "",
    desktop,
    mobile,
    scrollVh: clamp(scrollVh, 40, 3000),
    fadeVh: clamp(num(value.fadeVh) ?? 45, 0, 300),
    holds: ranges(value.holds),
    speed: speeds(value.speed),
    captionIn,
    captionOut,
    poster,
    cover,
    tint: tintRaw && COLOR.test(tintRaw) ? tintRaw : undefined,
    focusX: clamp(num(value.focusX) ?? 0.5, 0, 1),
    focusY: clamp(num(value.focusY) ?? 0.5, 0, 1),
    video: validateVideo(value.video, desktop, mobile),
  };
}

/** Never throws. Invalid input -> manifest with zero chapters. Duplicate ids are skipped. */
export function validateManifest(value: unknown): FramesManifest {
  if (!isObj(value) || value.version !== 1 || !Array.isArray(value.chapters)) return { version: 1, chapters: [] };
  const seen = new Set<string>();
  const chapters: FrameChapter[] = [];
  for (const raw of value.chapters) {
    const chapter = validateChapter(raw);
    if (!chapter || seen.has(chapter.id)) continue;
    seen.add(chapter.id);
    chapters.push(chapter);
  }
  return { version: 1, chapters };
}

/**
 * Sliding memory window: `budget` consecutive indices around `center`, clamped to [0, count).
 */
export function memoryWindow(center: number, count: number, budget: number): { start: number; end: number } {
  const size = Math.max(0, Math.min(count, Math.floor(budget)));
  const start = Math.max(0, Math.min(count - size, Math.round(center - size / 2)));
  return { start, end: start + size };
}
