// Frame loading with a sliding memory window over the *global* frame sequence
// (all chapters concatenated), so chapter boundaries need no special casing.
import { memoryWindow } from "../frames";

export type Drawable = {
  image: CanvasImageSource;
  width: number;
  height: number;
  close(): void;
};

export type LoadFn = (globalIndex: number, signal: AbortSignal) => Promise<Drawable>;

export type FrameStoreOptions = {
  total: number;
  load: LoadFn;
  /** Max decoded frames kept in memory. */
  budget: number;
  /** Parallel requests. */
  concurrency: number;
  /** A frame became available. */
  onFrame?: (globalIndex: number) => void;
  /** Too many frames failed: the caller should switch to the static lobby. */
  onFatal?: (reason: string) => void;
  retryDelayMs?: number;
  /** Runs low-priority work (next-chapter prefetch) when the browser is idle. */
  idle?: (cb: () => void) => void;
  log?: (...args: unknown[]) => void;
};

type Inflight = { controller: AbortController; extra: boolean };

const isAbort = (e: unknown) => e instanceof Error && e.name === "AbortError";

export class FrameStore {
  readonly total: number;
  private opts: FrameStoreOptions;
  private decoded = new Map<number, Drawable>();
  private inflight = new Map<number, Inflight>();
  private failed = new Set<number>();
  private queue: number[] = [];
  private extras: number[] = [];
  private keepStart = 0;
  private keepEnd = 0;
  private keepExtra = new Set<number>();
  private center = -1;
  private extraKey = "";
  private idleScheduled = false;
  private disposed = false;
  private fatal = false;
  successes = 0;
  failures = 0;
  /** Message of the most recent failed frame (shown to the visitor if the film gives up). */
  lastError = "";

  constructor(opts: FrameStoreOptions) {
    this.opts = opts;
    this.total = Math.max(0, Math.floor(opts.total));
  }

  get decodedCount() { return this.decoded.size; }
  get inflightCount() { return this.inflight.size; }
  get windowRange() { return { start: this.keepStart, end: this.keepEnd }; }

  has(index: number) { return this.decoded.has(index); }
  /** decoded, or failed for good (then the film must not wait for it) */
  settled(index: number) { return this.decoded.has(index) || this.failed.has(index) || index < 0 || index >= this.total; }
  get(index: number) { return this.decoded.get(index); }

  /** Nearest decoded frame within [lo, hi], searching outward from `index`. */
  nearest(index: number, lo = 0, hi = this.total - 1): { index: number; frame: Drawable } | undefined {
    const i0 = Math.round(index);
    const maxD = Math.max(i0 - lo, hi - i0);
    for (let d = 0; d <= maxD; d++) {
      for (const j of d === 0 ? [i0] : [i0 - d, i0 + d]) {
        if (j < lo || j > hi) continue;
        const frame = this.decoded.get(j);
        if (frame) return { index: j, frame };
      }
    }
    return undefined;
  }

  /** How many frames in [start, end) are decoded (or permanently failed). */
  settledIn(start: number, end: number) {
    let n = 0;
    for (let i = Math.max(0, start); i < Math.min(this.total, end); i++) if (this.decoded.has(i) || this.failed.has(i)) n++;
    return n;
  }

  /**
   * Moves the window. `direction` biases loading ahead of the scroll direction.
   * `extra` are low-priority indices kept outside the window (e.g. next chapter head).
   */
  focus(position: number, direction: 1 | -1 = 1, extra: number[] = []) {
    if (this.disposed || this.total === 0) return;
    const c = Math.max(0, Math.min(this.total - 1, Math.round(position)));
    const extraKey = extra.join(",");
    if (c === this.center && extraKey === this.extraKey) return;
    this.center = c;
    this.extraKey = extraKey;
    // Fenster leicht in Scrollrichtung verschieben: mehr Bilder voraus als hinten.
    const lead = Math.floor(this.opts.budget * 0.2) * direction;
    const shifted = Math.max(0, Math.min(this.total - 1, c + lead));
    const { start, end } = memoryWindow(shifted, this.total, this.opts.budget);
    this.keepStart = start;
    this.keepEnd = end;
    this.keepExtra = new Set(extra.filter((i) => i >= 0 && i < this.total && (i < start || i >= end)));

    // Priority: outward from the centre, ahead of the scroll direction first.
    const order: number[] = [];
    for (let i = start; i < end; i++) order.push(i);
    order.sort((a, b) => this.cost(a, c, direction) - this.cost(b, c, direction));
    this.queue = order;
    this.extras = [...this.keepExtra];

    // Evict everything outside the window (+ extras).
    for (const [i, frame] of this.decoded) {
      if (!this.keeps(i)) { frame.close(); this.decoded.delete(i); }
    }
    // Abort requests that drifted far away (hysteresis: a quarter window).
    const margin = Math.max(4, Math.floor(this.opts.budget / 4));
    for (const [i, job] of this.inflight) {
      if (this.keepExtra.has(i)) continue;
      if (i < start - margin || i >= end + margin) { job.controller.abort(); this.inflight.delete(i); }
    }
    this.pump();
  }

