// The scroll engine: native scroll -> damped progress -> chapter/frame -> canvas + DOM writes.
// One rAF loop that sleeps whenever nothing changes. No React state per frame.
import { FrameStore, type LoadFn } from "./loader";
import { buildLayout, captionOpacity, damp, locate, type ChapterLayout, type FrameMap } from "./mapping";
import { CanvasRenderer } from "./renderer";
import { VideoFilm, type FilmClip } from "./video";

export type EngineChapter = {
  id: string;
  title: string;
  count: number;
  scrollVh: number;
  /** Crossfade into the next chapter (vh); 0 = hard cut for continuous footage. */
  fadeVh: number;
  map: FrameMap;
  captionIn: number;
  captionOut: number;
  focusX: number;
  focusY: number;
};

export type EngineElements = {
  root: HTMLElement;
  stage: HTMLElement;
  canvas: HTMLCanvasElement;
  captions: (HTMLElement | null)[];
  grades: (HTMLElement | null)[];
  progress: HTMLElement | null;
  /** Box for the <video> elements (video film only). */
  videoBox?: HTMLElement | null;
};

/** Video film instead of single pictures (one clip per chapter, same frame counts). */
export type EngineVideo = {
  clips: FilmClip[];
  fps: number;
  loadAll: boolean;
  concurrency: number;
  /** Videos do not work: the page switches to the picture-by-picture film. */
  onFail: (reason: string) => void;
};

export type EngineOptions = {
  chapters: EngineChapter[];
  load: LoadFn;
  budget: number;
  concurrency: number;
  /** Next-chapter frames prefetched in idle time. */
  prefetch: number;
  dpr: number;
  mode: string;
  idle: (cb: () => void) => void;
  /** Called with the current global frame position (e.g. to download frames further ahead). */
  onFocus?: (globalPosition: number, direction: 1 | -1) => void;
  /** true while the film is clearly behind the scroll position, false once it has caught up */
  onLag?: (behind: boolean) => void;
  onReady: () => void;
  onProgress: (fraction: number) => void;
  onFatal: (reason: string) => void;
  /** When set, the film plays from videos; load/budget/prefetch are then unused. */
  video?: EngineVideo;
  log?: (...args: unknown[]) => void;
};

const DAMP = 0.14; // glättet das Mausrad, ohne nach dem Loslassen lange nachzulaufen
/** Fallback: show a decoded neighbour only if it is this close (frames), else keep the canvas. */
const MAX_FALLBACK = 6;
const READY_FRAMES = 24;
/** "Too fast" when the film is this many frames behind the scroll position; cleared again below LAG_OFF. */
const LAG_ON_FRAMES = 30;
const LAG_OFF_FRAMES = 4;

type StyleCache = { o: number };

export class LobbyEngine {
  private el: EngineElements;
  private opts: EngineOptions;
  private renderer: CanvasRenderer;
  private store: FrameStore;
  private layout: ChapterLayout;
  private offsets: number[] = [];
  private raf = 0;
  private last = 0;
  private target = 0;
  private smooth = 0;
  private lastDrawnP = -1;
  private direction: 1 | -1 = 1;
  private dirty = true;
  private rangePx = 1;
  private stickyTop = 0;
  private viewH = 1;
  private currentG = 0;
  private nextHead = -1;
  private ready = false;
  private lastReadyFraction = -1;
  private captionCache: StyleCache[] = [];
  private gradeCache: number[] = [];
  private progressCache = -1;
  private ro?: ResizeObserver;
  private destroyed = false;
  // Debug
  private debugEl: HTMLElement | null = null;
  private fps = 0;
  private fpsFrames = 0;
  private fpsAt = 0;
  private debugAt = 0;
  private dbg = { index: 0, t: 0, frame: 0, blend: 0 };
  private drawnG = -1;
  /** the film is behind the scroll position and waits for the next decoded frame */
  private waiting = false;
  private lagging = false;
  private video?: VideoFilm;

