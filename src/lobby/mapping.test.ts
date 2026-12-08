import { describe, expect, it } from "vitest";
import { buildLayout, captionOpacity, createFrameMap, damp, locate } from "./engine/mapping";

const sample = (f: (t: number) => number, n = 4000) => Array.from({ length: n + 1 }, (_, i) => f(i / n));

function expectContinuousMonotonic(f: (t: number) => number, maxSlope: number) {
  const n = 4000;
  const ys = sample(f, n);
  for (let i = 1; i < ys.length; i++) {
    const dy = ys[i]! - ys[i - 1]!;
    expect(dy).toBeGreaterThanOrEqual(-1e-12); // monotonic
    expect(dy).toBeLessThanOrEqual(maxSlope / n + 1e-9); // no jumps
  }
}

describe("createFrameMap (t -> Frame-Fortschritt)", () => {
  it("ist ohne Holds/Speed die Identität", () => {
    const f = createFrameMap();
    for (const t of [0, 0.1, 0.5, 0.77, 1]) expect(f(t)).toBeCloseTo(t, 10);
  });

  it("trifft immer die Endpunkte 0 und 1 und klemmt außerhalb", () => {
    const f = createFrameMap([{ from: 0, to: 0.12 }, { from: 0.9, to: 1 }], [{ from: 0.35, to: 0.7, factor: 0.5 }]);
    expect(f(0)).toBe(0);
    expect(f(1)).toBe(1);
    expect(f(-3)).toBe(0);
    expect(f(7)).toBe(1);
    expect(f(Number.NaN)).toBe(0);
  });

  it("ist bei Holds flach", () => {
    const f = createFrameMap([{ from: 0, to: 0.2 }, { from: 0.5, to: 0.6 }]);
    expect(f(0.05)).toBe(0);
    expect(f(0.2)).toBe(0);
    expect(f(0.5)).toBeCloseTo(f(0.6), 12);
    expect(f(0.55)).toBeCloseTo(f(0.5), 12);
    expect(f(0.3)).toBeGreaterThan(0);
  });

  it("hat in Speed-Bereichen die Steigung factor relativ zu normal", () => {
    const f = createFrameMap([], [{ from: 0.4, to: 0.6, factor: 0.5 }]);
    const normal = (f(0.3) - f(0.2)) / 0.1;
    const slow = (f(0.55) - f(0.45)) / 0.1;
    expect(slow / normal).toBeCloseTo(0.5, 8);
    // renormalised: total = 0.8 * 1 + 0.2 * 0.5 = 0.9
    expect(normal).toBeCloseTo(1 / 0.9, 8);
  });

  it("ist stetig und monoton (Blackjack-Beispiel aus dem Briefing)", () => {
    const f = createFrameMap([{ from: 0, to: 0.12 }], [{ from: 0.35, to: 0.7, factor: 0.5 }]);
    // max slope: normal parts renormalised -> 1 / (0.88 - 0.35 * 0.5)
    expectContinuousMonotonic(f, 1 / (0.88 - 0.175));
    // jump-free at every boundary
    for (const b of [0.12, 0.35, 0.7]) expect(Math.abs(f(b + 1e-7) - f(b - 1e-7))).toBeLessThan(1e-5);
  });

  it("verarbeitet überlappende Bereiche (Hold gewinnt, Faktoren multiplizieren)", () => {
    const f = createFrameMap(
      [{ from: 0.4, to: 0.5 }],
      [{ from: 0.3, to: 0.6, factor: 2 }, { from: 0.55, to: 0.8, factor: 0.25 }],
    );
    expectContinuousMonotonic(f, 10);
    expect(f(0.45)).toBeCloseTo(f(0.4), 12);
    const s1 = (f(0.58) - f(0.56)) / 0.02; // 2 * 0.25 = 0.5
    const s0 = (f(0.2) - f(0.1)) / 0.1; // 1
    expect(s1 / s0).toBeCloseTo(0.5, 8);
    expect(f(0)).toBe(0);
    expect(f(1)).toBe(1);
  });

  it("ignoriert ungültige Segmente und fällt bei Voll-Hold auf die Identität zurück", () => {
    const f = createFrameMap([{ from: 0.6, to: 0.2 }], [{ from: 0.1, to: 0.3, factor: -1 }, { from: 0.1, to: 0.3, factor: Number.NaN }]);
    expect(f(0.5)).toBeCloseTo(0.5, 10);
    const all = createFrameMap([{ from: 0, to: 1 }]);
    expect(all(0.25)).toBeCloseTo(0.25, 10);
  });

  it("ist deterministisch und umkehrbar (gleiches t -> gleicher Wert, hin wie zurück)", () => {
    const f = createFrameMap([{ from: 0.1, to: 0.2 }], [{ from: 0.5, to: 0.9, factor: 0.3 }]);
    const forward = sample(f, 500);
    const backward = sample(f, 500).reverse().reverse();
    expect(backward).toEqual(forward);
  });
});

