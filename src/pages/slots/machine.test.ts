import { describe, expect, it } from "vitest";
import { evaluate, payFor, playRound, type Cell, type Grid, type Pick, type SlotLogic } from "./machine";
import { ALL_SLOT_DEFS as SLOT_DEFS } from "./moreSlots";

/** small seeded generator so the long runs always give the same numbers */
function seeded(seed: number): Pick {
  let a = seed >>> 0;
  return (n) => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return Math.floor((((t ^ (t >>> 14)) >>> 0) / 4294967296) * n);
  };
}

let k = 1;
const g = (cols: (string | [string, number])[][]): Grid =>
  cols.map((col) => col.map((x): Cell => (typeof x === "string" ? { id: x, key: k++ } : { id: x[0], v: x[1], key: k++ })));

const LINE_TEST: SlotLogic = {
  cols: 5,
  rows: 1,
  mode: "lines",
  lines: [[0, 0, 0, 0, 0]],
  symbols: [
    { id: "a", name: "A", pays: { 3: 1, 4: 2, 5: 5 } },
    { id: "b", name: "B", pays: { 3: 2 } },
    { id: "w", name: "W", role: "wild", pays: { 3: 10 } },
  ],
  weights: { a: 1 },
};

describe("Slot-Regeln", () => {
  it("payFor nimmt die höchste erreichte Stufe", () => {
    expect(payFor({ 8: 1, 10: 2, 12: 5 }, 7)).toBe(0);
    expect(payFor({ 8: 1, 10: 2, 12: 5 }, 11)).toBe(2);
    expect(payFor({ 8: 1, 10: 2, 12: 5 }, 30)).toBe(5);
  });

  it("Linie: Joker ersetzen, Joker-Multiplikatoren zählen zusammen", () => {
    const wins = evaluate(LINE_TEST, g([["a"], [["w", 2]], [["w", 3]], ["a"], ["b"]]));
    expect(wins).toHaveLength(1);
    expect(wins[0]).toMatchObject({ symbol: "a", count: 4, base: 2, amount: 10 });
  });

  it("Linie: drei Joker zahlen als Joker, wenn das mehr bringt", () => {
    const wins = evaluate(LINE_TEST, g([["w"], ["w"], ["w"], ["b"], ["a"]]));
    expect(wins[0]).toMatchObject({ symbol: "w", count: 3, amount: 10 });
  });

  it("Wege: Anzahl Wege = Produkt der Treffer pro Walze", () => {
    const logic: SlotLogic = { ...LINE_TEST, rows: 2, mode: "ways", lines: undefined };
    const wins = evaluate(logic, g([["a", "a"], ["a", "w"], ["a", "b"], ["b", "b"], ["a", "b"]]));
    expect(wins.find((w) => w.symbol === "a")).toMatchObject({ count: 3, ways: 4, amount: 4 });
  });

  it("Linie: Joker können sich auch multiplizieren", () => {
    const wins = evaluate({ ...LINE_TEST, wildCombine: "multiply" }, g([["a"], [["w", 2]], [["w", 3]], ["a"], ["b"]]));
    expect(wins[0]).toMatchObject({ count: 4, amount: 12 });
  });

  it("Linie in beide Richtungen: drei von rechts zahlen auch", () => {
    const logic: SlotLogic = { ...LINE_TEST, bothWays: true };
    expect(evaluate(LINE_TEST, g([["a"], ["b"], ["a"], ["a"], ["a"]]))).toHaveLength(0);
    const wins = evaluate(logic, g([["a"], ["b"], ["a"], ["a"], ["a"]]));
    expect(wins).toHaveLength(1);
    expect(wins[0]).toMatchObject({ symbol: "a", count: 3, amount: 1 });
    expect(wins[0]!.cells.map(([c]) => c).sort()).toEqual([2, 3, 4]);
  });

  it("Wege: Joker-Multiplikatoren gelten für jeden Weg", () => {
    const logic: SlotLogic = { ...LINE_TEST, rows: 2, cols: 3, mode: "ways", lines: undefined };
    const wins = evaluate(logic, g([["a", "b"], ["a", ["w", 2]], ["a", "b"]]));
    // ways: a-a-a and a-w-a, the second counts double -> 1 + 2 = 3
    expect(wins.find((w) => w.symbol === "a")).toMatchObject({ ways: 2, amount: 3 });
  });

  it("Cluster: nur Gruppen, die sich berühren, zählen", () => {
    const logic: SlotLogic = { ...LINE_TEST, cols: 3, rows: 3, mode: "cluster", lines: undefined, symbols: [{ id: "a", name: "A", pays: { 5: 1 } }, { id: "b", name: "B", pays: { 5: 1 } }, { id: "w", name: "W", role: "wild" }] };
    // a's: (0,0) (0,1) (1,1) (2,1) + wild (2,2) = 5 connected; the a at (2,0)? no: column 2 row 0 is b
    const wins = evaluate(logic, g([["a", "a", "b"], ["b", "a", "b"], ["b", "a", "w"]]));
    expect(wins.find((w) => w.symbol === "a")).toMatchObject({ count: 5 });
    const split = evaluate(logic, g([["a", "b", "a"], ["a", "b", "a"], ["b", "a", "b"]]));
    expect(split.find((w) => w.symbol === "a")).toBeUndefined();
  });

  it("Hold & Win, Felder, Buch und Rad laufen sauber", () => {
    const pick = seeded(11);
    const byId = Object.fromEntries(SLOT_DEFS.map((d) => [d.id, d.logic]));
    let holds = 0;
    for (let i = 0; i < 20000; i += 1) {
      const r = playRound(byId["goldgraeber"]!, pick);
      if (r.bonus !== "hold") continue;
      holds += 1;
      const last = r.free[r.free.length - 1]!;
      expect(last.total).toBeGreaterThan(0);
      expect(last.total).toBe(last.collectWin);
      expect(last.hold!.left === 0 || last.collectCells.length === 15).toBe(true);
    }
    expect(holds).toBeGreaterThan(10);
    for (let i = 0; i < 3000; i += 1) {
      const r = playRound(byId["zuckerwatte"]!, pick);
      for (const step of r.base.steps) for (const v of step.spots ?? []) expect([0, 1, 2, 4, 8, 16, 32, 64, 128]).toContain(v);
    }
    let books = 0;
    for (let i = 0; i < 20000; i += 1) {
      const r = playRound(byId["fuchs-ferdinand"]!, pick);
      if (r.bonus === "free") {
        expect(r.book).toBeTruthy();
        books += 1;
      }
    }
    expect(books).toBeGreaterThan(10);
    let wheels = 0;
    for (let i = 0; i < 20000; i += 1) {
      const r = playRound(byId["papagei-paula"]!, pick);
      if (r.wheel) {
        wheels += 1;
        expect(byId["papagei-paula"]!.wheel!.segments.map((x) => x * r.wheel!.factor)).toContain(r.wheel.value);
      }
    }
    expect(wheels).toBeGreaterThan(10);
  }, 60_000);

  it("Freispiele laufen und jedes Spiel hat einen Endbetrag", () => {
    for (const def of SLOT_DEFS) {
      const pick = seeded(3);
      for (let i = 0; i < 1500; i += 1) {
        const round = playRound(def.logic, pick);
        expect(Number.isFinite(round.total)).toBe(true);
        expect(round.total).toBeGreaterThanOrEqual(0);
        for (const spin of [round.base, ...round.free]) {
          for (const step of spin.steps) {
            expect(step.grid).toHaveLength(def.logic.cols);
            step.grid.forEach((col) => expect(col).toHaveLength(def.logic.rows));
          }
        }
      }
    }
  }, 120_000);
});

