// Thin React layer over the scroll engine: renders the sticky stage + DOM captions,
// creates the engine in an effect and lets it write styles directly (no per-frame state).
import React, { useEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowRight, Gauge, Mouse } from "lucide-react";
import { Link } from "react-router-dom";
import { frameUrl, type FramesManifest } from "./frames";
import { LobbyEngine, type EngineChapter, type EngineVideo } from "./engine/engine";
import { canPlayFilmVideo, type FilmClip } from "./engine/video";
import { createFrameMap, buildLayout } from "./engine/mapping";
import { decodeFrameBlob, loadImageFrame, type LoadFn } from "./engine/loader";
import { FramePrefetcher } from "./engine/prefetch";
import { createPlaceholderSource } from "./engine/placeholder";
import { requestIdle, type DeviceProfile, type LobbyFlags } from "./engine/device";
import { jumpToGames } from "./engine/jump";
import { errorText, issues, type LobbyIssue } from "./engine/issue";
import { Hero } from "./Hero";
import { SpeedNotice, speedNoticeSeen } from "./SpeedNotice";
import "./lobby.css";

export type FrameMode = "frames" | "placeholder";

type Props = {
  manifest: FramesManifest;
  mode: FrameMode;
  device: DeviceProfile;
  flags: LobbyFlags;
  /** Called when the film cannot work (too many failed frames, no canvas, nothing shown). Parent shows StaticLobby with the reason. */
  onFatal: (issue: LobbyIssue) => void;
};

const BASE = import.meta.env.BASE_URL;
const devLog = import.meta.env.DEV ? (...args: unknown[]) => console.warn(...args) : undefined;
/** Visible time without a single drawn frame after which the film gives up (NC-07). */
const WATCHDOG_MS = 25000;

function failingLoad(): LoadFn {
  return () => Promise.reject(new Error("Testfehler (?lobby=failframes)"));
}

/** The video film loads no single pictures. */
const unusedLoad: LoadFn = () => Promise.reject(new Error("Video-Film lädt keine Einzelbilder"));

