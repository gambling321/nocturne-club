import { validateManifest, type FramesManifest } from "../frames";

/**
 * Fetches and validates frames.json. Returns null for anything that is not a usable manifest –
 * including the SPA fallback (Vite dev / Vercel rewrites answer missing files with index.html + 200).
 */
export async function fetchManifest(url: string, timeoutMs = 6000): Promise<FramesManifest | null> {
  const controller = typeof AbortController === "function" ? new AbortController() : undefined;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : undefined;
  try {
    const response = await fetch(url, { cache: "no-cache", signal: controller?.signal });
    if (!response.ok) return null;
    const type = response.headers.get("content-type") ?? "";
    if (type.includes("text/html")) return null;
    return parseManifestText(await response.text());
  } catch {
    return null;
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
