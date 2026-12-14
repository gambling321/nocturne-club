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

export type Role = "wild" | "scatter" | "multi" | "coin" | "mystery" | "blank";
/** base game, free spins or the respins of a hold & win bonus */
export type Phase = "base" | "free" | "hold";
export type SymDef = { id: string; name: string; role?: Role; pays?: Pays };
type WeightTable = Readonly<Record<string, number | readonly number[]>>;

export type SlotLogic = {
  cols: number;
  rows: number;
  /** lines: fixed lines from the left · ways: any position on neighbouring reels · anywhere: N equal symbols anywhere
   *  · cluster: N equal symbols that touch (up, down, left, right) */
  mode: "lines" | "ways" | "anywhere" | "cluster";
  lines?: readonly (readonly number[])[];
  /** lines pay from the left and from the right */
  bothWays?: boolean;
  /** several wild multipliers on one line: add (default) or multiply */
  wildCombine?: "add" | "multiply";
  /** cascade slots: a field where a symbol popped gets marked, then ×2, ×4 … up to max */
  spots?: { max: number };
  /** all mystery symbols on screen turn into the same symbol from this list */
  mysteryPool?: Weighted<string>;
  /** sometimes whole reels turn wild (chance per 1000 spins) */
  wildReels?: { chance: number; fsChance?: number; reels: readonly number[] };
  /** sometimes reels show one symbol from top to bottom (chance per 1000 spins, then per reel) */
  stacks?: { chance: number; fsChance?: number; reelChance: number; pool: Weighted<string> };
  /** random multiplier for a winning base game spin */
  luckyMult?: Weighted<number>;
  /** wilds collect coins in the base game too */
  collectAlways?: boolean;
  /** the wild also counts as scatter */
  wildScatter?: boolean;
  /** hold & win: enough coins start respins; coins stay, every new coin resets the respins */
  hold?: { trigger: number; respins: number; weights: WeightTable; fullBonus?: number };
  /** enough scatters spin a prize wheel; every segment is equally likely */
  wheel?: { trigger: number; segments: readonly number[]; /** scatter count -> prize factor */ mult?: Pays };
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
    /** multiplier fields stay for all free spins */
    keepSpots?: boolean;
    /** wilds stay and move one reel to the left every spin */
    walkingWilds?: boolean;
    /** sticky wilds grow their multiplier by 1 every spin, up to this value */
    growWilds?: number;
    /** random multiplier for every winning free spin */
    luckyMult?: Weighted<number>;
    /** one symbol is picked when the free spins start; it fills its reels and pays on every line */
    book?: Weighted<string>;
  };
  maxWin?: number;
  maxFreeSpins?: number;
};

export type Cell = { id: string; key: number; v?: number; sticky?: boolean; expanded?: boolean; revealed?: boolean };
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
  /** sum of the multiplier fields under this win */
  spot?: number;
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
  /** multiplier fields (index col * rows + row): 0 none, 1 marked, 2+ multiplier; before and after this step */
  spots?: number[];
  spotsAfter?: number[];
};