export function FrameLobby({ manifest, mode, device, flags, onFatal }: Props) {
  if (flags.crash) throw new Error("Lobby-Testfehler (?lobby=crash)");

  const rootRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const videoBoxRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<HTMLElement>(null);
  const captionRefs = useRef<(HTMLDivElement | null)[]>([]);
  const gradeRefs = useRef<(HTMLDivElement | null)[]>([]);
  const debugRef = useRef<HTMLPreElement>(null);
  const engineRef = useRef<LobbyEngine | null>(null);
  const fatalRef = useRef(onFatal);
  fatalRef.current = onFatal;

  const [ready, setReady] = useState(false);
  const [loadProgress, setLoadProgress] = useState(0);
  const [debug, setDebug] = useState(false);
  const [tooFast, setTooFast] = useState(false);
  /** big notice in the middle, only the first time */
  const [bigNotice, setBigNotice] = useState(false);
  /** videos did not work in this browser: use the single pictures instead */
  const [videoFailed, setVideoFailed] = useState(false);

  const chapters = manifest.chapters;
  const sets = useMemo(() => chapters.map((c) => (device.mobileSet ? c.mobile : c.desktop)), [chapters, device.mobileSet]);
  const totalVh = useMemo(() => chapters.reduce((n, c) => n + c.scrollVh, 0), [chapters]);
  const ticks = useMemo(() => {
    const layout = buildLayout(chapters.map((c) => c.scrollVh), chapters.map((c) => c.fadeVh));
    return layout.starts.slice(1).map((s) => s / layout.total);
  }, [chapters]);
  const firstFrame = mode === "frames" && sets[0] ? frameUrl(sets[0], 0, BASE) : undefined;

  // Video film (preferred): every chapter needs a video of the same length for this device.
  const film = useMemo((): { fps: number; clips: FilmClip[] } | null => {
    if (mode !== "frames" || flags.noVideo || flags.failFrames || videoFailed || !chapters.length) return null;
    if (!canPlayFilmVideo()) return null;
    const fps = chapters[0]!.video?.fps;
    if (!fps) return null;
    const clips: FilmClip[] = [];
    for (const c of chapters) {
      const file = device.mobileSet ? c.video?.mobile : c.video?.desktop;
      if (!file || c.video!.fps !== fps) return null;
      clips.push({
        url: flags.failVideo ? `${BASE}film/fehlt-${c.id}.mp4` : `${BASE}${file.src}`,
        frames: file.frames,
        bytes: file.bytes,
        focusX: c.focusX,
        focusY: c.focusY,
      });
    }
    return { fps, clips };
  }, [chapters, mode, device.mobileSet, flags.noVideo, flags.failFrames, flags.failVideo, videoFailed]);

  useEffect(() => {
    const root = rootRef.current, stage = stageRef.current, canvas = canvasRef.current;
    if (!root || !stage || !canvas || !chapters.length) return;

    const engineChapters: EngineChapter[] = chapters.map((c, i) => ({
      id: c.id,
      title: c.title,
      count: sets[i]!.count,
      scrollVh: c.scrollVh,
      fadeVh: c.fadeVh,
      map: createFrameMap(c.holds, c.speed),
      captionIn: c.captionIn,
      captionOut: c.captionOut,
      focusX: c.focusX,
      focusY: c.focusY,
    }));
    const offsets: number[] = [];
    let total = 0;
    for (const c of engineChapters) { offsets.push(total); total += c.count; }

    let load: LoadFn;
    let prefetcher: FramePrefetcher | null = null;
    let lagTimer = 0;
    let video: EngineVideo | undefined;
    if (film) {
      load = unusedLoad;
      video = {
        clips: film.clips,
        fps: film.fps,
        // data saver / slow connection: only the chapters around the visitor, otherwise everything at once
        loadAll: !device.constrained,
        concurrency: 2,
        onFail: (reason) => {
          devLog?.("[lobby] Videos gehen nicht, Einzelbilder stattdessen:", reason);
          setVideoFailed(true);
        },
      };
    } else if (flags.failFrames) load = failingLoad();
    else if (mode === "placeholder") {
      load = createPlaceholderSource(
        engineChapters.map((c) => ({ id: c.id, title: c.title, count: c.count })),
        device.mobileSet ? { width: 560, height: 315 } : { width: 800, height: 450 },
      );
    } else {
      const urlOf = (g: number) => {
        let ci = 0;
        while (ci < offsets.length - 1 && g >= offsets[ci + 1]!) ci++;
        return frameUrl(sets[ci]!, g - offsets[ci]!, BASE);
      };
      // Download the files far ahead (cheap, compressed); decode only a small window around the playhead.
      const pf = new FramePrefetcher({
        total,
        url: urlOf,
        ahead: device.constrained ? 60 : device.mobileSet ? 160 : 240,
        behind: device.constrained ? 10 : 40,
        concurrency: device.constrained ? 3 : device.mobileSet ? 6 : 8,
        maxBytes: (device.constrained ? 12 : device.mobileSet ? 30 : 70) * 1024 * 1024,
      });
      prefetcher = pf;
      if (import.meta.env.DEV) (window as unknown as { __ncPrefetch?: unknown }).__ncPrefetch = pf; // Messungen im Dev-Modus
      load = async (g, signal) => {
        const url = urlOf(g);
        let blob: Blob;
        try {
          blob = await pf.take(g, signal);
        } catch (error) {
          if (signal.aborted || (error instanceof Error && error.name === "AbortError")) throw error;
          return loadImageFrame(url, signal);
        }
        return decodeFrameBlob(blob, url, signal);
      };
    }

    let engine: LobbyEngine;
    try {
      engine = new LobbyEngine(
        {
          root, stage, canvas,
          captions: captionRefs.current,
          grades: gradeRefs.current,
          progress: progressRef.current,
          videoBox: videoBoxRef.current,
        },
        {
          chapters: engineChapters,
          load,
          // Full-HD-Frame ≈ 8 MB, Mobil (960px) ≈ 2 MB im Speicher: 64 × Full HD ≈ 530 MB, schwache Geräte 40 ≈ 330 MB.
          budget: device.constrained ? 40 : device.mobileSet ? 90 : device.lowEnd ? 40 : 64,
          concurrency: mode === "placeholder" ? 2 : device.mobileSet ? 4 : 6,
          prefetch: device.mobileSet ? 6 : 12,
          dpr: device.dpr,
          mode: `${video ? "video" : mode} · ${device.mobileSet ? "mobile" : "desktop"} set`,
          video,
          idle: requestIdle,
          onFocus: prefetcher ? (g, dir) => prefetcher!.focus(g, dir) : undefined,
          onLag: (behind) => {
            window.clearTimeout(lagTimer);
            if (behind) {
              setTooFast(true);
              if (!speedNoticeSeen()) setBigNotice(true);
            }
            else lagTimer = window.setTimeout(() => setTooFast(false), 1500); // stays a moment after catching up
          },
          onReady: () => setReady(true),
          onProgress: (f) => setLoadProgress(f),
          onFatal: (reason) => fatalRef.current(issues.frames(reason)),
          log: devLog,
        },
      );
      engine.start();
    } catch (error) {
      prefetcher?.dispose();
      devLog?.("[lobby] Engine-Start fehlgeschlagen", error);
      const text = errorText(error);
      fatalRef.current(/canvas/i.test(text) ? issues.noCanvas(text) : issues.crash(`Start: ${text}`));
      return;
    }
    engineRef.current = engine;

    // Watchdog: count only time the tab is visible (background tabs pause loading and drawing).
    let visibleMs = 0;
    const watchdog = window.setInterval(() => {
      const health = engine.health();
      if (health.drawn) { clearInterval(watchdog); return; }
      if (document.visibilityState === "visible") visibleMs += 1000;
      if (visibleMs < WATCHDOG_MS) return;
      clearInterval(watchdog);
      const detail = `geladen: ${health.loaded}, fehlgeschlagen: ${health.failed}${health.lastError ? `, letzter Fehler: ${health.lastError}` : ""}`;
      fatalRef.current(issues.timeout(detail));
    }, 1000);
    if (import.meta.env.DEV) (window as unknown as { __ncEngine?: unknown }).__ncEngine = engine; // Messungen im Dev-Modus
    return () => {
      clearInterval(watchdog);
      engine.destroy();
      prefetcher?.dispose();
      window.clearTimeout(lagTimer);
      setTooFast(false);
      engineRef.current = null;
    };
  }, [chapters, sets, mode, device, flags.failFrames, film]);

  // Debug overlay (dev only): key D.
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "d" && e.key !== "D") return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return;
      setDebug((on) => !on);
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, []);
  useEffect(() => {
    engineRef.current?.setDebugElement(debug ? debugRef.current : null);
  }, [debug]);

  return (
    <>
    <Hero ready={ready} progress={loadProgress} />
    {bigNotice && <SpeedNotice onClose={() => setBigNotice(false)} />}
    <section
      ref={rootRef}
      className="nc-film"
      data-ready={ready ? "" : undefined}
      style={{ "--nc-scroll-vh": totalVh } as React.CSSProperties}
      aria-label="Rundgang durch den Club"
    >
      <div ref={stageRef} className="nc-stage">
        {firstFrame && (
          <img
            className="nc-poster"
            src={firstFrame}
            alt=""
            fetchPriority="high"
            decoding="async"
            style={{ objectPosition: `${chapters[0]!.focusX * 100}% ${chapters[0]!.focusY * 100}%` }}
          />
        )}
        <canvas ref={canvasRef} className="nc-canvas" aria-hidden="true" />
        <div ref={videoBoxRef} className="nc-videos" aria-hidden="true" />
        <div className="nc-grades" aria-hidden="true">
          {chapters.map((c, i) => (
            <div
              key={c.id}
              className="nc-grade"
              ref={(el) => { gradeRefs.current[i] = el; }}
              style={c.tint ? { backgroundColor: c.tint } : undefined}
            />
          ))}
        </div>
        <div className="nc-vignette" aria-hidden="true" />
        {!device.lowEnd && <div className="nc-grain" aria-hidden="true" />}

        <a className="nc-skip" href="#spiele" onClick={jumpToGames}>
          Direkt zu den Spielen <ArrowDown size={15} aria-hidden="true" />
        </a>

        <div className={`nc-speed-hint ${tooFast ? "is-warn" : ""}`} role="status" aria-live="polite">
          {tooFast ? (
            <>
              <Gauge size={16} aria-hidden="true" />
              <span><strong>Du scrollst zu schnell</strong> Der Film lädt kurz nach – bitte langsamer scrollen.</span>
            </>
          ) : (
            <>
              <Mouse size={15} aria-hidden="true" />
              <span>Bitte langsam scrollen</span>
            </>
          )}
        </div>

        <div className="nc-captions">
          {chapters.map((c, i) => {
            const isLast = i === chapters.length - 1;
            return (
              <div key={c.id} className="nc-caption" ref={(el) => { captionRefs.current[i] = el; }}>
                <h2 className="nc-caption-title">{c.title}</h2>
                {c.caption && <p className="nc-caption-text">{c.caption}</p>}
                {c.route ? (
                  <Link className="nc-caption-link" to={c.route}>
                    Spiel entdecken <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                ) : isLast ? (
                  <a className="nc-caption-link" href="#spiele" onClick={jumpToGames}>
                    Alle Spiele ansehen <ArrowDown size={16} aria-hidden="true" />
                  </a>
                ) : null}
              </div>
            );
          })}
        </div>

        <div className="nc-progress" aria-hidden="true">
          <i ref={progressRef} />
          {ticks.map((t, i) => <b key={i} style={{ top: `${t * 100}%` }} />)}
        </div>

        {debug && <pre ref={debugRef} className="nc-debug" />}
      </div>
    </section>
    </>
  );
}

type BoundaryProps = { children: React.ReactNode; fallback: React.ReactNode; onError?: (error: unknown) => void };

/** A crash in the lobby must never block the games: render the fallback instead. */
export class LobbyBoundary extends React.Component<BoundaryProps, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    devLog?.("[lobby] Fehler abgefangen, statische Lobby aktiv", error);
    this.props.onError?.(error);
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
