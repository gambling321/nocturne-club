// One rules engine for every video slot (no React, no DOM), so every payout can be tested.
// A whole round (base spin + all free spins) is worked out at once when the bet is placed;
// the screen only plays it back.
//
// All win values are multiples of the TOTAL stake.

/** returns a whole number in [0, n) */
export type Pick = (n: number) => number;
export type Weighted<T> = readonly { value: T; weight: number }[];
type Pays = Readonly<Record<number, number>>;

export function pickW<T>(items: Weighted<T>, pick: Pick): T {
  let total = 0;
  for (const item of items) total += item.weight;
  let roll = pick(total);
  for (const item of items) {
    roll -= item.weight;
    if (roll < 0) return item.value;
  }
  return items[items.length - 1]!.value;
}

/** pay for a count: the entry with the highest count that is not above `count` */
export function payFor(pays: Pays | undefined, count: number): number {
  if (!pays) return 0;
  let best = 0;
  let bestKey = -1;
  for (const key in pays) {
    const n = Number(key);
    if (n <= count && n > bestKey) {
      bestKey = n;
      best = pays[n]!;
    }
  }
  return best;
}

export type Role = "wild" | "scatter" | "multi" | "coin";
export type SymDef = { id: string; name: string; role?: Role; pays?: Pays };
type WeightTable = Readonly<Record<string, number | readonly number[]>>;

export type SlotLogic = {
  cols: number;
  rows: number;
  /** lines: fixed lines from the left · ways: any position on neighbouring reels · anywhere: N equal symbols anywhere */
  mode: "lines" | "ways" | "anywhere";
  lines?: readonly (readonly number[])[];
  /** winning symbols vanish and new ones fall in */
  cascade?: boolean;
  /** multiplier per cascade step in the base game (last value repeats) */
  ladder?: readonly number[];
  symbols: readonly SymDef[];
  /** weight per symbol; an array gives one weight per reel */
  weights: WeightTable;
  /** weights during free spins (falls back to `weights`) */
  fsWeights?: WeightTable;
  /** value of every wild that lands (adds up on a line) */
  wildValues?: Weighted<number>;
  /** value of multiplier symbols */
  multiValues?: Weighted<number>;
  /** value of coin symbols, × total stake */
  coinValues?: Weighted<number>;
  /** scatter count -> free spins (also used for retriggers) */
  scatterTrigger?: Pays;
  /** scatter count -> pay */
  scatterPays?: Pays;
  fs?: {
    /** every free spin win is multiplied by this */
    multiplier?: number;
    /** wilds stay in place for the rest of the free spins */
    stickyWilds?: boolean;
    /** a wild fills its whole reel */
    expandWilds?: boolean;
    /** every wild collects the values of all coins on screen */
    collect?: boolean;
    /** multiplier symbols add up over all free spins */
    multiAdd?: boolean;
    /** multiplier per cascade step in free spins (resets every spin) */
    ladder?: readonly number[];
    /** multiplier starts at 1 and grows by this after every winning cascade step, for all free spins */
    progressive?: number;
  };
  maxWin?: number;
  maxFreeSpins?: number;
};

export type Cell = { id: string; key: number; v?: number; sticky?: boolean; expanded?: boolean };
/** grid[col][row], row 0 = top */
export type Grid = Cell[][];
export type Pos = [number, number];

export type Win = {
  symbol: string;
  cells: Pos[];
  count: number;
  /** pay before wild multipliers */
  base: number;
  amount: number;
  line?: number;
  ways?: number;
};

export type Step = {
  grid: Grid;
  wins: Win[];
  /** cascade / progressive multiplier used for this step */
  mult: number;
  /** sum of wins × mult */
  win: number;
  /** keys of cells that vanish after this step */
  removed: number[];
};

export type Spin = {
  free: boolean;
  steps: Step[];
  scatterCells: Pos[];
  scatterWin: number;
  collectCells: Pos[];
  collectWin: number;
  /** multiplier symbols on the final grid */
  multiCells: Pos[];
  multiSum: number;
  /** factor applied to all step wins of this spin (multiplier symbols, fixed free spin multiplier) */
  spinMult: number;
  /** running free spin multiplier after this spin (progressive / adding multipliers) */
  fsMult: number;
  /** free spins this spin awards */
  awarded: number;
  total: number;
};

