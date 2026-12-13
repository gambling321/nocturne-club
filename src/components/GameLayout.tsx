import { ArrowLeft, CircleHelp, Maximize2, Minimize2 } from "lucide-react";
import { Link } from "react-router-dom";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useViewMode } from "./ViewMode";

interface GameLayoutProps {
  eyebrow: string;
  title: string;
  description: string;
  rules: ReactNode;
  children: ReactNode;
  /** table games: the table uses the full width, rules go below */
  wide?: boolean;
  /** back link (default: the lobby) */
  back?: { to: string; label: string };
}

type FsDocument = Document & { webkitFullscreenElement?: Element | null; webkitExitFullscreen?: () => Promise<void> | void };
type FsElement = HTMLElement & { webkitRequestFullscreen?: () => Promise<void> | void };

const fullscreenElement = () => document.fullscreenElement ?? (document as FsDocument).webkitFullscreenElement ?? null;

/** Fullscreen for the game panel. Where the browser has no fullscreen for elements (iPhone),
 *  the panel is laid over the whole page instead. */
function useFullscreen(ref: React.RefObject<HTMLElement | null>) {
  const [native, setNative] = useState(false);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const sync = () => setNative(!!ref.current && fullscreenElement() === ref.current);
    document.addEventListener("fullscreenchange", sync);
    document.addEventListener("webkitfullscreenchange", sync);
    return () => {
      document.removeEventListener("fullscreenchange", sync);
      document.removeEventListener("webkitfullscreenchange", sync);
    };
  }, [ref]);

  useEffect(() => {
    if (!fallback) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setFallback(false); };
    document.documentElement.classList.add("nc-fs-lock");
    window.addEventListener("keydown", onKey);
    return () => {
      document.documentElement.classList.remove("nc-fs-lock");
      window.removeEventListener("keydown", onKey);
    };
  }, [fallback]);

  const enter = async () => {
    const el = ref.current as FsElement | null;
    if (!el) return;
    const request = el.requestFullscreen?.bind(el) ?? el.webkitRequestFullscreen?.bind(el);
    if (!request) {
      setFallback(true);
      return;
    }
    try {
      // some embedded browsers never answer the request: give up after a moment and use the overlay
      await Promise.race([request(), new Promise((resolve) => setTimeout(resolve, 700))]);
    } catch {
      /* refused: overlay below */
    }
    if (fullscreenElement() !== el) setFallback(true);
  };
  const exit = async () => {
    if (fallback) setFallback(false);
    if (fullscreenElement()) {
      const doc = document as FsDocument;
      try {
        if (document.exitFullscreen) await document.exitFullscreen();
        else await doc.webkitExitFullscreen?.();
      } catch { /* already left */ }
    }
  };
  return { active: native || fallback, fallback, enter, exit };
}

/** set when the view is switched while in fullscreen, so the newly shown view opens in fullscreen too */
let carryFullscreen = false;

export function GameLayout({ eyebrow, title, description, rules, children, wide = false, back }: GameLayoutProps) {
  const panelRef = useRef<HTMLElement>(null);
  const fs = useFullscreen(panelRef);
  const view = useViewMode();
  const mode = view?.mode;
  const fsRef = useRef(fs);
  fsRef.current = fs;

  // Both views of a game stay mounted; only the visible one may be in fullscreen.
  useEffect(() => {
    const shown = panelRef.current?.closest("[data-view]")?.getAttribute("data-view") === mode;
    if (!shown) {
      if (fsRef.current.active) {
        carryFullscreen = true;
        void fsRef.current.exit();
      }
      return;
    }
    // wait for the other view to leave fullscreen first
    const timer = window.setTimeout(() => {
      if (!carryFullscreen) return;
      carryFullscreen = false;
      void fsRef.current.enter();
    }, 150);
    return () => window.clearTimeout(timer);
  }, [mode]);

  return (
    <main className="game-page">
      <div className="game-heading content-width">
        <Link className="back-link" to={back?.to ?? "/"}><ArrowLeft size={16} /> {back?.label ?? "Zurück zur Lobby"}</Link>
        <div>
          <span className="eyebrow">{eyebrow}</span>
          <h1>{title}</h1>
          <p>{description}</p>
        </div>
      </div>
      <div className={`game-grid content-width ${wide ? "is-wide" : ""}`}>
        <section
          ref={panelRef}
          className={`game-table ${fs.active ? "is-fullscreen" : ""} ${fs.fallback ? "is-fullscreen-fallback" : ""}`}
          aria-label={`${title} Spieltisch`}
        >
          <div className="game-toolbar">
            {view ? (
              <div className="view-switch" role="group" aria-label="Ansicht wählen">
                <button type="button" aria-pressed={view.mode === "table"} onClick={() => view.setMode("table")}>Tisch-Ansicht</button>
                <button type="button" aria-pressed={view.mode === "classic"} onClick={() => view.setMode("classic")}>Klassisch</button>
              </div>
            ) : <span />}
            {fs.active && <strong className="game-toolbar-title">{title}</strong>}
            <button type="button" className="fs-button" onClick={() => void (fs.active ? fs.exit() : fs.enter())} aria-label={fs.active ? "Vollbild beenden" : "Vollbild"}>
              {fs.active ? <Minimize2 size={16} aria-hidden="true" /> : <Maximize2 size={16} aria-hidden="true" />}
              <span>{fs.active ? "Vollbild beenden" : "Vollbild"}</span>
            </button>
          </div>
          {children}
        </section>
        <aside className="game-aside">
          <section className="rule-card">
            <h2><CircleHelp size={18} /> So spielt man</h2>
            <div className="rule-card-content">{rules}</div>
          </section>
          <section className="demo-card">
            <span className="demo-dot" aria-hidden="true" />
            <div><strong>Private Demo</strong><br />Nur virtuelle Tokens – kein Echtgeldwert.</div>
          </section>
        </aside>
      </div>
    </main>
  );
}
