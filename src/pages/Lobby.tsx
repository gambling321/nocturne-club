import { useEffect, useMemo, useState, type ReactNode } from "react";
import { FrameLobby, LobbyBoundary, type FrameMode } from "../lobby/FrameLobby";
import { StaticGameList, StaticLobby } from "../lobby/StaticLobby";
import { GameOverview } from "../lobby/GameOverview";
import { lobbyGames } from "../lobby/games";
import type { FramesManifest } from "../lobby/frames";
import { fetchManifest } from "../lobby/engine/manifest";
import { placeholderManifest } from "../lobby/engine/placeholder";
import { detectDevice, prefersReducedMotion, readLobbyFlags } from "../lobby/engine/device";

const BASE = import.meta.env.BASE_URL;

type ManifestState = { status: "loading" } | { status: "done"; manifest: FramesManifest | null };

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
 *  - reduced motion / deviceMemory <= 2 / no canvas / repeated frame failures / crash -> StaticLobby
 */
export function Lobby() {
  const flags = useMemo(() => readLobbyFlags(typeof location !== "undefined" ? location.search : ""), []);
  const device = useMemo(() => detectDevice(flags), [flags]);
  const reduced = useReducedMotion(flags.reduced);
  const [state, setState] = useState<ManifestState>({ status: "loading" });
  const [fatal, setFatal] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchManifest(`${BASE}frames/frames.json`).then((manifest) => {
      if (active) setState({ status: "done", manifest });
    });
    return () => { active = false; };
  }, []);

  const manifest = state.status === "done" ? state.manifest : null;

  const posters = useMemo(() => {
    if (!manifest) return undefined;
    const map: Record<string, string> = {};
    for (const chapter of manifest.chapters) {
      if (!chapter.route || !chapter.poster) continue;
      const game = lobbyGames.find((g) => g.route === chapter.route);
      if (game) map[game.id] = `${BASE}${chapter.poster}`;
    }
    return Object.keys(map).length ? map : undefined;
  }, [manifest]);

  const staticPoster = manifest?.chapters[0]?.poster ? `${BASE}${manifest.chapters[0].poster}` : undefined;

  useEffect(() => {
    if (fatal && import.meta.env.DEV) console.warn("[lobby] Statische Lobby:", fatal);
  }, [fatal]);

  let film: ReactNode;
  if (state.status === "loading") {
    film = <div className="nc-film-pending" aria-hidden="true" />;
  } else {
    const placeholderAllowed = import.meta.env.DEV || flags.placeholder;
    const mode: FrameMode | null = flags.placeholder ? "placeholder" : manifest ? "frames" : placeholderAllowed ? "placeholder" : null;
    const useStatic = !mode || fatal || flags.forceStatic || reduced || device.lowMemory || !device.canvas2d;
    film = useStatic || !mode ? (
      <StaticLobby posterUrl={staticPoster} />
    ) : (
      <FrameLobby
        manifest={mode === "placeholder" ? placeholderManifest : manifest!}
        mode={mode}
        device={device}
        flags={flags}
        onFatal={(reason) => setFatal(reason)}
      />
    );
  }

  return (
    <main className="nc-lobby">
      <LobbyBoundary fallback={<StaticLobby posterUrl={staticPoster} />}>{film}</LobbyBoundary>
      <LobbyBoundary fallback={<StaticGameList />}>
        <GameOverview posters={posters} />
      </LobbyBoundary>
    </main>
  );
}
