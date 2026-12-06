// Thin React layer over the scroll engine: renders the sticky stage + DOM captions,
// creates the engine in an effect and lets it write styles directly (no per-frame state).
import React, { useEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { frameUrl, type FramesManifest } from "./frames";
import { LobbyEngine, type EngineChapter } from "./engine/engine";
import { createFrameMap, buildLayout } from "./engine/mapping";
import { loadImageFrame, type LoadFn } from "./engine/loader";
import { createPlaceholderSource } from "./engine/placeholder";
import { readSession, requestIdle, writeSession, type DeviceProfile, type LobbyFlags } from "./engine/device";
import { jumpToGames } from "./engine/jump";
import { Intro } from "./Intro";
import "./lobby.css";

export type FrameMode = "frames" | "placeholder";

type Props = {
  manifest: FramesManifest;
  mode: FrameMode;
  device: DeviceProfile;
  flags: LobbyFlags;
  /** Called when the film cannot work (too many failed frames, no canvas). Parent shows StaticLobby. */
  onFatal: (reason: string) => void;
};

const INTRO_KEY = "nc-intro-seen";
const BASE = import.meta.env.BASE_URL;
const devLog = import.meta.env.DEV ? (...args: unknown[]) => console.warn(...args) : undefined;

function failingLoad(): LoadFn {
  return () => Promise.reject(new Error("Testfehler (?lobby=failframes)"));
}

export function FrameLobby({ manifest, mode, device, flags, onFatal }: Props) {
  if (flags.crash) throw new Error("Lobby-Testfehler (?lobby=crash)");

  const rootRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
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
  const [playIntro] = useState(() => flags.intro || readSession(INTRO_KEY) !== "1");

  const chapters = manifest.chapters;
  const sets = useMemo(() => chapters.map((c) => (device.mobileSet ? c.mobile : c.desktop)), [chapters, device.mobileSet]);
  const totalVh = useMemo(() => chapters.reduce((n, c) => n + c.scrollVh, 0), [chapters]);
  const ticks = useMemo(() => {
    const layout = buildLayout(chapters.map((c) => c.scrollVh));
    return layout.starts.slice(1).map((s) => s / layout.total);
  }, [chapters]);
  const firstFrame = mode === "frames" && sets[0] ? frameUrl(sets[0], 0, BASE) : undefined;

  useEffect(() => {
    if (playIntro) writeSession(INTRO_KEY, "1");
  }, [playIntro]);

  useEffect(() => {
    const root = rootRef.current, stage = stageRef.current, canvas = canvasRef.current;
    if (!root || !stage || !canvas || !chapters.length) return;

    const engineChapters: EngineChapter[] = chapters.map((c, i) => ({
      id: c.id,
      title: c.title,
      count: sets[i]!.count,
      scrollVh: c.scrollVh,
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
    if (flags.failFrames) load = failingLoad();
    else if (mode === "placeholder") {
      load = createPlaceholderSource(
        engineChapters.map((c) => ({ id: c.id, title: c.title, count: c.count })),
        device.mobileSet ? { width: 560, height: 315 } : { width: 800, height: 450 },
      );
    } else {
      load = (g, signal) => {
        let ci = 0;
        while (ci < offsets.length - 1 && g >= offsets[ci + 1]!) ci++;
        return loadImageFrame(frameUrl(sets[ci]!, g - offsets[ci]!, BASE), signal);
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
        },
        {
          chapters: engineChapters,
          load,
          budget: device.constrained ? 40 : device.mobileSet ? 70 : 64, // 64 x 1600px-Frames ≈ 370 MB statt ≈ 800 MB bei 140
          concurrency: mode === "placeholder" ? 2 : device.mobileSet ? 4 : 6,
          prefetch: device.mobileSet ? 6 : 12,
          dpr: device.dpr,
          mode: `${mode} · ${device.mobileSet ? "mobile" : "desktop"} set`,
          idle: requestIdle,
          onReady: () => setReady(true),
          onProgress: (f) => setLoadProgress(f),
          onFatal: (reason) => fatalRef.current(reason),
          log: devLog,
        },
      );
      engine.start();
    } catch (error) {
      devLog?.("[lobby] Engine-Start fehlgeschlagen", error);
      fatalRef.current("Engine konnte nicht starten");
      return;
    }
    engineRef.current = engine;
    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, [chapters, sets, mode, device, flags.failFrames]);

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

        <div className="nc-captions">
          {chapters.map((c, i) => {
            const Heading = i === 0 ? "h1" : "h2";
            const isLast = i === chapters.length - 1;
            return (
              <div key={c.id} className="nc-caption" ref={(el) => { captionRefs.current[i] = el; }}>
                <Heading className="nc-caption-title">{c.title}</Heading>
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
      <Intro play={playIntro} ready={ready} progress={loadProgress} />
    </section>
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
