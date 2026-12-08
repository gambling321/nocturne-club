import { describe, expect, it } from "vitest";
import { FrameStore, type Drawable, type LoadFn } from "./engine/loader";

const tick = () => new Promise((r) => setTimeout(r, 0));
async function settle(rounds = 20) { for (let i = 0; i < rounds; i++) await tick(); }

function fakeSource(fail: (i: number) => boolean = () => false) {
  const closed = new Set<number>();
  const requested: number[] = [];
  const aborted: number[] = [];
  const load: LoadFn = (i, signal) =>
    new Promise<Drawable>((resolve, reject) => {
      requested.push(i);
      const onAbort = () => { aborted.push(i); const e = new Error("a"); e.name = "AbortError"; reject(e); };
      signal.addEventListener("abort", onAbort, { once: true });
      setTimeout(() => {
        if (signal.aborted) return;
        signal.removeEventListener("abort", onAbort);
        if (fail(i)) reject(new Error("404"));
        else resolve({ image: {} as CanvasImageSource, width: 16, height: 9, close: () => closed.add(i) });
      }, 0);
    });
  return { load, closed, requested, aborted };
}

const idle = (cb: () => void) => setTimeout(cb, 0);

describe("FrameStore (Speicherfenster)", () => {
  it("lädt zuerst das Zentrum und dann nach außen", async () => {
    const src = fakeSource();
    const store = new FrameStore({ total: 100, load: src.load, budget: 20, concurrency: 1, idle });
    store.focus(50, 1);
    await settle(60);
    expect(src.requested[0]).toBe(50);
    expect(src.requested.slice(0, 3)).toEqual([50, 51, 49]);
    expect(store.decodedCount).toBe(20);
  });

  it("hält nie mehr als das Budget und schließt Bitmaps außerhalb", async () => {
    const src = fakeSource();
    const store = new FrameStore({ total: 500, load: src.load, budget: 30, concurrency: 4, idle });
    store.focus(10);
    await settle(40);
    expect(store.decodedCount).toBe(30);
    store.focus(300);
    expect(store.decodedCount).toBe(0);
    expect(src.closed.size).toBe(30);
    await settle(40);
    expect(store.decodedCount).toBe(30);
    const { start, end } = store.windowRange;
    expect(start).toBe(291); // Fenster läuft 6 Bilder (20 %) in Scrollrichtung voraus
    expect(end).toBe(321);
    store.dispose();
    expect(store.decodedCount).toBe(0);
  });

  it("bricht Anfragen ab, wenn weit weg gescrollt wird", async () => {
    const src = fakeSource();
    const store = new FrameStore({ total: 1000, load: src.load, budget: 40, concurrency: 6, idle });
    store.focus(0);
    store.focus(900);
    await settle(30);
    expect(src.aborted.length).toBeGreaterThan(0);
    expect(src.aborted.every((i) => i < 100)).toBe(true);
  });

  it("findet den nächsten geladenen Frame als Ersatz", async () => {
    const src = fakeSource((i) => i === 11);
    const store = new FrameStore({ total: 30, load: src.load, budget: 30, concurrency: 4, idle, retryDelayMs: 0 });
    store.focus(10);
    await settle(80);
    expect(store.get(11)).toBeUndefined();
    expect([10, 12]).toContain(store.nearest(11)!.index);
    expect(store.failures).toBe(1);
    // retried once before giving up
    expect(src.requested.filter((i) => i === 11)).toHaveLength(2);
  });

  it("meldet einen fatalen Fehler, wenn gar nichts lädt", async () => {
    const src = fakeSource(() => true);
    let fatal = "";
    const store = new FrameStore({ total: 50, load: src.load, budget: 20, concurrency: 4, idle, retryDelayMs: 0, onFatal: (r) => { fatal = r; } });
    store.focus(0);
    await settle(100);
    expect(fatal).not.toBe("");
  });

  it("lädt Extras (Anfang des nächsten Kapitels) zusätzlich zum Fenster", async () => {
    const src = fakeSource();
    const store = new FrameStore({ total: 400, load: src.load, budget: 10, concurrency: 2, idle });
    store.focus(5, 1, [200, 201]);
    await settle(60);
    expect(store.has(200)).toBe(true);
    expect(store.has(201)).toBe(true);
    expect(store.decodedCount).toBe(12);
  });
});
