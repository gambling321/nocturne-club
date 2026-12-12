import { describe, expect, it } from "vitest";
import { frameUrl, memoryWindow, validateManifest } from "./frames";
import { parseManifestText } from "./engine/manifest";
import { placeholderManifest } from "./engine/placeholder";
import { readLobbyFlags } from "./engine/device";

const chapter = (over: Record<string, unknown> = {}) => ({
  id: "blackjack",
  game: "Blackjack",
  route: "/blackjack",
  title: "Blackjack",
  caption: "Ein Spiel aus Ruhe und Timing.",
  desktop: { path: "frames/blackjack/desktop", pattern: "bj_%04d.webp", count: 168, width: 1600 },
  mobile: { path: "frames/blackjack/mobile", pattern: "bj_%04d.webp", count: 168, width: 800 },
  scrollVh: 600,
  holds: [{ from: 0, to: 0.12 }],
  speed: [{ from: 0.35, to: 0.7, factor: 0.5 }],
  captionIn: 0.2,
  captionOut: 0.78,
  poster: "frames/blackjack/desktop/bj_0001.webp",
  ...over,
});

describe("Manifest-Validierung", () => {
  it("akzeptiert das Beispiel aus dem Briefing", () => {
    const m = validateManifest({ version: 1, chapters: [chapter()] });
    expect(m.chapters).toHaveLength(1);
    expect(m.chapters[0]).toMatchObject({ id: "blackjack", route: "/blackjack", scrollVh: 600, captionIn: 0.2 });
    expect(m.chapters[0]!.speed[0]).toEqual({ from: 0.35, to: 0.7, factor: 0.5 });
  });

  it("wirft nie und liefert bei Müll ein leeres Manifest", () => {
    for (const bad of [null, undefined, 42, "x", [], {}, { version: 2, chapters: [chapter()] }, { version: 1 }, { version: 1, chapters: "nope" }]) {
      expect(validateManifest(bad).chapters).toEqual([]);
    }
  });

  it("überspringt kaputte Kapitel, behält die guten", () => {
    const m = validateManifest({
      version: 1,
      chapters: [
        chapter({ id: "ok1" }),
        chapter({ id: "noframes", desktop: undefined, mobile: undefined }),
        chapter({ id: "badcount", desktop: { path: "a", pattern: "%04d.webp", count: 0, width: 1 }, mobile: undefined }),
        chapter({ id: "badpattern", desktop: { path: "a", pattern: "x.webp", count: 3, width: 1 }, mobile: undefined }),
        chapter({ id: "external", desktop: { path: "https://evil.example/x", pattern: "%04d.webp", count: 3, width: 1 }, mobile: undefined }),
        chapter({ id: "dotdot", desktop: { path: "frames/../../x", pattern: "%04d.webp", count: 3, width: 1 }, mobile: undefined }),
        chapter({ id: "badroute", route: "javascript:alert(1)" }),
        chapter({ id: "noscroll", scrollVh: -5 }),
        chapter({ id: "ok1" }), // duplicate
        "garbage",
        chapter({ id: "ok2" }),
      ],
    });
    expect(m.chapters.map((c) => c.id)).toEqual(["ok1", "ok2"]);
  });

  it("erlaubt Kapitel ohne Spiel (Intro/Ankunft) und setzt Standardwerte", () => {
    const m = validateManifest({
      version: 1,
      chapters: [chapter({ id: "intro", route: undefined, game: undefined, holds: "x", speed: [{ from: 0.2, to: 0.1, factor: 2 }], captionIn: 0.9, captionOut: 0.1, poster: undefined, mobile: undefined, tint: "red; background:url(x)" })],
    });
    const c = m.chapters[0]!;
    expect(c.route).toBe("");
    expect(c.holds).toEqual([]);
    expect(c.speed).toEqual([]);
    expect([c.captionIn, c.captionOut]).toEqual([0.2, 0.8]);
    expect(c.mobile).toEqual(c.desktop);
    expect(c.poster).toBe("frames/blackjack/desktop/bj_0001.webp");
    expect(c.tint).toBeUndefined();
  });

  it("baut Frame-URLs mit 1-basierter Nummerierung", () => {
    const set = { path: "frames/bj/desktop", pattern: "bj_%04d.webp", count: 10, width: 1600 };
    expect(frameUrl(set, 0, "/")).toBe("/frames/bj/desktop/bj_0001.webp");
    expect(frameUrl(set, 167, "/sub/")).toBe("/sub/frames/bj/desktop/bj_0168.webp");
  });

  it("erkennt die SPA-Antwort (index.html) als 'kein Manifest'", () => {
    expect(parseManifestText("<!doctype html><html></html>")).toBeNull();
    expect(parseManifestText("{ broken json")).toBeNull();
    expect(parseManifestText(JSON.stringify({ version: 1, chapters: [] }))).toBeNull();
    expect(parseManifestText(JSON.stringify({ version: 1, chapters: [chapter()] }))?.chapters).toHaveLength(1);
  });

  it("das eingebaute Platzhalter-Manifest besteht die eigene Validierung", () => {
    const m = validateManifest(placeholderManifest);
    expect(m.chapters.map((c) => c.id)).toEqual(["intro", "blackjack", "roulette", "slots", "dice", "plinko", "arrival"]);
    const longest = Math.max(...m.chapters.map((c) => c.scrollVh));
    expect(m.chapters.find((c) => c.id === "blackjack")!.scrollVh).toBe(longest);
    expect(m.chapters.every((c) => c.desktop.count === 240)).toBe(true);
  });
});