export type Round = { base: Spin; free: Spin[]; total: number; capped: boolean };

/* ---------------------------------------------------------------- */

const roleCache = new WeakMap<SlotLogic, Map<string, SymDef>>();
function defs(logic: SlotLogic): Map<string, SymDef> {
  let map = roleCache.get(logic);
  if (!map) {
    map = new Map(logic.symbols.map((s) => [s.id, s]));
    roleCache.set(logic, map);
  }
  return map;
}
const roleOf = (logic: SlotLogic, id: string) => defs(logic).get(id)?.role;

const tableCache = new WeakMap<SlotLogic, Map<string, Weighted<string>>>();
/** weighted symbol list for one reel */
export function reelTable(logic: SlotLogic, free: boolean, reel: number): Weighted<string> {
  let cache = tableCache.get(logic);
  if (!cache) {
    cache = new Map();
    tableCache.set(logic, cache);
  }
  const key = `${free ? 1 : 0}-${reel}`;
  let table = cache.get(key);
  if (!table) {
    const src = (free && logic.fsWeights) || logic.weights;
    table = logic.symbols
      .map((s) => {
        const w = src[s.id] ?? 0;
        return { value: s.id, weight: typeof w === "number" ? w : (w[reel] ?? 0) };
      })
      .filter((x) => x.weight > 0);
    cache.set(key, table);
  }
  return table;
}

type Ctx = {
  free: boolean;
  pick: Pick;
  key: () => number;
  sticky: Map<string, Cell>;
  fsMult: number;
};

function makeCell(logic: SlotLogic, id: string, ctx: Ctx): Cell {
  const role = roleOf(logic, id);
  const cell: Cell = { id, key: ctx.key() };
  if (role === "wild" && logic.wildValues) cell.v = pickW(logic.wildValues, ctx.pick);
  else if (role === "multi" && logic.multiValues) cell.v = pickW(logic.multiValues, ctx.pick);
  else if (role === "coin" && logic.coinValues) cell.v = pickW(logic.coinValues, ctx.pick);
  return cell;
}

function newSymbol(logic: SlotLogic, reel: number, ctx: Ctx, colHasScatter: boolean): Cell {
  const table = reelTable(logic, ctx.free, reel);
  let id = pickW(table, ctx.pick);
  // on reel slots a reel shows at most one scatter
  if (logic.mode !== "anywhere" && colHasScatter) {
    for (let i = 0; i < 6 && roleOf(logic, id) === "scatter"; i += 1) id = pickW(table, ctx.pick);
    if (roleOf(logic, id) === "scatter") id = table.find((t) => roleOf(logic, t.value) === undefined)!.value;
  }
  return makeCell(logic, id, ctx);
}

function fill(logic: SlotLogic, ctx: Ctx): Grid {
  const grid: Grid = [];
  for (let c = 0; c < logic.cols; c += 1) {
    const col: Cell[] = [];
    let scatter = false;
    for (let r = 0; r < logic.rows; r += 1) {
      const stuck = ctx.sticky.get(`${c}-${r}`);
      const cell = stuck ? { ...stuck, sticky: true } : newSymbol(logic, c, ctx, scatter);
      if (roleOf(logic, cell.id) === "scatter") scatter = true;
      col.push(cell);
    }
    grid.push(col);
  }
  if (ctx.free && logic.fs?.expandWilds) {
    grid.forEach((col, c) => {
      const wilds = col.filter((cell) => roleOf(logic, cell.id) === "wild");
      if (!wilds.length) return;
      const v = Math.max(0, ...wilds.map((w) => w.v ?? 0)) || undefined;
      grid[c] = col.map((cell) =>
        roleOf(logic, cell.id) === "wild" ? { ...cell, expanded: true } : { id: wilds[0]!.id, key: ctx.key(), v, expanded: true },
      );
    });
  }
  return grid;
}