  constructor(el: EngineElements, opts: EngineOptions) {
    this.el = el;
    this.opts = opts;
    this.renderer = new CanvasRenderer(el.canvas, opts.dpr);
    this.layout = buildLayout(opts.chapters.map((c) => c.scrollVh), opts.chapters.map((c) => c.fadeVh));
    let total = 0;
    for (const c of opts.chapters) { this.offsets.push(total); total += c.count; }
    this.captionCache = opts.chapters.map(() => ({ o: -1 }));
    this.gradeCache = opts.chapters.map(() => -1);
    this.store = new FrameStore({
      total,
      load: opts.load,
      budget: opts.budget,
      concurrency: opts.concurrency,
      idle: opts.idle,
      log: opts.log,
      onFrame: (i) => this.onFrame(i),
      onFatal: (reason) => { if (!this.destroyed) opts.onFatal(reason); },
    });
    if (opts.video) {
      if (!el.videoBox) throw new Error("Video-Film ohne Container");
      const v = opts.video;
      this.video = new VideoFilm({
        clips: v.clips,
        fps: v.fps,
        box: el.videoBox,
        loadAll: v.loadAll,
        concurrency: v.concurrency,
        onChange: () => this.onVideo(),
        onBytes: () => { if (!this.ready && !this.destroyed) this.checkReady(); },
        onFatal: (reason) => { if (!this.destroyed) v.onFail(reason); },
        log: opts.log,
      });
    }
  }

  /** Something is on screen (canvas picture or video frame). */
  private get hasDrawn() {
    return this.video ? this.video.hasShown : this.renderer.hasDrawn;
  }

  /** Can global frame g be shown without waiting? */
  private available(g: number) {
    if (this.video) return this.video.canShow(g);
    return this.store.settled(g) || this.store.settled(g - 1) || this.store.settled(g + 1);
  }

  private onVideo() {
    if (this.destroyed) return;
    this.checkReady();
    this.dirty = true;
    this.waiting = false;
    this.wake();
  }

  start() {
    addEventListener("scroll", this.wake, { passive: true });
    addEventListener("resize", this.onResize, { passive: true });
    if (typeof ResizeObserver === "function") {
      this.ro = new ResizeObserver(this.onResize);
      this.ro.observe(this.el.stage);
      this.ro.observe(this.el.root);
    }
    this.measure();
    this.target = this.readProgress();
    this.smooth = this.target;
    this.dirty = true;
    this.wake();
  }

  destroy() {
    this.destroyed = true;
    removeEventListener("scroll", this.wake);
    removeEventListener("resize", this.onResize);
    this.ro?.disconnect();
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.store.dispose();
    this.video?.dispose();
  }

  /** For the watchdog: has anything been drawn yet, and how did loading go? */
  health() {
    if (this.video) return { drawn: this.video.hasShown, loaded: this.video.readyCount, failed: 0, lastError: "" };
    return { drawn: this.renderer.hasDrawn, loaded: this.store.successes, failed: this.store.failures, lastError: this.store.lastError };
  }

  setDebugElement(el: HTMLElement | null) {
    this.debugEl = el;
    this.debugAt = 0;
    this.writeDebug(performance.now(), true);
  }

  private onResize = () => {
    this.measure();
    this.dirty = true;
    this.wake();
  };

  private measure() {
    const { root, stage } = this.el;
    this.rangePx = Math.max(1, root.offsetHeight - stage.offsetHeight);
    this.viewH = Math.max(1, stage.offsetHeight);
    const top = parseFloat(getComputedStyle(stage).top);
    this.stickyTop = Number.isFinite(top) ? top : 0;
    if (this.renderer.resize()) this.dirty = true;
  }

  private readProgress() {
    const rect = this.el.root.getBoundingClientRect();
    const p = (this.stickyTop - rect.top) / this.rangePx;
    return p <= 0 ? 0 : p >= 1 ? 1 : p;
  }