const RUNS: Record<string, number> = { "fruit-noir": 300_000, zuckerwatte: 250_000, krakenriff: 300_000, kuerbisnacht: 700_000, "robo-rolf": 700_000 };

describe("Rückzahlquote aller Slots (lange Simulation)", () => {
  for (const def of SLOT_DEFS) {
    it(`${def.name} zahlt rund 95 % zurück`, () => {
      const pick = seeded(def.id.length * 7919 + 1);
      const rounds = RUNS[def.id] ?? 400_000;
      let paid = 0;
      let fsPaid = 0;
      let hits = 0;
      let bonus = 0;
      for (let i = 0; i < rounds; i += 1) {
        const round = playRound(def.logic, pick);
        paid += round.total;
        if (round.total > 0) hits += 1;
        if (round.free.length) {
          bonus += 1;
          fsPaid += round.free.reduce((s, x) => s + x.total, 0);
        }
      }
      const rtp = paid / rounds;
      console.info(
        `${def.name.padEnd(14)} RTP ${(rtp * 100).toFixed(2)} %  Treffer ${((hits / rounds) * 100).toFixed(1)} %  ` +
          `Freispiele 1 von ${bonus ? Math.round(rounds / bonus) : "-"}  Ø Bonus ${bonus ? (fsPaid / bonus).toFixed(1) : "-"}×  Bonus-Anteil ${((fsPaid / rounds) * 100).toFixed(1)} %`,
      );
      expect(rtp).toBeGreaterThan(0.92);
      expect(rtp).toBeLessThan(0.98);
    }, 180_000);
  }
});
