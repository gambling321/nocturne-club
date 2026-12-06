import { useEffect, useRef, useState } from "react";

type Props = {
  /** Full intro (once per session): wordmark fades in on black, then reveals the first frame. */
  play: boolean;
  /** First frames are decoded. */
  ready: boolean;
  /** 0..1 loading progress for the brass line. */
  progress: number;
};

const MIN_INTRO_MS = 2300;
const LOADER_DELAY_MS = 220;
const MAX_WAIT_MS = 9000;
const FADE_MS = 900;

/**
 * Black curtain over the film: intro on the first visit of the session, otherwise a minimal
 * loading screen (logo + brass line) that only appears if loading takes noticeable time.
 * Any key, tap, wheel or scroll skips it. It never blocks the page for longer than MAX_WAIT_MS.
 */
export function Intro({ play, ready, progress }: Props) {
  const [state, setState] = useState<"waiting" | "shown" | "leaving" | "gone">(play ? "shown" : "waiting");
  const [minDone, setMinDone] = useState(!play);
  const stateRef = useRef(state);
  stateRef.current = state;

  // Minimum intro time / delayed loader / hard timeout.
  useEffect(() => {
    const timers: number[] = [];
    if (play) timers.push(window.setTimeout(() => setMinDone(true), MIN_INTRO_MS));
    else timers.push(window.setTimeout(() => setState((s) => (s === "waiting" ? "shown" : s)), LOADER_DELAY_MS));
    timers.push(window.setTimeout(() => setState((s) => (s === "gone" ? s : "leaving")), MAX_WAIT_MS));
    return () => timers.forEach(clearTimeout);
  }, [play]);

  // Ready -> leave (after the intro's minimum time).
  useEffect(() => {
    if (!ready || !minDone) return;
    setState((s) => (s === "waiting" ? "gone" : s === "shown" ? "leaving" : s));
  }, [ready, minDone]);

  // Leaving -> gone after the fade.
  useEffect(() => {
    if (state !== "leaving") return;
    const id = window.setTimeout(() => setState("gone"), FADE_MS + 50);
    return () => clearTimeout(id);
  }, [state]);

  // Skip on any interaction.
  useEffect(() => {
    if (state !== "shown") return;
    const skip = () => { if (stateRef.current === "shown") setState("leaving"); };
    const events = ["keydown", "pointerdown", "wheel", "touchstart", "scroll"] as const;
    events.forEach((type) => addEventListener(type, skip, { passive: true, once: true }));
    return () => events.forEach((type) => removeEventListener(type, skip));
  }, [state]);

  if (state === "gone" || state === "waiting") return null;
  return (
    <div className="nc-intro" data-state={state} data-play={play ? "" : undefined} aria-hidden="true">
      <div className="nc-intro-inner">
        <p className="nc-intro-mark">NOCTURNE CLUB</p>
        <span className="nc-intro-line"><i style={{ transform: `scaleX(${Math.max(0.04, Math.min(1, progress))})` }} /></span>
        {play && <p className="nc-intro-hint">Tippen oder eine Taste drücken, um direkt einzutreten</p>}
      </div>
    </div>
  );
}