export type Spin = {
  free: boolean;
  phase: Phase;
  /** grid before the mystery symbols turned */
  before?: Grid;
  /** the free spin book symbol filled these reels */
  book?: { symbol: string; cols: number[]; win: number };
  /** random multiplier of this spin */
  lucky?: number;
  /** hold & win: respins left after this one, new coins */
  hold?: { left: number; fresh: number };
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

export type Round = {
  base: Spin;
  /** free spins or hold & win respins */
  free: Spin[];
  bonus: "none" | "free" | "hold";
  /** free spin book symbol */
  book?: string;
  wheel?: { index: number; value: number; factor: number };
  total: number;
  capped: boolean;
};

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
export function reelTable(logic: SlotLogic, phase: Phase | boolean, reel: number): Weighted<string> {
  const ph: Phase = phase === true ? "free" : phase === false ? "base" : phase;
  let cache = tableCache.get(logic);
  if (!cache) {
    cache = new Map();
    tableCache.set(logic, cache);
  }
  const key = `${ph}-${reel}`;
  let table = cache.get(key);
  if (!table) {
    const src = (ph === "hold" && logic.hold?.weights) || (ph === "free" && logic.fsWeights) || logic.weights;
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
  phase: Phase;
  spots: number[];
  book?: string;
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
  const table = reelTable(logic, ctx.phase, reel);
  let id = pickW(table, ctx.pick);
  // on reel slots a reel shows at most one scatter
  if ((logic.mode === "lines" || logic.mode === "ways") && colHasScatter) {
    for (let i = 0; i < 6 && roleOf(logic, id) === "scatter"; i += 1) id = pickW(table, ctx.pick);
    if (roleOf(logic, id) === "scatter") id = table.find((t) => roleOf(logic, t.value) === undefined)!.value;
  }
  return makeCell(logic, id, ctx);
}

function fill(logic: SlotLogic, ctx: Ctx): { grid: Grid; before?: Grid } {
  let grid: Grid = [];
  const free = ctx.phase === "free";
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
  const hasSticky = (c: number) => grid[c]!.some((cell) => cell.sticky);
  const st = logic.stacks;
  if (st && ctx.phase !== "hold" && ctx.pick(1000) < (free ? (st.fsChance ?? st.chance) : st.chance)) {
    const id = pickW(st.pool, ctx.pick);
    const proto = makeCell(logic, id, ctx);
    for (let c = 0; c < logic.cols; c += 1) {
      if (hasSticky(c) || ctx.pick(1000) >= st.reelChance) continue;
      grid[c] = grid[c]!.map(() => ({ ...proto, key: ctx.key(), expanded: true }));
    }
  }
  const wr = logic.wildReels;
  const wildId = logic.symbols.find((x) => x.role === "wild")?.id;
  if (wr && wildId && ctx.phase !== "hold" && ctx.pick(1000) < (free ? (wr.fsChance ?? wr.chance) : wr.chance)) {
    const pool = wr.reels.filter((c) => !hasSticky(c));
    const n = Math.min(pool.length, ctx.pick(4) === 0 ? 2 : 1);
    for (let i = 0; i < n; i += 1) {
      const c = pool.splice(ctx.pick(pool.length), 1)[0]!;
      const proto = makeCell(logic, wildId, ctx);
      grid[c] = grid[c]!.map(() => ({ ...proto, key: ctx.key(), expanded: true }));
    }
  }
  if (free && logic.fs?.expandWilds) {
    grid.forEach((col, c) => {
      const wilds = col.filter((cell) => roleOf(logic, cell.id) === "wild");
      if (!wilds.length) return;
      const v = Math.max(0, ...wilds.map((w) => w.v ?? 0)) || undefined;
      grid[c] = col.map((cell) =>
        roleOf(logic, cell.id) === "wild" ? { ...cell, expanded: true } : { id: wilds[0]!.id, key: ctx.key(), v, expanded: true },
      );
    });
  }
  let before: Grid | undefined;
  if (logic.mysteryPool && grid.some((col) => col.some((cell) => roleOf(logic, cell.id) === "mystery"))) {
    before = grid;
    const proto = makeCell(logic, pickW(logic.mysteryPool, ctx.pick), ctx);
    grid = grid.map((col) => col.map((cell) => (roleOf(logic, cell.id) === "mystery" ? { ...proto, key: cell.key, revealed: true } : cell)));
  }
  return { grid, before };
}

export function evaluate(logic: SlotLogic, grid: Grid): Win[] {
  const map = defs(logic);
  const isWild = (c: Cell) => map.get(c.id)?.role === "wild";
  const isPaying = (id: string) => map.get(id)?.role === undefined;
  const wildDef = logic.symbols.find((s) => s.role === "wild");
  const wins: Win[] = [];

  const lineWin = (pos: Pos[], line: number): Win | null => {
      const cells = pos.map(([c, r]) => grid[c]![r]!);
      const first = cells.find((c) => !isWild(c))?.id;
      let run = 0;
      if (first && isPaying(first)) while (run < cells.length && (cells[run]!.id === first || isWild(cells[run]!))) run += 1;
      let wildRun = 0;
      while (wildRun < cells.length && isWild(cells[wildRun]!)) wildRun += 1;
      const symPay = first && isPaying(first) ? payFor(map.get(first)!.pays, run) : 0;
      const wildPay = wildDef ? payFor(wildDef.pays, wildRun) : 0;
      if (symPay <= 0 && wildPay <= 0) return null;
      const useWild = wildPay > symPay;
      const count = useWild ? wildRun : run;
      const pay = useWild ? wildPay : symPay;
      const counted = cells.slice(0, count);
      const values = counted.filter((c) => isWild(c) && (c.v ?? 0) > 0).map((c) => c.v!);
      const factor = !values.length ? 1 : logic.wildCombine === "multiply" ? values.reduce((a, b) => a * b, 1) : values.reduce((a, b) => a + b, 0);
      return { symbol: useWild ? wildDef!.id : first!, cells: pos.slice(0, count), count, base: pay, amount: pay * factor, line };
  };

  if (logic.mode === "lines") {
    (logic.lines ?? []).forEach((rows, line) => {
      const pos = rows.map((r, c) => [c, r] as Pos);
      const fromLeft = lineWin(pos, line);
      if (fromLeft) wins.push(fromLeft);
      if (logic.bothWays && (fromLeft?.count ?? 0) < logic.cols) {
        const fromRight = lineWin([...pos].reverse(), line);
        if (fromRight && fromRight.count < logic.cols) wins.push(fromRight);
      }
    });
  } else if (logic.mode === "cluster") {
    const { cols, rows } = logic;
    for (const sym of logic.symbols) {
      if (sym.role) continue;
      const seen = new Set<number>();
      for (let c = 0; c < cols; c += 1) {
        for (let r = 0; r < rows; r += 1) {
          if (grid[c]![r]!.id !== sym.id || seen.has(c * rows + r)) continue;
          const inside = new Set([c * rows + r]);
          seen.add(c * rows + r);
          const queue: Pos[] = [[c, r]];
          while (queue.length) {
            const [x, y] = queue.pop()!;
            for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]] as Pos[]) {
              if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
              const i = nx * rows + ny;
              if (inside.has(i)) continue;
              const cell = grid[nx]![ny]!;
              if (cell.id === sym.id) seen.add(i);
              else if (!isWild(cell)) continue;
              inside.add(i);
              queue.push([nx, ny]);
            }
          }
          const pay = payFor(sym.pays, inside.size);
          if (pay > 0) {
            const cells = [...inside].map((i) => [Math.floor(i / rows), i % rows] as Pos);
            wins.push({ symbol: sym.id, cells, count: inside.size, base: pay, amount: pay });
          }
        }
      }
    }
  } else if (logic.mode === "ways") {
    for (const sym of logic.symbols) {
      if (sym.role) continue;
      let reels = 0;
      let ways = 1;
      // wild multipliers: every way is multiplied by the wilds on it, so per reel the factors add up
      let weighted = 1;
      const cells: Pos[] = [];
      for (let c = 0; c < logic.cols; c += 1) {
        const rows = grid[c]!.map((cell, r) => (cell.id === sym.id || isWild(cell) ? r : -1)).filter((r) => r >= 0);
        if (!rows.length) break;
        reels += 1;
        ways *= rows.length;
        weighted *= rows.reduce((s, r) => s + (isWild(grid[c]![r]!) && (grid[c]![r]!.v ?? 0) > 0 ? grid[c]![r]!.v! : 1), 0);
        rows.forEach((r) => cells.push([c, r]));
      }
      const pay = payFor(sym.pays, reels);
      if (pay > 0) wins.push({ symbol: sym.id, cells, count: reels, base: pay * ways, amount: pay * weighted, ways });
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
  const free = ctx.phase === "free";
  const hold = ctx.phase === "hold";
  const ladder = (free ? fs.ladder : undefined) ?? logic.ladder;
  const steps: Step[] = [];
  const filled = fill(logic, ctx);
  let grid = filled.grid;
  let stepSum = 0;
  const useSpots = !!logic.spots && !!logic.cascade && !hold;
  const size = logic.cols * logic.rows;
  if (useSpots && !(free && fs.keepSpots && ctx.spots.length === size)) ctx.spots = new Array<number>(size).fill(0);

  for (let i = 0; i < MAX_STEPS; i += 1) {
    const wins = hold ? [] : evaluate(logic, grid);
    let spots: number[] | undefined;
    if (useSpots) {
      spots = ctx.spots.slice();
      for (const w of wins) {
        const sum = w.cells.reduce((s, [c, r]) => s + (spots![c * logic.rows + r]! >= 2 ? spots![c * logic.rows + r]! : 0), 0);
        if (sum > 0) {
          w.spot = sum;
          w.amount *= sum;
        }
      }
    }
    let mult = ladder ? ladder[Math.min(i, ladder.length - 1)]! : 1;
    if (free && fs.progressive) mult = ctx.fsMult;
    const raw = wins.reduce((s, w) => s + w.amount, 0);
    const removed = logic.cascade && wins.length ? [...new Set(wins.flatMap((w) => w.cells.map(([c, r]) => grid[c]![r]!.key)))] : [];
    let spotsAfter: number[] | undefined;
    if (useSpots && wins.length) {
      const max = logic.spots!.max;
      for (const i2 of new Set(wins.flatMap((w) => w.cells.map(([c, r]) => c * logic.rows + r)))) {
        const v = ctx.spots[i2]!;
        ctx.spots[i2] = v === 0 ? 1 : Math.min(max, v === 1 ? 2 : v * 2);
      }
      spotsAfter = ctx.spots.slice();
    }
    steps.push({ grid, wins, mult, win: raw * mult, removed, spots, spotsAfter });
    stepSum += raw * mult;
    if (free && fs.progressive && wins.length) ctx.fsMult += fs.progressive;
    if (!logic.cascade || !wins.length) break;
    grid = collapse(logic, grid, new Set(removed), ctx);
  }

  const final = steps[steps.length - 1]!.grid;
  const scatterCells = hold ? [] : cellsWithRole(logic, final, "scatter");
  if (logic.wildScatter && !hold) scatterCells.push(...cellsWithRole(logic, final, "wild"));
  const scatterWin = payFor(logic.scatterPays, scatterCells.length);
  const awarded = payFor(logic.scatterTrigger, scatterCells.length);

  const multiCells = cellsWithRole(logic, final, "multi");
  const multiSum = multiCells.reduce((s, [c, r]) => s + (final[c]![r]!.v ?? 0), 0);
  let spinMult = 1;
  if (free && fs.multiAdd) {
    if (stepSum > 0) ctx.fsMult += multiSum;
    if (stepSum > 0 && ctx.fsMult > 0) spinMult = ctx.fsMult;
  } else if (multiSum > 0 && stepSum > 0) spinMult = multiSum;
  if (free && fs.multiplier) spinMult *= fs.multiplier;
  const luckyTable = free ? fs.luckyMult : hold ? undefined : logic.luckyMult;
  let lucky: number | undefined;
  if (luckyTable && stepSum > 0) {
    lucky = pickW(luckyTable, ctx.pick);
    spinMult *= lucky;
  }

  let book: Spin["book"];
  if (free && ctx.book) {
    const cols = final.map((col, c) => (col.some((cell) => cell.id === ctx.book) ? c : -1)).filter((c) => c >= 0);
    const win = payFor(defs(logic).get(ctx.book)?.pays, cols.length) * (logic.lines?.length ?? 1);
    if (win > 0) book = { symbol: ctx.book, cols, win };
  }

  let collectWin = 0;
  let collectCells: Pos[] = [];
  if (((free && fs.collect) || (logic.collectAlways && !hold))) {
    const wilds = cellsWithRole(logic, final, "wild");
    const coins = cellsWithRole(logic, final, "coin");
    if (wilds.length && coins.length) {
      const coinSum = coins.reduce((s, [c, r]) => s + (final[c]![r]!.v ?? 0), 0);
      collectWin = coinSum * wilds.length;
      collectCells = [...coins, ...wilds];
    }
  }

  if (free && fs.stickyWilds) {
    cellsWithRole(logic, final, "wild").forEach(([c, r]) => {
      const cell = final[c]![r]!;
      const grown = fs.growWilds ? { ...cell, v: Math.min(fs.growWilds, (cell.v ?? 1) + 1) } : cell;
      ctx.sticky.set(`${c}-${r}`, grown);
    });
  }
  if (free && fs.walkingWilds) {
    const next = new Map<string, Cell>();
    cellsWithRole(logic, final, "wild").forEach(([c, r]) => {
      if (c > 0) next.set(`${c - 1}-${r}`, final[c]![r]!);
    });
    ctx.sticky = next;
  }

  return {
    free,
    phase: ctx.phase,
    before: filled.before,
    book,
    lucky,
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
    total: stepSum * spinMult + scatterWin + collectWin + (book?.win ?? 0),
  };
}

const isHoldSym = (logic: SlotLogic, id: string) => {
  const role = roleOf(logic, id);
  return role === "coin" || role === "multi";
};

/** hold & win: coins stay, every respin with a new coin resets the counter */
function runHold(logic: SlotLogic, base: Spin, pick: Pick, key: () => number): Spin[] {
  const h = logic.hold!;
  const final = base.steps[base.steps.length - 1]!.grid;
  const sticky = new Map<string, Cell>();
  final.forEach((col, c) => col.forEach((cell, r) => { if (isHoldSym(logic, cell.id)) sticky.set(`${c}-${r}`, cell); }));
  if (sticky.size < h.trigger) return [];
  const ctx: Ctx = { phase: "hold", spots: [], pick, key, sticky, fsMult: 0 };
  const size = logic.cols * logic.rows;
  const spins: Spin[] = [];
  let left = h.respins;
  while (left > 0 && sticky.size < size && spins.length < 200) {
    const spin = runSpin(logic, ctx);
    let fresh = 0;
    spin.steps[0]!.grid.forEach((col, c) => col.forEach((cell, r) => {
      if (!cell.sticky && isHoldSym(logic, cell.id)) {
        sticky.set(`${c}-${r}`, cell);
        fresh += 1;
      }
    }));
    left = fresh > 0 ? h.respins : left - 1;
    spin.hold = { left, fresh };
    spins.push(spin);
  }
  const last = spins[spins.length - 1];
  if (!last) return spins;
  let coinSum = 0;
  let factor = 1;
  const cells: Pos[] = [];
  sticky.forEach((cell, k) => {
    const [c, r] = k.split("-").map(Number) as Pos;
    cells.push([c, r]);
    if (roleOf(logic, cell.id) === "coin") coinSum += cell.v ?? 0;
    else factor *= cell.v ?? 1;
  });
  last.collectCells = cells;
  last.collectWin = coinSum * factor + (sticky.size >= size ? (h.fullBonus ?? 0) : 0);
  last.total = last.collectWin;
  return spins;
}

export function playRound(logic: SlotLogic, pick: Pick, startKey = 1): Round {
  let next = startKey;
  const key = () => next++;
  const base = runSpin(logic, { phase: "base", spots: [], pick, key, sticky: new Map(), fsMult: 0 });
  let free: Spin[] = [];
  let bonus: Round["bonus"] = "none";
  let book: string | undefined;
  if (logic.hold) {
    free = runHold(logic, base, pick, key);
    if (free.length) bonus = "hold";
  } else if (base.awarded > 0) {
    bonus = "free";
    book = logic.fs?.book ? pickW(logic.fs.book, pick) : undefined;
    const ctx: Ctx = { phase: "free", spots: [], book, pick, key, sticky: new Map(), fsMult: logic.fs?.progressive ? 1 : 0 };
    const maxFree = logic.maxFreeSpins ?? 60;
    let left = base.awarded;
    while (left > 0 && free.length < maxFree) {
      left -= 1;
      const spin = runSpin(logic, ctx);
      free.push(spin);
      left += spin.awarded;
    }
  }
  let wheel: Round["wheel"];
  if (logic.wheel && base.scatterCells.length >= logic.wheel.trigger) {
    const index = pick(logic.wheel.segments.length);
    const factor = payFor(logic.wheel.mult, base.scatterCells.length) || 1;
    wheel = { index, value: logic.wheel.segments[index]! * factor, factor };
  }
  const raw = base.total + free.reduce((s, x) => s + x.total, 0) + (wheel?.value ?? 0);
  const cap = logic.maxWin ?? 5000;
  return { base, free, bonus, book, wheel, total: Math.min(raw, cap), capped: raw > cap };
}

/** helper for the slot definitions: multiplies a pay table and rounds to 2 decimals */
export function scaled(k: number, pays: Pays): Pays {
  const out: Record<number, number> = {};
  for (const key in pays) out[Number(key)] = Math.round(pays[key]! * k * 100) / 100;
  return out;
}
