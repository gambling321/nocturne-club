// "Tisch-Ansicht" (rendered table) vs. "Klassisch" (the earlier simple view) for the reworked games.
// The choice is remembered on this device for all games.
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type ViewMode = "table" | "classic";
type Ctx = { mode: ViewMode; setMode: (mode: ViewMode) => void };

const ViewModeContext = createContext<Ctx | null>(null);
const KEY = "nc-view";
const EVENT = "nc-view-change";

function read(): ViewMode {
  try {
    return localStorage.getItem(KEY) === "classic" ? "classic" : "table";
  } catch {
    return "table";
  }
}

function useStoredMode(): Ctx {
  const [mode, setState] = useState<ViewMode>(read);
  useEffect(() => {
    const sync = () => setState(read());
    window.addEventListener(EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  const setMode = (next: ViewMode) => {
    try {
      localStorage.setItem(KEY, next);
    } catch {
      /* private mode: only for this visit */
    }
    setState(next);
    window.dispatchEvent(new Event(EVENT));
  };
  return { mode, setMode };
}

/** Route element for a game that has both views. A view stays mounted once it was shown, so switching in the
 *  middle of a round does not lose the round (the stake is already taken from the balance). */
export function Switchable({ table, classic }: { table: ReactNode; classic: ReactNode }) {
  const ctx = useStoredMode();
  const [seen, setSeen] = useState<Record<ViewMode, boolean>>({ table: ctx.mode === "table", classic: ctx.mode === "classic" });
  useEffect(() => {
    setSeen((current) => (current[ctx.mode] ? current : { ...current, [ctx.mode]: true }));
  }, [ctx.mode]);
  return (
    <ViewModeContext.Provider value={ctx}>
      {(seen.table || ctx.mode === "table") && <div data-view="table" style={{ display: ctx.mode === "table" ? "contents" : "none" }}>{table}</div>}
      {(seen.classic || ctx.mode === "classic") && <div data-view="classic" style={{ display: ctx.mode === "classic" ? "contents" : "none" }}>{classic}</div>}
    </ViewModeContext.Provider>
  );
}

/** null when the current game has only one view. */
export function useViewMode() {
  return useContext(ViewModeContext);
}
