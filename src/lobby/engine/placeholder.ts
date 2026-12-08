// Placeholder mode: a built-in manifest + procedurally drawn frames (dev or ?placeholder=1).
// Frames are drawn lazily on an offscreen canvas at low resolution and cached by the FrameStore.
import type { FrameChapter, FramesManifest } from "../frames";
import type { Drawable } from "./loader";

const COUNT = 240;
const set = (id: string) => ({ path: `placeholder/${id}`, pattern: "%04d", count: COUNT, width: 800 });

type Spec = Pick<FrameChapter, "id" | "game" | "route" | "title" | "caption" | "scrollVh" | "holds" | "speed" | "captionIn" | "captionOut"> & { tint?: string };

const specs: Spec[] = [
  { id: "intro", game: "", route: "", title: "Ein Abend im Club", caption: "Warmes Licht, dunkles Holz, leise Gespräche. Nimm dir Zeit.", scrollVh: 220, holds: [{ from: 0, to: 0.08 }], speed: [], captionIn: 0, captionOut: 0.62, tint: "rgba(120, 72, 32, 0.55)" },
  { id: "blackjack", game: "Blackjack", route: "/blackjack", title: "Blackjack", caption: "Ein Spiel aus Ruhe und Timing.", scrollVh: 560, holds: [{ from: 0, to: 0.12 }, { from: 0.92, to: 1 }], speed: [{ from: 0.35, to: 0.7, factor: 0.5 }], captionIn: 0.16, captionOut: 0.8, tint: "rgba(30, 92, 60, 0.5)" },
  { id: "roulette", game: "Roulette", route: "/roulette", title: "Roulette", caption: "Messing, dunkles Holz und der Moment vor dem Fall der Kugel.", scrollVh: 320, holds: [{ from: 0, to: 0.06 }], speed: [], captionIn: 0.2, captionOut: 0.78, tint: "rgba(110, 40, 28, 0.5)" },
  { id: "slots", game: "Slots", route: "/slots", title: "Slots", caption: "Drei Walzen in einem polierten Gehäuse.", scrollVh: 300, holds: [], speed: [], captionIn: 0.2, captionOut: 0.78, tint: "rgba(150, 110, 40, 0.5)" },
  { id: "dice", game: "Dice", route: "/dice", title: "Dice", caption: "Elfenbein auf Filz. Ein Wurf, eine klare Chance.", scrollVh: 260, holds: [], speed: [], captionIn: 0.2, captionOut: 0.78, tint: "rgba(60, 70, 50, 0.5)" },
  { id: "plinko", game: "Plinko", route: "/plinko", title: "Plinko", caption: "Eine Kugel findet ihren Weg durch Messingstifte.", scrollVh: 280, holds: [], speed: [], captionIn: 0.2, captionOut: 0.78, tint: "rgba(70, 50, 90, 0.45)" },
  { id: "arrival", game: "", route: "", title: "Alle Spielräume", caption: "Fünfzehn Tische für einen ruhigen Abend. Gespielt wird nur mit virtuellen Tokens.", scrollVh: 240, holds: [{ from: 0.85, to: 1 }], speed: [], captionIn: 0.3, captionOut: 1, tint: "rgba(120, 80, 40, 0.5)" },
];

export const placeholderManifest: FramesManifest = {
  version: 1,
  chapters: specs.map((s) => ({
    ...s,
    desktop: set(s.id),
    mobile: { ...set(s.id), width: 560 },
    poster: "",
    cover: "",
    fadeVh: 45,
    focusX: 0.5,
    focusY: 0.5,
  })),
};

// Per-chapter palette: [base dark, mid, light]
const palettes: Record<string, [string, string, string]> = {
  intro: ["#060805", "#2a160c", "#c9a45c"],
  blackjack: ["#060805", "#123a27", "#d8b46a"],
  roulette: ["#070605", "#3a1a10", "#d39a5a"],
  slots: ["#080705", "#3a2c12", "#e0bf6a"],
  dice: ["#060806", "#1d2a1c", "#e8dcc0"],
  plinko: ["#07060a", "#231a2c", "#c9a45c"],
  arrival: ["#060805", "#2a160c", "#f1e9d8"],
};

type Surface = { canvas: OffscreenCanvas | HTMLCanvasElement; ctx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D };

function makeSurface(w: number, h: number): Surface | undefined {
  try {
    if (typeof OffscreenCanvas !== "undefined") {
      const canvas = new OffscreenCanvas(w, h);
      const ctx = canvas.getContext("2d");
      if (ctx) return { canvas, ctx };
    }
  } catch { /* fall through */ }
  if (typeof document === "undefined") return undefined;
  const canvas = document.createElement("canvas");
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext("2d");
  return ctx ? { canvas, ctx } : undefined;
}