  private wake = () => {
    if (!this.raf && !this.destroyed) this.raf = requestAnimationFrame(this.tick);
  };

  private tick = (now: number) => {
    this.raf = 0;
    if (this.destroyed) return;
    const dt = this.last ? Math.min(0.1, (now - this.last) / 1000) : 1 / 60;
    this.last = now;

    this.target = this.readProgress();
    const gapPx = Math.abs(this.target - this.smooth) * this.rangePx;
    if (gapPx > this.viewH * 3) this.smooth = this.target; // jump (skip link, restored scroll)
    else {
      this.smooth = damp(this.smooth, this.target, DAMP, dt);
      if (Math.abs(this.target - this.smooth) * this.rangePx < 0.35) this.smooth = this.target;
    }

    // The film never runs ahead of the loaded pictures: when scrolling faster than frames arrive,
    // it plays on as fast as they come (picture and names stay together) instead of freezing.
    // Far behind (more than a few screens): jump instead of playing a long way to catch up.
    const lagPx = this.lastDrawnP < 0 ? 0 : Math.abs(this.smooth - this.lastDrawnP) * this.rangePx;
    const jump = gapPx > this.viewH * 3 || lagPx > this.viewH * 6;
    const shown = this.reachable(this.lastDrawnP, this.smooth, jump);
    const moved = shown !== this.lastDrawnP;
    if (jump && !moved && this.lastDrawnP >= 0) {
      // Big jump whose picture is not there yet: keep the old picture (and its name) and load at the target.
      const tg = this.frameAt(this.smooth);
      const dir: 1 | -1 = this.smooth >= this.lastDrawnP ? 1 : -1;
      if (this.video) this.video.focus(tg);
      else {
        this.opts.onFocus?.(tg, dir);
        this.store.focus(tg, dir);
      }
    }
    if (this.dirty || moved) {
      if (moved && this.lastDrawnP >= 0) this.direction = shown >= this.lastDrawnP ? 1 : -1;
      this.update(shown);
      this.lastDrawnP = shown;
      this.dirty = false;
    }
    // Waiting for pictures: sleep until the next one arrives (onFrame wakes us).
    this.waiting = shown !== this.smooth && !moved;
    this.reportLag();

    this.fpsFrames++;
    if (now - this.fpsAt >= 500) {
      this.fps = Math.round((this.fpsFrames * 1000) / Math.max(1, now - this.fpsAt));
      this.fpsFrames = 0;
      this.fpsAt = now;
    }
    const active = this.smooth !== this.target || this.dirty || (shown !== this.smooth && moved);
    this.writeDebug(now, !active);
    if (active) this.wake();
    else { this.last = 0; this.fpsFrames = 0; this.fpsAt = now; }
  };

  /** Tells the page when the film clearly falls behind the scroll position (visitor scrolls too fast). */
  private reportLag() {
    if (!this.opts.onLag || !this.opts.chapters.length || !this.hasDrawn) return;
    // smooth (not target): the normal wheel smoothing is not "too fast", only missing pictures are
    const behind = Math.abs(this.frameAt(this.smooth) - this.currentG);
    const next = this.lagging ? behind > LAG_OFF_FRAMES : behind > LAG_ON_FRAMES;
    if (next !== this.lagging) {
      this.lagging = next;
      this.opts.onLag(next);
    }
  }

  /** Global frame index (fractional) shown at progress p. */
  private frameAt(p: number) {
    const chapters = this.opts.chapters;
    const loc = locate(p, this.layout);
    const ch = chapters[loc.index]!;
    const first = loc.index > 0 && chapters[loc.index - 1]!.fadeVh === 0 && ch.count > 2 ? 1 : 0;
    return this.offsets[loc.index]! + first + ch.map(loc.t) * (ch.count - 1 - first);
  }