export function evaluate(logic: SlotLogic, grid: Grid): Win[] {
  const map = defs(logic);
  const isWild = (c: Cell) => map.get(c.id)?.role === "wild";
  const isPaying = (id: string) => map.get(id)?.role === undefined;
  const wildDef = logic.symbols.find((s) => s.role === "wild");
  const wins: Win[] = [];

  if (logic.mode === "lines") {
    (logic.lines ?? []).forEach((rows, line) => {
      const cells = rows.map((r, c) => grid[c]![r]!);
      const first = cells.find((c) => !isWild(c))?.id;
      let run = 0;
      if (first && isPaying(first)) while (run < cells.length && (cells[run]!.id === first || isWild(cells[run]!))) run += 1;
      let wildRun = 0;
      while (wildRun < cells.length && isWild(cells[wildRun]!)) wildRun += 1;
      const symPay = first && isPaying(first) ? payFor(map.get(first)!.pays, run) : 0;
      const wildPay = wildDef ? payFor(wildDef.pays, wildRun) : 0;
      if (symPay <= 0 && wildPay <= 0) return;
      const useWild = wildPay > symPay;
      const count = useWild ? wildRun : run;
      const pay = useWild ? wildPay : symPay;
      const counted = cells.slice(0, count);
      const values = counted.filter((c) => isWild(c) && (c.v ?? 0) > 0).map((c) => c.v!);
      const factor = values.length ? values.reduce((a, b) => a + b, 0) : 1;
      wins.push({
        symbol: useWild ? wildDef!.id : first!,
        cells: counted.map((_, c) => [c, rows[c]!] as Pos),
        count,
        base: pay,
        amount: pay * factor,
        line,
      });
    });
  } else if (logic.mode === "ways") {
    for (const sym of logic.symbols) {
      if (sym.role) continue;
      let reels = 0;
      let ways = 1;
      const cells: Pos[] = [];
      for (let c = 0; c < logic.cols; c += 1) {
        const rows = grid[c]!.map((cell, r) => (cell.id === sym.id || isWild(cell) ? r : -1)).filter((r) => r >= 0);
        if (!rows.length) break;
        reels += 1;
        ways *= rows.length;
        rows.forEach((r) => cells.push([c, r]));
      }
      const pay = payFor(sym.pays, reels);
      if (pay > 0) wins.push({ symbol: sym.id, cells, count: reels, base: pay * ways, amount: pay * ways, ways });
    }
  } else {
    const found = new Map<string, Pos[]>();
    grid.forEach((col, c) => col.forEach((cell, r) => {
      if (!isPaying(cell.id)) return;
      const list = found.get(cell.id) ?? [];
      list.push([c, r]);
      found.set(cell.id, list);
    }));
    for (const sym of logic.symbols) {
      const cells = found.get(sym.id);
      if (!cells) continue;
      const pay = payFor(sym.pays, cells.length);
      if (pay > 0) wins.push({ symbol: sym.id, cells, count: cells.length, base: pay, amount: pay });
    }
  }
  return wins;
}

/** removes the cells with the given keys, lets the rest fall and fills from the top */
function collapse(logic: SlotLogic, grid: Grid, removed: Set<number>, ctx: Ctx): Grid {
  return grid.map((col, c) => {
    const kept = col.filter((cell) => !removed.has(cell.key));
    let scatter = kept.some((cell) => roleOf(logic, cell.id) === "scatter");
    const fresh: Cell[] = [];
    for (let i = kept.length; i < logic.rows; i += 1) {
      const cell = newSymbol(logic, c, ctx, scatter);
      if (roleOf(logic, cell.id) === "scatter") scatter = true;
      fresh.push(cell);
    }
    return [...fresh, ...kept];
  });
}

function cellsWithRole(logic: SlotLogic, grid: Grid, role: Role): Pos[] {
  const out: Pos[] = [];
  grid.forEach((col, c) => col.forEach((cell, r) => { if (roleOf(logic, cell.id) === role) out.push([c, r]); }));
  return out;
}

const MAX_STEPS = 40;

