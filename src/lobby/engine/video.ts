// Scroll film from videos (like Apple's product pages): one short MP4 per chapter, encoded with a
// keyframe every few frames so seeking is fast. Each clip is downloaded completely (fetch -> Blob),
// so seeking never waits for the network. Two <video> elements take turns: one shows the current
// chapter, the other already sits on the neighbouring chapter, so chapter joins swap without a gap.

export type FilmClip = {
  /** Absolute URL of the MP4. */
  url: string;
  /** Number of frames – equals the chapter's frame count, so frame indices stay the same. */
  frames: number;
  /** Expected size in bytes (loading progress); 0 = unknown. */
  bytes: number;
  focusX: number;
  focusY: number;
};

export type VideoFilmOptions = {
  clips: FilmClip[];
  fps: number;
  /** Element the <video> elements are put into. */
  box: HTMLElement;
  /** Download every chapter right away (false: only around the current one, for data saver). */
  loadAll: boolean;
  /** Parallel downloads. */
  concurrency: number;
  /** A clip finished loading or a new picture is on screen. */
  onChange: () => void;
  /** More bytes arrived (loading progress). */
  onBytes?: () => void;
  /** Videos do not work here: the page should switch to the picture-by-picture film. */
  onFatal: (reason: string) => void;
  log?: (...args: unknown[]) => void;
};

type ClipState = FilmClip & {
  state: "idle" | "loading" | "ready" | "failed";
  objectUrl?: string;
  loaded: number;
  tries: number;
  controller?: AbortController;
};

/** No picture this long after a clip was handed to a <video> element: videos do not work here. */
const NO_PICTURE_MS = 10000;
/** iOS sometimes does not load a video until it was played once: nudge it after this delay. */
const KICK_MS = 700;

class Player {
  readonly el: HTMLVideoElement;
  clip = -1;
  /** frame on screen (-1: none of this clip yet) */
  shown = -1;
  private want = -1;
  private target = -1;
  private seeking = false;
  private loaded = false;
  private kickTimer = 0;
  private failTimer = 0;
  private film: VideoFilm;
  private fps: number;

  constructor(film: VideoFilm, fps: number, box: HTMLElement) {
    this.film = film;
    this.fps = fps;
    const el = document.createElement("video");
    el.className = "nc-video";
    el.muted = true;
    el.defaultMuted = true;
    el.playsInline = true;
    el.setAttribute("muted", "");
    el.setAttribute("playsinline", "");
    el.setAttribute("aria-hidden", "true");
    el.preload = "auto";
    el.disablePictureInPicture = true;
    el.disableRemotePlayback = true;
    el.tabIndex = -1;
    el.addEventListener("loadeddata", this.onLoaded);
    el.addEventListener("seeked", this.onSeeked);
    el.addEventListener("error", this.onError);
    box.appendChild(el);
    this.el = el;
  }

  get ready() { return this.loaded; }

  load(clip: number, src: string) {
    this.clip = clip;
    this.shown = -1;
    this.want = -1;
    this.target = -1;
    this.seeking = false;
    this.loaded = false;
    this.el.src = src;
    this.el.load();
    clearTimeout(this.kickTimer);
    clearTimeout(this.failTimer);
    this.kickTimer = window.setTimeout(() => {
      if (this.loaded) return;
      // muted inline playback is allowed everywhere; it makes iOS load the data
      const playing = this.el.play();
      if (playing) playing.then(() => this.el.pause(), () => undefined);
    }, KICK_MS);
    this.failTimer = window.setTimeout(() => {
      if (!this.loaded && document.visibilityState === "visible") this.film.playerFailed(this, "Video zeigt kein Bild");
    }, NO_PICTURE_MS);
  }

  seek(frame: number) {
    this.want = frame;
    this.pump();
  }

  /** One seek at a time; when it is done, jump straight to the newest wanted frame. */
  private pump() {
    if (!this.loaded || this.seeking || this.want < 0 || this.want === this.shown) return;
    this.seeking = true;
    this.target = this.want;
    try {
      // middle of the frame: lands safely on this frame in every browser
      this.el.currentTime = (this.want + 0.5) / this.fps;
    } catch {
      this.seeking = false;
    }
  }

