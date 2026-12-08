// Why the scroll film is not shown on this device. Every reason has a short code, so a visitor
// can report it ("NC-05") and we know exactly which check failed.

export type IssueCode = "NC-01" | "NC-02" | "NC-03" | "NC-04" | "NC-05" | "NC-06" | "NC-07" | "NC-09";

export type LobbyIssue = {
  code: IssueCode;
  /** Plain-language reason. */
  reason: string;
  /** Technical detail (error message), optional. */
  detail?: string;
  /** The visitor may start the film anyway (only for preferences, not for real errors). */
  canForce?: boolean;
};

export const issues = {
  reducedMotion: (): LobbyIssue => ({
    code: "NC-01",
    reason: "Auf deinem Gerät ist „Bewegung reduzieren“ bzw. „Animationen aus“ eingestellt. Deshalb zeigen wir die ruhige Version ohne Kamerafahrt.",
    canForce: true,
  }),
  lowMemory: (gb?: number): LobbyIssue => ({
    code: "NC-02",
    reason: "Dein Gerät meldet sehr wenig Arbeitsspeicher. Die Kamerafahrt könnte es überlasten.",
    detail: gb !== undefined ? `Arbeitsspeicher laut Browser: ${gb} GB` : undefined,
    canForce: true,
  }),
  noCanvas: (detail?: string): LobbyIssue => ({
    code: "NC-03",
    reason: "Dein Browser erlaubt kein Zeichnen auf der Seite (Canvas). Das passiert oft durch Datenschutz- oder Anti-Fingerprinting-Einstellungen.",
    detail,
  }),
  manifest: (detail?: string): LobbyIssue => ({
    code: "NC-04",
    reason: "Die Daten für die Kamerafahrt konnten nicht geladen werden.",
    detail,
  }),
  frames: (detail?: string): LobbyIssue => ({
    code: "NC-05",
    reason: "Die Bilder der Kamerafahrt konnten nicht geladen werden.",
    detail,
  }),
  crash: (detail?: string): LobbyIssue => ({
    code: "NC-06",
    reason: "In der Kamerafahrt ist ein Programmfehler passiert.",
    detail,
  }),
  timeout: (detail?: string): LobbyIssue => ({
    code: "NC-07",
    reason: "Die Kamerafahrt hat nach 25 Sekunden noch kein Bild gezeigt (Verbindung zu langsam oder Bilder blockiert).",
    detail,
  }),
  forced: (): LobbyIssue => ({
    code: "NC-09",
    reason: "Testmodus: Die ruhige Version wurde über die Adresse (?lobby=static) erzwungen.",
  }),
};

export function errorText(error: unknown) {
  if (error instanceof Error) return error.message || error.name;
  try { return String(error); } catch { return "unbekannter Fehler"; }
}

/** Short browser / OS / screen summary for the error box (no personal data). */
export function environmentSummary() {
  if (typeof navigator === "undefined") return "";
  const ua = navigator.userAgent;
  const browser =
    /Edg\/(\d+)/.exec(ua)?.[0]?.replace("Edg/", "Edge ") ??
    /OPR\/(\d+)/.exec(ua)?.[0]?.replace("OPR/", "Opera ") ??
    /SamsungBrowser\/(\d+)/.exec(ua)?.[0]?.replace("SamsungBrowser/", "Samsung Internet ") ??
    /Firefox\/(\d+)/.exec(ua)?.[0]?.replace("Firefox/", "Firefox ") ??
    /CriOS\/(\d+)/.exec(ua)?.[0]?.replace("CriOS/", "Chrome iOS ") ??
    /Chrome\/(\d+)/.exec(ua)?.[0]?.replace("Chrome/", "Chrome ") ??
    (/Version\/(\d+(\.\d+)?).*Safari/.exec(ua) ? `Safari ${/Version\/(\d+(\.\d+)?)/.exec(ua)![1]}` : "Browser ?");
  const os =
    /iPhone|iPad|iPod/.test(ua) ? `iOS ${/OS (\d+)_(\d+)/.exec(ua)?.slice(1, 3).join(".") ?? ""}`.trim() :
    /Android (\d+)/.exec(ua)?.[0] ??
    (/Windows/.test(ua) ? "Windows" : /Mac OS X/.test(ua) ? "macOS" : /Linux/.test(ua) ? "Linux" : "System ?");
  const w = typeof innerWidth === "number" ? innerWidth : 0;
  const h = typeof innerHeight === "number" ? innerHeight : 0;
  const dpr = typeof devicePixelRatio === "number" ? Math.round(devicePixelRatio * 100) / 100 : 1;
  return `${browser} · ${os} · ${w}×${h} @${dpr}x`;
}

const FORCE_KEY = "nc-film-force";

/** "Start the film anyway" survives reloads on this device. */
export function readForceFilm() {
  try { return localStorage.getItem(FORCE_KEY) === "1"; } catch { return false; }
}
export function writeForceFilm() {
  try { localStorage.setItem(FORCE_KEY, "1"); } catch { /* private mode: only this visit */ }
}
