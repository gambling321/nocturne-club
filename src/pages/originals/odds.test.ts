import { describe, expect, it } from "vitest";
import {
  KENO_MAX_PICKS, KENO_TABLES, MINE_FIELDS, MINE_OPTIONS, RETURN, WHEEL_LAYOUTS,
  kenoChance, kenoReturn, minesMultiplier, minesSurvival, multiplierFromUnit, reachChance, wheelReturn,
  type KenoRisk, type WheelRisk,
} from "./odds";

describe("Crash & Limbo", () => {
  it("reaches ×x with chance 0.97 / x", () => {
    // P(result >= x) = P(u >= 1 - 0.97/x); check the boundary on both sides
    for (const x of [1.01, 1.5, 2, 3.33, 10, 100, 1000]) {
      const edge = 1 - RETURN / x;
      expect(multiplierFromUnit(edge + 1e-12)).toBeGreaterThanOrEqual(x);
      expect(multiplierFromUnit(edge - 1e-6)).toBeLessThan(x);
      expect(reachChance(x) * x).toBeCloseTo(RETURN, 10);
    }
  });
  it("never goes below ×1 and starts at ×1 in 3 % of rounds", () => {
    expect(multiplierFromUnit(0)).toBe(1);
    expect(multiplierFromUnit(0.0299)).toBe(1);
    expect(multiplierFromUnit(0.05)).toBeGreaterThan(1);
  });
});

describe("Mines", () => {
  it("pays about 97 % at every stop", () => {
    for (const mines of MINE_OPTIONS) {
      for (let gems = 1; gems <= MINE_FIELDS - mines; gems += 1) {
        const rtp = minesMultiplier(mines, gems) * minesSurvival(mines, gems);
        expect(rtp).toBeLessThanOrEqual(RETURN + 1e-9);
        expect(rtp).toBeGreaterThan(0.955);
      }
    }
  });
  it("matches the design example", () => {
    expect(minesMultiplier(3, 4)).toBe(1.67);
    expect(minesMultiplier(3, 5)).toBe(1.95);
  });
});

describe("Keno", () => {
  it("chances add up to 1", () => {
    for (let picks = 1; picks <= KENO_MAX_PICKS; picks += 1) {
      let total = 0;
      for (let hits = 0; hits <= picks; hits += 1) total += kenoChance(picks, hits);
      expect(total).toBeCloseTo(1, 10);
    }
  });
  it("every table pays back 94–98 %", () => {
    for (const risk of Object.keys(KENO_TABLES) as KenoRisk[]) {
      for (let picks = 1; picks <= KENO_MAX_PICKS; picks += 1) {
        expect(KENO_TABLES[risk][picks - 1]).toHaveLength(picks + 1);
        const rtp = kenoReturn(risk, picks);
        expect(rtp, `${risk} ${picks}`).toBeGreaterThan(0.94);
        expect(rtp, `${risk} ${picks}`).toBeLessThan(0.98);
      }
    }
  });
});

describe("Glücksrad", () => {
  it("has 20 fields and pays 97 %", () => {
    for (const risk of Object.keys(WHEEL_LAYOUTS) as WheelRisk[]) {
      expect(WHEEL_LAYOUTS[risk]).toHaveLength(20);
      expect(wheelReturn(risk)).toBeCloseTo(RETURN, 10);
    }
  });
});