  private onLoaded = () => {
    if (this.loaded) return;
    this.loaded = true;
    clearTimeout(this.kickTimer);
    clearTimeout(this.failTimer);
    if (!this.el.paused) this.el.pause();
    this.pump();
  };

  private onSeeked = () => {
    if (!this.seeking) return;
    this.seeking = false;
    this.shown = this.target;
    this.film.playerShown(this);
    this.pump();
  };

  private onError = () => {
    if (!this.el.getAttribute("src")) return;
    const code = this.el.error?.code;
    this.film.playerFailed(this, `Videofehler${code ? ` (Code ${code})` : ""}`);
  };

  dispose() {
    clearTimeout(this.kickTimer);
    clearTimeout(this.failTimer);
    this.el.removeEventListener("loadeddata", this.onLoaded);
    this.el.removeEventListener("seeked", this.onSeeked);
    this.el.removeEventListener("error", this.onError);
    this.el.removeAttribute("src");
    try { this.el.load(); } catch { /* ignore */ }
    this.el.remove();
  }
}

export class VideoFilm {
  private opts: VideoFilmOptions;
  private clips: ClipState[];
  private offsets: number[] = [];
  private players: Player[];
  private visible: Player | null = null;
  private current = 0;
  private disposed = false;
  private failed = false;
  /** global frame index on screen (-1: nothing yet) */
  shownG = -1;
  readonly total: number;

  constructor(opts: VideoFilmOptions) {
    this.opts = opts;
    this.clips = opts.clips.map((c) => ({ ...c, state: "idle", loaded: 0, tries: 0 }));
    let total = 0;
    for (const c of opts.clips) { this.offsets.push(total); total += c.frames; }
    this.total = total;
    this.players = [new Player(this, opts.fps, opts.box), new Player(this, opts.fps, opts.box)];
  }

  get hasShown() { return this.shownG >= 0; }
  get readyCount() { return this.clips.filter((c) => c.state === "ready").length; }
  get loadingCount() { return this.clips.filter((c) => c.state === "loading").length; }
  get loadedBytes() { return this.clips.reduce((n, c) => n + c.loaded, 0); }
  get totalBytes() { return this.clips.reduce((n, c) => n + Math.max(c.bytes, c.loaded), 0); }
  get clipCount() { return this.clips.length; }

  /** Loading progress (0..1) of the chapter containing global frame g. */
  clipProgress(g: number) {
    const c = this.clips[this.clipOf(g)];
    if (!c) return 0;
    if (c.state === "ready") return 1;
    return c.bytes > 0 ? Math.min(0.99, c.loaded / c.bytes) : 0;
  }

  clipOf(g: number) {
    let i = 0;
    while (i < this.offsets.length - 1 && g >= this.offsets[i + 1]!) i++;
    return i;
  }

  /** Can the film show global frame g right now (its chapter is downloaded)? */
  canShow(g: number) {
    if (g < 0 || g >= this.total) return true;
    return this.clips[this.clipOf(g)]!.state === "ready";
  }

  /** Load the chapter around global frame g first. */
  focus(g: number) {
    this.current = this.clipOf(Math.max(0, Math.min(this.total - 1, Math.round(g))));
    this.schedule();
  }

  /** Put global frame g on screen (keeps the old picture until the new one is there). */
  show(g: number) {
    if (this.disposed || this.failed || !this.clips.length) return;
    const gi = Math.max(0, Math.min(this.total - 1, Math.round(g)));
    const ci = this.clipOf(gi);
    this.current = ci;
    this.schedule();
    const clip = this.clips[ci]!;
    if (clip.state !== "ready" || !clip.objectUrl) return;
    const frame = Math.min(clip.frames - 1, gi - this.offsets[ci]!);

    let player = this.players.find((p) => p.clip === ci);
    if (!player) {
      player = this.players.find((p) => p !== this.visible) ?? this.players[0]!;
      player.load(ci, clip.objectUrl);
    }
    player.seek(frame);
    if (player.shown >= 0) this.setVisible(player);

    // Neighbour chapter waits in the other element – but never take away the picture on screen.
    const other = this.players.find((p) => p !== player)!;
    if (other === this.visible && player !== this.visible) return;
    const forward = frame >= clip.frames / 2;
    const n = forward ? ci + 1 : ci - 1;
    const neighbour = this.clips[n];
    if (!neighbour || neighbour.state !== "ready" || !neighbour.objectUrl) return;
    if (other.clip !== n) other.load(n, neighbour.objectUrl);
    // continuous footage: the next chapter starts at its 2nd frame (the 1st repeats the join)
    other.seek(forward ? Math.min(1, neighbour.frames - 1) : neighbour.frames - 1);
  }