  private cost(i: number, c: number, dir: 1 | -1) {
    const d = i - c;
    const ahead = Math.sign(d) === dir || d === 0;
    // Ahead: every 3rd frame first, the gaps afterwards. When scrolling fast the playhead
    // then always finds a frame close by instead of standing still until the next one arrives.
    const gap = ahead && Math.abs(d) > 2 && d % 3 !== 0 ? 9 : 0;
    return Math.abs(d) * (ahead ? 1 : 1.6) + gap;
  }

  private keeps(i: number) {
    return (i >= this.keepStart && i < this.keepEnd) || this.keepExtra.has(i);
  }

  private pump() {
    if (this.disposed || this.fatal) return;
    while (this.inflight.size < this.opts.concurrency) {
      const next = this.take(this.queue);
      if (next === undefined) break;
      this.start(next, false);
    }
    if (this.inflight.size < this.opts.concurrency && this.extras.length && !this.idleScheduled) {
      this.idleScheduled = true;
      const run = () => {
        this.idleScheduled = false;
        if (this.disposed || this.fatal) return;
        // Window work first; extras only when the window queue is empty.
        if (this.queue.some((i) => this.wanted(i))) return this.pump();
        const next = this.take(this.extras);
        if (next !== undefined) this.start(next, true);
        if (this.extras.length) this.pump();
      };
      (this.opts.idle ?? ((cb) => setTimeout(cb, 50)))(run);
    }
  }

  private wanted(i: number) {
    return !this.decoded.has(i) && !this.inflight.has(i) && !this.failed.has(i);
  }

  private take(list: number[]) {
    while (list.length) {
      const i = list.shift()!;
      if (this.wanted(i)) return i;
    }
    return undefined;
  }

  private start(index: number, extra: boolean) {
    const controller = new AbortController();
    const job: Inflight = { controller, extra };
    this.inflight.set(index, job);
    void this.attempt(index, controller.signal, 0).then(
      (frame) => {
        if (this.inflight.get(index) === job) this.inflight.delete(index);
        if (this.disposed || !this.keeps(index) || this.decoded.has(index)) { frame.close(); }
        else {
          this.decoded.set(index, frame);
          this.successes++;
          this.opts.onFrame?.(index);
        }
        this.pump();
      },
      (error: unknown) => {
        if (this.inflight.get(index) === job) this.inflight.delete(index);
        if (!isAbort(error) && !this.disposed) {
          this.failed.add(index);
          this.failures++;
          this.lastError = error instanceof Error ? error.message : String(error);
          this.opts.log?.("[lobby] Frame fehlgeschlagen", index, error);
          this.checkFatal();
          // Let the renderer redraw with a neighbour.
          this.opts.onFrame?.(index);
        }
        this.pump();
      },
    );
  }

  private async attempt(index: number, signal: AbortSignal, retry: number): Promise<Drawable> {
    try {
      return await this.opts.load(index, signal);
    } catch (error) {
      if (isAbort(error) || signal.aborted || retry >= 1) throw signal.aborted && !isAbort(error) ? abortError() : error;
      await wait(this.opts.retryDelayMs ?? 350, signal);
      return this.attempt(index, signal, retry + 1);
    }
  }

