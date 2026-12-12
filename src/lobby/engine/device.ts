// Device + URL flag detection. All browser APIs are guarded (old Safari, privacy modes).

export type LobbyFlags = {
  /** ?placeholder=1 or ?lobby=placeholder */
  placeholder: boolean;
  /** ?lobby=static – force the static lobby */
  forceStatic: boolean;
  /** ?lobby=crash – throw inside the frame experience (tests the error boundary) */
  crash: boolean;
  /** ?lobby=lowmem – behave like deviceMemory <= 2 */
  lowMemory: boolean;
  /** ?lobby=reduced – behave like prefers-reduced-motion */
  reduced: boolean;
  /** ?lobby=intro – always play the intro (ignores sessionStorage) */
  intro: boolean;
  /** ?lobby=failframes – every frame request fails (tests auto-fallback) */
  failFrames: boolean;
  /** ?lobby=frames – picture-by-picture film instead of the videos */
  noVideo: boolean;
  /** ?lobby=failvideo – every video download fails (tests the switch to pictures) */
  failVideo: boolean;
};

export function readLobbyFlags(search: string): LobbyFlags {
  let params: URLSearchParams;
  try { params = new URLSearchParams(search); } catch { params = new URLSearchParams(); }
  const modes = new Set(params.getAll("lobby").flatMap((v) => v.split(",")).map((v) => v.trim().toLowerCase()));
  return {
    placeholder: params.get("placeholder") === "1" || modes.has("placeholder"),
    forceStatic: modes.has("static"),
    crash: modes.has("crash"),
    lowMemory: modes.has("lowmem"),
    reduced: modes.has("reduced"),
    intro: modes.has("intro"),
    failFrames: modes.has("failframes"),
    noVideo: modes.has("frames"),
    failVideo: modes.has("failvideo"),
  };
}

type Nav = Navigator & {
  deviceMemory?: number;
  connection?: { saveData?: boolean; effectiveType?: string };
};

export type DeviceProfile = {
  mobileSet: boolean;
  /** Smaller memory window for data saver / slow connections. */
  constrained: boolean;
  lowMemory: boolean;
  /** navigator.deviceMemory, if the browser reports it. */
  memoryGb?: number;
  lowEnd: boolean;
  canvas2d: boolean;
  dpr: number;
};

const mq = (query: string) => {
  try { return typeof matchMedia === "function" && matchMedia(query).matches; } catch { return false; }
};

export function prefersReducedMotion() {
  return mq("(prefers-reduced-motion: reduce)");
}

export function hasCanvas2d() {
  try {
    const c = document.createElement("canvas");
    return !!c.getContext && !!c.getContext("2d");
  } catch {
    return false;
  }
}

export function detectDevice(flags: LobbyFlags): DeviceProfile {
  const nav = (typeof navigator !== "undefined" ? navigator : {}) as Nav;
  const memory = typeof nav.deviceMemory === "number" ? nav.deviceMemory : undefined;
  const cores = typeof nav.hardwareConcurrency === "number" ? nav.hardwareConcurrency : undefined;
  const saveData = !!nav.connection?.saveData;
  const slow = /(^|-)2g$|^3g$/.test(nav.connection?.effectiveType ?? "");
  const narrow = typeof innerWidth === "number" && innerWidth <= 820;
  const coarse = mq("(pointer: coarse)");
  const lowMemory = flags.lowMemory || (memory !== undefined && memory <= 2);
  return {
    mobileSet: narrow || coarse || saveData || slow,
    constrained: saveData || slow,
    lowMemory,
    memoryGb: memory,
    lowEnd: lowMemory || saveData || (memory !== undefined && memory <= 4) || (cores !== undefined && cores <= 4),
    canvas2d: hasCanvas2d(),
    dpr: Math.min(typeof devicePixelRatio === "number" && devicePixelRatio > 0 ? devicePixelRatio : 1, 1.5),
  };
}

export function readSession(key: string): string | null {
  try { return sessionStorage.getItem(key); } catch { return null; }
}
export function writeSession(key: string, value: string) {
  try { sessionStorage.setItem(key, value); } catch { /* private mode / disabled storage */ }
}

export const requestIdle = (cb: () => void) => {
  const w = globalThis as typeof globalThis & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
  if (typeof w.requestIdleCallback === "function") w.requestIdleCallback(cb, { timeout: 600 });
  else setTimeout(cb, 80);
};
