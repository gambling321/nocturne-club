import { useEffect, useMemo, useState, type ReactNode } from "react";
import { FrameLobby, LobbyBoundary, type FrameMode } from "../lobby/FrameLobby";
import { StaticGameList, StaticLobby } from "../lobby/StaticLobby";
import { GameOverview } from "../lobby/GameOverview";
import { lobbyGames } from "../lobby/games";
import type { FramesManifest } from "../lobby/frames";
import { loadManifest } from "../lobby/engine/manifest";
import { errorText, issues, readForceFilm, writeForceFilm, type LobbyIssue } from "../lobby/engine/issue";
import { placeholderManifest } from "../lobby/engine/placeholder";
import { detectDevice, prefersReducedMotion, readLobbyFlags } from "../lobby/engine/device";

const BASE = import.meta.env.BASE_URL;

type ManifestState = { status: "loading" } | { status: "done"; manifest: FramesManifest | null; error?: string };

function useReducedMotion(forced: boolean) {
  const [reduced, setReduced] = useState(() => forced || prefersReducedMotion());
  useEffect(() => {
    if (forced) return;
    let media: MediaQueryList | undefined;
    try { media = matchMedia("(prefers-reduced-motion: reduce)"); } catch { return; }
    const sync = () => setReduced(media!.matches);
    media.addEventListener?.("change", sync);
    return () => media?.removeEventListener?.("change", sync);
  }, [forced]);
  return reduced;
}

/**
 * Lobby = [intro once per session] -> scroll film (or static lobby) -> editorial game overview (#spiele).
 * Modes:
 *  - valid public/frames/frames.json          -> real frames
 *  - no manifest + (dev or ?placeholder=1)    -> procedural placeholder frames
 *  - no manifest in production                -> StaticLobby
 *  - reduced motion / deviceMemory <= 2 / no canvas / repeated frame failures / crash / nothing drawn -> StaticLobby
 * Whenever the static lobby replaces the film, it says why (code NC-xx, see engine/issue.ts).
 */
export function Lobby() {
  const flags = useMemo(() => readLobbyFlags(typeof location !== "undefined" ? location.search : ""), []);
  const device = useMemo(() => detectDevice(flags), [flags]);
  const reduced = useReducedMotion(flags.reduced);
  const [state, setState] = useState<ManifestState>({ status: "loading" });
  const [fatal, setFatal] = useState<LobbyIssue | null>(null);
  const [force, setForce] = useState(() => readForceFilm());

  useEffect(() => {
    let active = true;
    loadManifest(`${BASE}frames/frames.json`).then(({ manifest, error }) => {
      if (active) setState({ status: "done", manifest, error });
    });
    return () => { active = false; };
  }, []);

  const startAnyway = () => {
    writeForceFilm();
    setForce(true);
  };

  const manifest = state.status === "done" ? state.manifest : null;

  const posters = useMemo(() => {
    if (!manifest) return undefined;
    const map: Record<string, string> = {};
    for (const chapter of manifest.chapters) {
      if (!chapter.route || !chapter.cover) continue;
      const game = lobbyGames.find((g) => g.route === chapter.route);
      if (game) map[game.id] = `${BASE}${chapter.cover}`;
    }
    return Object.keys(map).length ? map : undefined;
  }, [manifest]);

  const staticPoster = manifest?.chapters[0]?.poster ? `${BASE}${manifest.chapters[0].poster}` : undefined;

  let film: ReactNode;
  let issue: LobbyIssue | null = null;
  if (state.status === "loading") {
    film = <div className="nc-film-pending" aria-hidden="true" />;
  } else {
    const placeholderAllowed = import.meta.env.DEV || flags.placeholder;
    const mode: FrameMode | null = flags.placeholder ? "placeholder" : manifest ? "frames" : placeholderAllowed ? "placeholder" : null;
    // First matching reason wins; preferences (reduced motion, low memory) can be overridden by the visitor.
    issue =
      fatal ??
      (flags.forceStatic ? issues.forced() : null) ??
      (!mode ? issues.manifest(state.error) : null) ??
      (!device.canvas2d ? issues.noCanvas() : null) ??
      (reduced && !force ? issues.reducedMotion() : null) ??
      (device.lowMemory && !force ? issues.lowMemory(flags.lowMemory ? undefined : device.memoryGb) : null);
    film = issue || !mode ? (
      <StaticLobby posterUrl={staticPoster} issue={issue ?? undefined} onStartAnyway={startAnyway} />
    ) : (
      <FrameLobby
        manifest={mode === "placeholder" ? placeholderManifest : manifest!}
        mode={mode}
        device={device}
        flags={flags}
        onFatal={setFatal}
      />
    );
  }

  useEffect(() => {
    if (issue && issue.code !== "NC-01") console.warn(`[lobby] Kamerafahrt aus: ${issue.code} ${issue.reason}`, issue.detail ?? "");
  }, [issue?.code, issue?.detail]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <main className="nc-lobby">
      <LobbyBoundary
        fallback={<StaticLobby posterUrl={staticPoster} issue={fatal ?? issues.crash()} />}
        onError={(error) => setFatal((f) => f ?? issues.crash(errorText(error)))}
      >
        {film}
      </LobbyBoundary>
      <LobbyBoundary fallback={<StaticGameList />}>
        <GameOverview posters={posters} />
      </LobbyBoundary>
    </main>
  );
}