  /** How far towards `to` the film can go with the pictures that are decoded. */
  private reachable(from: number, to: number, jump: boolean) {
    if (from < 0 || from === to || !this.hasDrawn || !this.opts.chapters.length) return to;
    if (jump) return this.available(Math.round(this.frameAt(to))) ? to : from;
    const steps = 40;
    let ok = from;
    for (let k = 1; k <= steps; k++) {
      const p = from + ((to - from) * k) / steps;
      const g = Math.round(this.frameAt(p));
      if (this.available(g)) ok = p;
      else break;
    }
    return ok;
  }

  private onFrame(i: number) {
    if (this.destroyed) return;
    this.checkReady();
    if (this.waiting) { this.waiting = false; this.wake(); return; }
    const near = Math.abs(i - this.currentG) <= 2 || i === this.nextHead || !this.renderer.hasDrawn;
    if (near) { this.dirty = true; this.wake(); }
    else if (this.debugEl) this.wake();
  }

  private checkReady() {
    if (this.ready) return;
    if (this.video) {
      const fraction = this.video.hasShown ? 1 : this.video.clipProgress(Math.round(this.currentG));
      if (fraction !== this.lastReadyFraction) { this.lastReadyFraction = fraction; this.opts.onProgress(fraction); }
      if (this.video.hasShown) { this.ready = true; this.opts.onReady(); }
      return;
    }
    const g = Math.round(this.currentG);
    const start = Math.max(0, g - 4), end = Math.min(this.store.total, start + READY_FRAMES);
    const needed = Math.max(1, end - start);
    const settled = this.store.settledIn(start, end);
    const fraction = Math.min(1, settled / needed);
    if (fraction !== this.lastReadyFraction) { this.lastReadyFraction = fraction; this.opts.onProgress(fraction); }
    if (settled >= needed) { this.ready = true; this.opts.onReady(); }
  }