  private checkFatal() {
    if (this.fatal) return;
    const noneWork = this.failures >= 6 && this.successes === 0;
    const tooMany = this.failures >= 40 && this.failures > this.successes * 0.25;
    if (noneWork || tooMany) {
      this.fatal = true;
      for (const job of this.inflight.values()) job.controller.abort();
      this.inflight.clear();
      const why = noneWork ? "Kein einziges Bild ließ sich laden" : `${this.failures} Bilder ließen sich nicht laden`;
      this.opts.onFatal?.(this.lastError ? `${why} (${this.lastError})` : why);
    }
  }

  dispose() {
    this.disposed = true;
    for (const job of this.inflight.values()) job.controller.abort();
    this.inflight.clear();
    for (const frame of this.decoded.values()) frame.close();
    this.decoded.clear();
    this.queue = [];
    this.extras = [];
  }
}

function abortError() {
  const e = new Error("Aborted");
  e.name = "AbortError";
  return e;
}

function wait(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal.aborted) return reject(abortError());
    const id = setTimeout(() => { signal.removeEventListener("abort", onAbort); resolve(); }, ms);
    const onAbort = () => { clearTimeout(id); reject(abortError()); };
    signal.addEventListener("abort", onAbort, { once: true });
  });
}

/** Once fetch/createImageBitmap failed but <img> worked, use <img> for every later frame. */
let preferImg = false;

/**
 * Loads a frame from a URL: fetch + createImageBitmap, fallback <img>.decode().
 * If the fast path fails (blocked fetch, a browser that cannot decode WebP into a bitmap, ...),
 * the same frame is tried once more as a plain <img> before it counts as failed.
 */
export async function loadImageFrame(url: string, signal: AbortSignal): Promise<Drawable> {
  const fast = !preferImg && typeof createImageBitmap === "function" && typeof fetch === "function";
  if (!fast) return loadViaImg(url, signal);
  try {
    return await loadViaBitmap(url, signal);
  } catch (error) {
    if (isAbort(error) || signal.aborted) throw error;
    try {
      const frame = await loadViaImg(url, signal);
      preferImg = true;
      return frame;
    } catch (second) {
      if (isAbort(second) || signal.aborted) throw second;
      const a = error instanceof Error ? error.message : String(error);
      const b = second instanceof Error ? second.message : String(second);
      throw new Error(`${a} / Bild: ${b}`);
    }
  }
}

/**
 * Decodes frame bytes that are already downloaded (see prefetch.ts). If that does not work,
 * the frame is loaded again from its URL the normal way.
 */
export async function decodeFrameBlob(blob: Blob, url: string, signal: AbortSignal): Promise<Drawable> {
  if (!preferImg && typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(blob);
      if (signal.aborted) { bitmap.close(); throw abortError(); }
      return { image: bitmap, width: bitmap.width, height: bitmap.height, close: () => bitmap.close() };
    } catch (error) {
      if (isAbort(error) || signal.aborted) throw error;
    }
  }
  return loadImageFrame(url, signal);
}

async function loadViaBitmap(url: string, signal: AbortSignal): Promise<Drawable> {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const type = response.headers.get("content-type") ?? "";
  if (type.includes("text/html")) throw new Error("Kein Bild (HTML-Antwort)");
  const blob = await response.blob();
  if (signal.aborted) throw abortError();
  const bitmap = await createImageBitmap(blob);
  if (signal.aborted) { bitmap.close(); throw abortError(); }
  return { image: bitmap, width: bitmap.width, height: bitmap.height, close: () => bitmap.close() };
}

async function loadViaImg(url: string, signal: AbortSignal): Promise<Drawable> {
  const img = new Image();
  img.decoding = "async";
  const onAbort = () => { img.src = ""; };
  signal.addEventListener("abort", onAbort, { once: true });
  img.src = url;
  try {
    await img.decode();
  } catch {
    if (signal.aborted) throw abortError();
    throw new Error("Bild konnte nicht dekodiert werden");
  } finally {
    signal.removeEventListener("abort", onAbort);
  }
  if (signal.aborted) throw abortError();
  if (!img.naturalWidth) throw new Error("Bild ist leer");
  return { image: img, width: img.naturalWidth, height: img.naturalHeight, close: () => { img.src = ""; } };
}