function runSpin(logic: SlotLogic, ctx: Ctx): Spin {
  const fs = logic.fs ?? {};
  const ladder = (ctx.free ? fs.ladder : undefined) ?? logic.ladder;
  const steps: Step[] = [];
  let grid = fill(logic, ctx);
  let stepSum = 0;

  for (let i = 0; i < MAX_STEPS; i += 1) {
    const wins = evaluate(logic, grid);
    let mult = ladder ? ladder[Math.min(i, ladder.length - 1)]! : 1;
    if (ctx.free && fs.progressive) mult = ctx.fsMult;
    const raw = wins.reduce((s, w) => s + w.amount, 0);
    const removed = logic.cascade && wins.length ? [...new Set(wins.flatMap((w) => w.cells.map(([c, r]) => grid[c]![r]!.key)))] : [];
    steps.push({ grid, wins, mult, win: raw * mult, removed });
    stepSum += raw * mult;
    if (ctx.free && fs.progressive && wins.length) ctx.fsMult += fs.progressive;
    if (!logic.cascade || !wins.length) break;
    grid = collapse(logic, grid, new Set(removed), ctx);
  }

  const final = steps[steps.length - 1]!.grid;
  const scatterCells = cellsWithRole(logic, final, "scatter");
  const scatterWin = payFor(logic.scatterPays, scatterCells.length);
  const awarded = payFor(logic.scatterTrigger, scatterCells.length);

  const multiCells = cellsWithRole(logic, final, "multi");
  const multiSum = multiCells.reduce((s, [c, r]) => s + (final[c]![r]!.v ?? 0), 0);
  let spinMult = 1;
  if (ctx.free && fs.multiAdd) {
    if (stepSum > 0) ctx.fsMult += multiSum;
    if (stepSum > 0 && ctx.fsMult > 0) spinMult = ctx.fsMult;
  } else if (multiSum > 0 && stepSum > 0) spinMult = multiSum;
  if (ctx.free && fs.multiplier) spinMult *= fs.multiplier;

  let collectWin = 0;
  let collectCells: Pos[] = [];
  if (ctx.free && fs.collect) {
    const wilds = cellsWithRole(logic, final, "wild");
    const coins = cellsWithRole(logic, final, "coin");
    if (wilds.length && coins.length) {
      const coinSum = coins.reduce((s, [c, r]) => s + (final[c]![r]!.v ?? 0), 0);
      collectWin = coinSum * wilds.length;
      collectCells = [...coins, ...wilds];
    }
  }

  if (ctx.free && fs.stickyWilds) {
    cellsWithRole(logic, final, "wild").forEach(([c, r]) => ctx.sticky.set(`${c}-${r}`, final[c]![r]!));
  }

  return {
    free: ctx.free,
    steps,
    scatterCells,
    scatterWin,
    collectCells,
    collectWin,
    multiCells,
    multiSum,
    spinMult,
    fsMult: ctx.fsMult,
    awarded,
    total: stepSum * spinMult + scatterWin + collectWin,
  };
}

export function playRound(logic: SlotLogic, pick: Pick, startKey = 1): Round {
  let next = startKey;
  const key = () => next++;
  const base = runSpin(logic, { free: false, pick, key, sticky: new Map(), fsMult: 0 });
  const free: Spin[] = [];
  const ctx: Ctx = { free: true, pick, key, sticky: new Map(), fsMult: logic.fs?.progressive ? 1 : 0 };
  const maxFree = logic.maxFreeSpins ?? 60;
  let left = base.awarded;
  while (left > 0 && free.length < maxFree) {
    left -= 1;
    const spin = runSpin(logic, ctx);
    free.push(spin);
    left += spin.awarded;
  }
  const raw = base.total + free.reduce((s, x) => s + x.total, 0);
  const cap = logic.maxWin ?? 5000;
  return { base, free, total: Math.min(raw, cap), capped: raw > cap };
}

/** helper for the slot definitions: multiplies a pay table and rounds to 2 decimals */
export function scaled(k: number, pays: Pays): Pays {
  const out: Record<number, number> = {};
  for (const key in pays) out[Number(key)] = Math.round(pays[key]! * k * 100) / 100;
  return out;
}