  private update(p: number) {
    const chapters = this.opts.chapters;
    if (!chapters.length) return;
    const loc = locate(p, this.layout);
    const ch = chapters[loc.index]!;
    const off = this.offsets[loc.index]!;
    // Continuous footage: a chapter's first frame is the previous chapter's last one.
    // Skip it, otherwise the same picture stays for two steps (a tiny stop at every join).
    const first = loc.index > 0 && chapters[loc.index - 1]!.fadeVh === 0 && ch.count > 2 ? 1 : 0;
    const frameF = first + ch.map(loc.t) * (ch.count - 1 - first);
    this.currentG = off + frameF;
    const next = chapters[loc.index + 1];
    const nextOff = next ? this.offsets[loc.index + 1]! : -1;
    this.nextHead = next ? nextOff : -1;
    const extra: number[] = [];
    if (next) for (let i = 0; i < Math.min(this.opts.prefetch, next.count); i++) extra.push(nextOff + i);
    this.dbg = { index: loc.index, t: loc.t, frame: frameF, blend: loc.blend };
    if (this.video) {
      // video film: the browser shows the frame itself (no canvas, no crossfades: the footage is continuous)
      this.video.show(Math.round(this.currentG));
      this.drawnG = this.video.shownG;
      if (this.video.hasShown && !this.el.root.dataset.drawn) this.el.root.dataset.drawn = "1";
    } else {
      this.opts.onFocus?.(this.currentG, this.direction);
      this.store.focus(this.currentG, this.direction, extra);

      // --- canvas
      // Always one whole frame: overlaying two neighbouring frames caused ghosting
      // (double images) because the drone moves a lot between frames.
      const a = Math.min(ch.count - 1, Math.round(frameF));
      // Not decoded yet (fast scroll): nearest decoded neighbour, also across the chapter join
      // (the footage is continuous) – but never a far-away frame that would jump back afterwards.
      const g = off + a;
      const hit = this.store.has(g) ? { index: g, frame: this.store.get(g)! }
        : this.store.nearest(g, g - MAX_FALLBACK, g + MAX_FALLBACK)
        ?? (this.renderer.hasDrawn ? undefined : this.store.nearest(g));
      const base = hit?.frame;
      if (hit && base) {
        this.drawnG = hit.index;
        this.renderer.draw(base, 1, ch.focusX, ch.focusY);
        if (next && loc.blend > 0) {
          const head = this.store.get(nextOff) ?? this.store.nearest(nextOff, nextOff, nextOff + next.count - 1)?.frame;
          if (head) this.renderer.draw(head, loc.blend, next.focusX, next.focusY);
        }
        if (this.renderer.hasDrawn && !this.el.root.dataset.drawn) this.el.root.dataset.drawn = "1";
      }
      // else: keep the previous canvas content – never a blank frame.
    }

    // --- captions (only current chapter can be visible)
    chapters.forEach((c, i) => {
      const el = this.el.captions[i];
      if (!el) return;
      let o = 0;
      if (i === loc.index) {
        const ramp = Math.min(0.12, 30 / Math.max(1, c.scrollVh));
        o = captionOpacity(loc.t, c.captionIn, c.captionOut, ramp);
        if (loc.blend > 0) o *= 1 - loc.blend;
      }
      o = Math.round(o * 1000) / 1000;
      const cache = this.captionCache[i]!;
      if (cache.o === o) return;
      cache.o = o;
      el.style.opacity = String(o);
      el.style.transform = `translate3d(0, ${((1 - o) * 22).toFixed(2)}px, 0)`;
      el.style.visibility = o < 0.01 ? "hidden" : "visible";
      el.style.pointerEvents = o > 0.6 ? "auto" : "none";
    });

    // --- colour grading
    chapters.forEach((_, i) => {
      const el = this.el.grades[i];
      if (!el) return;
      const g = i === loc.index ? 1 - loc.blend : i === loc.index + 1 ? loc.blend : 0;
      const v = Math.round(g * 1000) / 1000;
      if (this.gradeCache[i] === v) return;
      this.gradeCache[i] = v;
      el.style.opacity = String(v);
    });

    // --- progress indicator
    const pr = Math.round(p * 1000) / 1000;
    if (this.el.progress && pr !== this.progressCache) {
      this.progressCache = pr;
      this.el.progress.style.transform = `scaleY(${pr})`;
    }
    this.checkReady();
  }

  private writeDebug(now: number, idle: boolean) {
    const el = this.debugEl;
    if (!el || (!idle && now - this.debugAt < 200)) return;
    this.debugAt = now;
    const c = this.opts.chapters[this.dbg.index];
    const win = this.store.windowRange;
    const v = this.video;
    const loading = v ? [
      `video    ${v.readyCount}/${v.clipCount} clips  loading ${v.loadingCount}`,
      `bytes    ${(v.loadedBytes / 1e6).toFixed(1)} / ${(v.totalBytes / 1e6).toFixed(1)} MB`,
    ] : [
      `decoded  ${this.store.decodedCount}  inflight ${this.store.inflightCount}`,
      `window   ${win.start}–${win.end} of ${this.store.total}`,
      `failed   ${this.store.failures}  ok ${this.store.successes}`,
    ];
    el.textContent = [
      `mode     ${this.opts.mode}`,
      `p        ${this.smooth.toFixed(4)}  (target ${this.target.toFixed(4)})`,
      `chapter  ${this.dbg.index + 1}/${this.opts.chapters.length} ${c?.id ?? "-"}`,
      `t        ${this.dbg.t.toFixed(3)}  blend ${this.dbg.blend.toFixed(2)}`,
      `frame    ${this.dbg.frame.toFixed(2)} / ${(c?.count ?? 1) - 1}  (global ${this.currentG.toFixed(1)}, drawn ${this.drawnG})`,
      ...loading,
      `fps      ${idle ? "idle" : this.fps}`,
    ].join("\n");
  }
}