export function drawPlaceholderFrame(
  ctx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D,
  w: number, h: number, chapterId: string, title: string, index: number, count: number,
) {
  const [dark, mid, light] = palettes[chapterId] ?? palettes.intro!;
  const k = count > 1 ? index / (count - 1) : 0; // 0..1 through the chapter

  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, dark); g.addColorStop(0.6, mid); g.addColorStop(1, dark);
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);

  // Slowly moving warm light (the "camera" drifts through the room).
  const lx = w * (0.25 + 0.5 * k), ly = h * (0.3 + 0.08 * Math.sin(k * Math.PI * 2));
  const glow = ctx.createRadialGradient(lx, ly, 4, lx, ly, w * 0.55);
  glow.addColorStop(0, light + "55"); glow.addColorStop(0.45, light + "18"); glow.addColorStop(1, light + "00");
  ctx.fillStyle = glow; ctx.fillRect(0, 0, w, h);

  // Table ellipse: grows as the camera approaches.
  const s = 0.7 + 0.5 * k;
  const cx = w * (0.62 - 0.1 * k), cy = h * (0.74 - 0.04 * k);
  ctx.fillStyle = "#0b2117";
  ctx.beginPath(); ctx.ellipse(cx, cy, w * 0.27 * s, h * 0.12 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#c9a45c"; ctx.lineWidth = Math.max(1.5, w * 0.003);
  ctx.beginPath(); ctx.ellipse(cx, cy, w * 0.285 * s, h * 0.13 * s, 0, 0, Math.PI * 2); ctx.stroke();

  // Vertical "pillars" moving past for a sense of parallax.
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  for (let i = 0; i < 4; i++) {
    const x = ((i / 4 + 0.6 * k) % 1.2 - 0.1) * w;
    ctx.fillRect(x, 0, w * 0.035, h);
  }

  ctx.fillStyle = "#f1e9d8";
  ctx.font = `600 ${Math.round(h * 0.05)}px ui-monospace, Consolas, monospace`;
  ctx.textBaseline = "top";
  ctx.textAlign = "center"; // centred: stays visible when cover-cropped to portrait
  const label = `PLACEHOLDER ${String(index + 1).padStart(3, "0")}/${count}`;
  ctx.fillText(label, w / 2, h * 0.08);
  ctx.globalAlpha = 0.7;
  ctx.font = `${Math.round(h * 0.035)}px ui-monospace, Consolas, monospace`;
  ctx.fillText(title || chapterId, w / 2, h * 0.08 + h * 0.065);
  ctx.globalAlpha = 1;
  ctx.textAlign = "start";
}

/** Returns a load function for the FrameStore that renders frames procedurally. */
export function createPlaceholderSource(
  chapters: { id: string; title: string; count: number }[],
  size: { width: number; height: number },
) {
  const offsets: number[] = [];
  let total = 0;
  for (const c of chapters) { offsets.push(total); total += c.count; }
  let surface: Surface | undefined;

  return (globalIndex: number, signal: AbortSignal): Promise<Drawable> =>
    new Promise<Drawable>((resolve, reject) => {
      // Yield to the event loop so generation never blocks a scroll frame.
      setTimeout(async () => {
        try {
          if (signal.aborted) { const e = new Error("Aborted"); e.name = "AbortError"; throw e; }
          let ci = 0;
          while (ci < chapters.length - 1 && globalIndex >= offsets[ci + 1]!) ci++;
          const chapter = chapters[ci]!;
          surface ??= makeSurface(size.width, size.height);
          if (!surface) throw new Error("Kein Canvas verfügbar");
          drawPlaceholderFrame(surface.ctx, size.width, size.height, chapter.id, chapter.title, globalIndex - offsets[ci]!, chapter.count);
          if (typeof createImageBitmap === "function") {
            const bitmap = await createImageBitmap(surface.canvas);
            resolve({ image: bitmap, width: bitmap.width, height: bitmap.height, close: () => bitmap.close() });
          } else {
            // Copy into its own canvas (the shared surface is reused for the next frame).
            const copy = document.createElement("canvas");
            copy.width = size.width; copy.height = size.height;
            copy.getContext("2d")?.drawImage(surface.canvas as HTMLCanvasElement, 0, 0);
            resolve({ image: copy, width: size.width, height: size.height, close: () => { copy.width = 0; } });
          }
        } catch (error) {
          reject(error);
        }
      }, 0);
    });
}