  /** called by a Player when a seek finished */
  playerShown(player: Player) {
    if (this.disposed) return;
    if (player.clip === this.current) this.setVisible(player);
    this.opts.onChange();
  }

  playerFailed(player: Player, reason: string) {
    const id = player.clip >= 0 ? player.clip + 1 : "?";
    this.fail(`${reason} – Kapitel ${id}`);
  }

  private setVisible(player: Player) {
    if (player.shown < 0) return;
    this.shownG = this.offsets[player.clip]! + player.shown;
    if (this.visible === player) return;
    const clip = this.clips[player.clip]!;
    player.el.style.objectPosition = `${clip.focusX * 100}% ${clip.focusY * 100}%`;
    player.el.classList.add("is-on");
    this.visible?.el.classList.remove("is-on");
    this.visible = player;
  }

  private fail(reason: string) {
    if (this.failed || this.disposed) return;
    this.failed = true;
    this.opts.log?.("[lobby] Video-Film aus:", reason);
    this.opts.onFatal(reason);
  }

  // ---------- downloads

  private pick() {
    let best = -1, bestD = Infinity;
    this.clips.forEach((c, i) => {
      if (c.state !== "idle") return;
      // forward first: visitors mostly scroll down
      const d = i >= this.current ? i - this.current : this.current - i + 0.5;
      if (!this.opts.loadAll && d > 1) return;
      if (d < bestD) { bestD = d; best = i; }
    });
    return best;
  }

  private schedule() {
    if (this.disposed || this.failed) return;
    let free = this.opts.concurrency - this.loadingCount;
    while (free > 0) {
      const i = this.pick();
      if (i < 0) break;
      void this.download(i);
      free--;
    }
  }

  private async download(i: number) {
    const clip = this.clips[i]!;
    clip.state = "loading";
    clip.loaded = 0;
    const controller = new AbortController();
    clip.controller = controller;
    try {
      const response = await fetch(clip.url, { signal: controller.signal });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      if ((response.headers.get("content-type") ?? "").includes("text/html")) throw new Error("Datei fehlt");
      const parts: BlobPart[] = [];
      const reader = response.body?.getReader();
      if (reader) {
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          parts.push(value);
          clip.loaded += value.byteLength;
          this.opts.onBytes?.();
        }
      } else {
        const buffer = await response.arrayBuffer();
        parts.push(buffer);
        clip.loaded = buffer.byteLength;
      }
      if (this.disposed) return;
      const blob = new Blob(parts, { type: "video/mp4" });
      if (blob.size < 1024) throw new Error("Datei zu klein");
      clip.objectUrl = URL.createObjectURL(blob);
      clip.loaded = blob.size;
      clip.state = "ready";
      this.opts.onChange();
    } catch (error) {
      if (this.disposed) return;
      const message = error instanceof Error ? error.message : String(error);
      clip.loaded = 0;
      clip.tries++;
      if (clip.tries < 3) {
        clip.state = "idle";
        this.opts.log?.(`[lobby] Video ${i + 1} neu laden (${message})`);
        window.setTimeout(() => this.schedule(), 1200 * clip.tries);
        return;
      }
      clip.state = "failed";
      this.fail(`Video ${i + 1} lädt nicht: ${message}`);
      return;
    } finally {
      clip.controller = undefined;
    }
    this.schedule();
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    for (const p of this.players) p.dispose();
    for (const c of this.clips) {
      c.controller?.abort();
      if (c.objectUrl) URL.revokeObjectURL(c.objectUrl);
      c.objectUrl = undefined;
    }
  }
}

/** Can this browser play our MP4 (H.264)? */
export function canPlayFilmVideo() {
  try {
    const v = document.createElement("video");
    return !!v.canPlayType && v.canPlayType('video/mp4; codecs="avc1.640028"') !== "";
  } catch {
    return false;
  }
}
