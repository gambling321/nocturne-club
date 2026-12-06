// Canvas drawing helpers: cover-fit with focal point, alpha blending.
import type { Drawable } from "./loader";

export type CoverRect = { x: number; y: number; w: number; h: number };

/** Cover fit of an image (iw x ih) into a box (bw x bh); focus 0..1 picks the visible crop. */
export function coverRect(iw: number, ih: number, bw: number, bh: number, focusX = 0.5, focusY = 0.5): CoverRect {
  if (iw <= 0 || ih <= 0 || bw <= 0 || bh <= 0) return { x: 0, y: 0, w: bw, h: bh };
  const scale = Math.max(bw / iw, bh / ih);
  const w = iw * scale, h = ih * scale;
  return { x: (bw - w) * focusX, y: (bh - h) * focusY, w, h };
}

export class CanvasRenderer {
  private ctx: CanvasRenderingContext2D;
  private canvas: HTMLCanvasElement;
  width = 0;
  height = 0;
  private dpr: number;
  hasDrawn = false;

  constructor(canvas: HTMLCanvasElement, dpr: number) {
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) throw new Error("Canvas 2D nicht verfügbar");
    this.ctx = ctx;
    this.canvas = canvas;
    this.dpr = dpr;
  }

  /** Returns true if the backing store size changed (canvas got cleared). */
  resize(): boolean {
    const w = Math.max(1, Math.round(this.canvas.clientWidth * this.dpr));
    const h = Math.max(1, Math.round(this.canvas.clientHeight * this.dpr));
    const known = w === this.width && h === this.height;
    this.width = w;
    this.height = h;
    if (w === this.canvas.width && h === this.canvas.height) return !known;
    this.canvas.width = w;
    this.canvas.height = h;
    this.hasDrawn = false;
    return true;
  }

  draw(frame: Drawable, alpha: number, focusX: number, focusY: number) {
    if (alpha <= 0.002) return;
    const r = coverRect(frame.width, frame.height, this.width, this.height, focusX, focusY);
    const ctx = this.ctx;
    ctx.globalAlpha = Math.min(1, alpha);
    ctx.drawImage(frame.image, r.x, r.y, r.w, r.h);
    ctx.globalAlpha = 1;
    if (alpha >= 0.999) this.hasDrawn = true;
  }
}