describe("Speicherfenster", () => {
  it("liegt zentriert und wird an den Rändern geklemmt", () => {
    expect(memoryWindow(500, 1000, 140)).toEqual({ start: 430, end: 570 });
    expect(memoryWindow(3, 1000, 140)).toEqual({ start: 0, end: 140 });
    expect(memoryWindow(999, 1000, 140)).toEqual({ start: 860, end: 1000 });
    expect(memoryWindow(10, 50, 140)).toEqual({ start: 0, end: 50 });
    expect(memoryWindow(10, 0, 140)).toEqual({ start: 0, end: 0 });
  });
});

describe("URL-Schalter", () => {
  it("liest placeholder und lobby=…", () => {
    expect(readLobbyFlags("?placeholder=1").placeholder).toBe(true);
    expect(readLobbyFlags("?lobby=static,lowmem")).toMatchObject({ forceStatic: true, lowMemory: true, crash: false });
    expect(readLobbyFlags("")).toMatchObject({ placeholder: false, forceStatic: false });
  });
});

describe("Video-Film im Manifest", () => {
  const video = (over: Record<string, unknown> = {}) => ({
    fps: 30,
    desktop: { src: "film/v1/blackjack_desktop.mp4", frames: 168, bytes: 4000000 },
    mobile: { src: "film/v1/blackjack_mobile.mp4", frames: 168, bytes: 1500000 },
    ...over,
  });

  it("übernimmt gültige Videos", () => {
    const c = validateManifest({ version: 1, chapters: [chapter({ video: video() })] }).chapters[0]!;
    expect(c.video).toEqual(video());
  });

  it("verwirft Videos mit anderer Bildanzahl, fremden Adressen oder ohne fps", () => {
    const one = (v: unknown) => validateManifest({ version: 1, chapters: [chapter({ video: v })] }).chapters[0]!.video;
    expect(one(video({ desktop: { src: "film/v1/x.mp4", frames: 100, bytes: 1 } }))?.desktop).toBeUndefined();
    expect(one(video({ desktop: { src: "https://evil.example/x.mp4", frames: 168 } }))?.desktop).toBeUndefined();
    expect(one(video({ desktop: { src: "film/v1/x.webm", frames: 168 } }))?.desktop).toBeUndefined();
    expect(one(video({ fps: 0 }))).toBeUndefined();
    expect(one(undefined)).toBeUndefined();
    // the chapter itself stays usable
    expect(validateManifest({ version: 1, chapters: [chapter({ video: "kaputt" })] }).chapters).toHaveLength(1);
  });

  it("Schalter ?lobby=frames und ?lobby=failvideo", () => {
    expect(readLobbyFlags("?lobby=frames")).toMatchObject({ noVideo: true, failVideo: false });
    expect(readLobbyFlags("?lobby=failvideo")).toMatchObject({ noVideo: false, failVideo: true });
  });
});
