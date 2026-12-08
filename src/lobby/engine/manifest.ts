import { validateManifest, type FramesManifest } from "../frames";

/**
 * Fetches and validates frames.json. Returns null for anything that is not a usable manifest –
 * including the SPA fallback (Vite dev / Vercel rewrites answer missing files with index.html + 200).
 */
export async function fetchManifest(url: string, timeoutMs = 6000): Promise<FramesManifest | null> {
  return (await loadManifest(url, timeoutMs)).manifest;
}

/** Like fetchManifest, but also says why it failed (shown to the visitor as NC-04). */
export async function loadManifest(url: string, timeoutMs = 10000): Promise<{ manifest: FramesManifest | null; error?: string }> {
  const controller = typeof AbortController === "function" ? new AbortController() : undefined;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : undefined;
  try {
    const response = await fetch(url, { cache: "no-cache", signal: controller?.signal });
    if (!response.ok) return { manifest: null, error: `frames.json: HTTP ${response.status}` };
    const type = response.headers.get("content-type") ?? "";
    if (type.includes("text/html")) return { manifest: null, error: "frames.json fehlt (HTML statt JSON)" };
    const manifest = parseManifestText(await response.text());
    return manifest ? { manifest } : { manifest: null, error: "frames.json ist ungültig" };
  } catch (error) {
    const aborted = error instanceof Error && error.name === "AbortError";
    return { manifest: null, error: aborted ? `frames.json: keine Antwort nach ${Math.round(timeoutMs / 1000)} s` : `frames.json: ${error instanceof Error ? error.message : String(error)}` };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export function parseManifestText(text: string): FramesManifest | null {
  const trimmed = text.trimStart();
  if (!trimmed.startsWith("{")) return null;
  try {
    const manifest = validateManifest(JSON.parse(trimmed));
    return manifest.chapters.length ? manifest : null;
  } catch {
    return null;
  }
}