describe("Kapitel-Layout", () => {
  const layout = buildLayout([200, 600, 300], 45);

  it("verteilt den Scrollweg nach scrollVh", () => {
    expect(layout.total).toBe(1100);
    expect(locate(0, layout)).toMatchObject({ index: 0, t: 0, blend: 0 });
    expect(locate(1, layout)).toMatchObject({ index: 2, t: 1, blend: 0 });
    const mid = locate(500 / 1100, layout);
    expect(mid.index).toBe(1);
    expect(mid.t).toBeCloseTo(0.5, 10);
  });

  it("blendet am Kapitelende stetig ins nächste Kapitel über", () => {
    const before = locate((200 - 45 - 1) / 1100, layout);
    expect(before.blend).toBe(0);
    const inside = locate((200 - 10) / 1100, layout);
    expect(inside.index).toBe(0);
    expect(inside.blend).toBeGreaterThan(0.5);
    expect(inside.blend).toBeLessThan(1);
    const after = locate(200.0001 / 1100, layout);
    expect(after.index).toBe(1);
    expect(after.blend).toBe(0);
    // the last chapter never blends
    expect(locate(0.999, layout).blend).toBe(0);
  });

  it("begrenzt die Überblendung auf ein Viertel kurzer Kapitel", () => {
    expect(buildLayout([100, 100], 45).fades[0]).toBe(25);
  });

  it("erlaubt harte Schnitte pro Kapitel (fadeVh 0) für durchgehendes Filmmaterial", () => {
    const layout = buildLayout([200, 200, 200], [0, 45, 0]);
    expect(layout.fades).toEqual([0, 45, 0]);
    expect(locate(199.9 / 600, layout).blend).toBe(0);
  });
});

describe("Captions und Dämpfung", () => {
  it("blendet Captions zwischen captionIn und captionOut ein und aus", () => {
    expect(captionOpacity(0.1, 0.2, 0.8, 0.05)).toBe(0);
    expect(captionOpacity(0.5, 0.2, 0.8, 0.05)).toBe(1);
    expect(captionOpacity(0.9, 0.2, 0.8, 0.05)).toBe(0);
    const ramp = captionOpacity(0.225, 0.2, 0.8, 0.05);
    expect(ramp).toBeGreaterThan(0);
    expect(ramp).toBeLessThan(1);
    expect(captionOpacity(0, 0, 0.6, 0.05)).toBe(1); // visible from the start
    expect(captionOpacity(1, 0.3, 1, 0.05)).toBe(1); // stays until the end
  });

  it("dämpft bildratenunabhängig", () => {
    const one = damp(0, 1, 0.08, 2 / 60);
    const two = damp(damp(0, 1, 0.08, 1 / 60), 1, 0.08, 1 / 60);
    expect(one).toBeCloseTo(two, 12);
    expect(damp(0, 1, 0.08, 1 / 60)).toBeCloseTo(0.08, 12);
  });
});
