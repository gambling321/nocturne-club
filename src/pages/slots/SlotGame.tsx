// The screen for every video slot: machine, control bar (bet, auto spin, fast mode, spin),
// free spin overlays and pay table. The round itself is worked out by machine.ts.
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Navigate, useParams } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { Minus, Plus, RotateCw, Square, Zap } from "lucide-react";
import { GameLayout } from "../../components/GameLayout";
import { ResultBanner, type ResultKind } from "../../components/ResultBanner";
import { SessionHistory } from "../../components/SessionHistory";
import { useTokens } from "../../context/TokenContext";
import { formatTokens, sleep } from "../../lib/format";
import { secureInt } from "../../lib/random";
import type { HistoryItem } from "../../types";
import { slotEntry, type SlotEntry } from "./catalog";
import { pickW, playRound, reelTable, type Cell, type Grid, type Pos, type Round, type Spin, type Step } from "./machine";
import { MASCOTS } from "./mascots";
import { cryptoPick, LINE_COLORS, outcome, payoutTokens, readFast, times, visualPick, writeFast } from "./SlotKit";
import { num, SymbolArt } from "./symbols";
import "./slots.css";

const BETS = [1, 2, 5, 10, 20, 50, 100, 200, 500];
const AUTO_COUNTS = [10, 25, 50, 100];

type Timing = { reel: (c: number) => number; win: number; pop: number; drop: number; leave: number; between: number; overlay: number; extra: number };
const NORMAL: Timing = { reel: (c) => 0.85 + c * 0.2, win: 1050, pop: 260, drop: 560, leave: 320, between: 350, overlay: 2600, extra: 900 };
const FAST: Timing = { reel: (c) => 0.3 + c * 0.06, win: 420, pop: 150, drop: 300, leave: 150, between: 120, overlay: 1500, extra: 420 };

type StripCell = { id: string; v?: number };
type Highlight = { cells: Set<string>; lines: number[] } | null;
type Overlay =
  | { kind: "fs-start" | "fs-more" | "fs-end" | "hold-start" | "hold-end"; n: number; win?: number; book?: string }
  | { kind: "wheel"; n: number; index: number; win: number; factor: number; done: boolean }
  | null;
type FsState = { label: string; value: string } | null;

const posKey = (c: number, r: number) => `${c}-${r}`;

export function SlotGamePage() {
  const { id = "" } = useParams();
  const entry = slotEntry(id);
  if (!entry?.def) return <Navigate to="/slots" replace />;
  return <SlotGame key={entry.id} entry={entry} />;
}

/** how many rows each cell falls (cascade slots) */
function fallsFor(before: Grid | null, after: Grid, rows: number): Map<number, number> {
  const falls = new Map<number, number>();
  if (!before) {
    after.forEach((col) => col.forEach((cell) => falls.set(cell.key, rows)));
    return falls;
  }
  after.forEach((col, c) => {
    const oldRow = new Map(before[c]!.map((cell, r) => [cell.key, r]));
    const fresh = col.filter((cell) => !oldRow.has(cell.key)).length;
    col.forEach((cell, r) => falls.set(cell.key, oldRow.has(cell.key) ? r - oldRow.get(cell.key)! : fresh));
  });
  return falls;
}

function SlotGame({ entry }: { entry: SlotEntry }) {
  const def = entry.def!;
  const logic = def.logic;
  const drop = def.renderer === "drop";
  const wild = logic.symbols.find((s) => s.role === "wild");
  const scatterName = logic.symbols.find((s) => s.role === "scatter")?.name ?? (logic.wildScatter ? wild?.name : undefined) ?? "Bonus";
  const coinName = logic.symbols.find((s) => s.role === "coin")?.name ?? "Münze";
  const names = Object.fromEntries(logic.symbols.map((s) => [s.id, s.name]));
  const Mascot = entry.mascot ? MASCOTS[entry.mascot] : null;

  const { balance, placeBet, credit } = useTokens();
  const reduced = useReducedMotion();
  const [fast, setFast] = useState(readFast);
  const turbo = fast || !!reduced;
  const T = turbo ? FAST : NORMAL;

  // first picture: a random grid
  const [grid, setGrid] = useState<Grid>(() => playRound(logic, cryptoPick, 1).base.steps[0]!.grid);
  const [strips, setStrips] = useState<StripCell[][]>(() => grid.map((col) => col.map((c) => ({ id: c.id, v: c.v }))));
  const [spinId, setSpinId] = useState(0);
  const [landed, setLanded] = useState(true);
  const [falls, setFalls] = useState<Map<number, number> | null>(null);
  const [dropStep, setDropStep] = useState(0);
  const [phase, setPhase] = useState<"still" | "leaving" | "falling" | "pop">("still");
  const [removed, setRemoved] = useState<Set<number>>(new Set());
  const [hl, setHl] = useState<Highlight>(null);
  const [popup, setPopup] = useState<{ text: string; id: number } | null>(null);
  const [overlay, setOverlay] = useState<Overlay>(null);
  const [fsState, setFsState] = useState<FsState>(null);
  const [multBadge, setMultBadge] = useState<string | null>(null);
  const [bookSym, setBookSym] = useState<string | null>(null);
  const [bookCols, setBookCols] = useState<{ cols: number[]; id: string } | null>(null);
  const [spots, setSpots] = useState<number[] | null>(null);
  const [reveal, setReveal] = useState<Set<string> | null>(null);
  const [roundWin, setRoundWin] = useState(0);
  const [busy, setBusy] = useState(false);
  const [bet, setBet] = useState(10);
  const [autoLeft, setAutoLeft] = useState<number | null>(null);
  const [autoMenu, setAutoMenu] = useState(false);
  const [message, setMessage] = useState<{ kind: ResultKind; text: string }>({ kind: "neutral", text: def.description });
  const [history, setHistory] = useState<HistoryItem[]>([]);

  const betRef = useRef(bet);
  betRef.current = bet;
  const balanceRef = useRef(balance);
  balanceRef.current = balance;
  const turboRef = useRef(turbo);
  turboRef.current = turbo;
  const gridRef = useRef(grid);
  const busyRef = useRef(false);
  const autoRef = useRef<{ left: number; stop: boolean } | null>(null);
  const keyRef = useRef(100_000);
  const overlayDone = useRef<(() => void) | null>(null);
  const popId = useRef(0);
  const alive = useRef(true);

  const t = () => (turboRef.current ? FAST : NORMAL);
  const say = (kind: ResultKind, text: string) => setMessage({ kind, text });

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      if (autoRef.current) autoRef.current.stop = true;
      overlayDone.current?.();
    };
  }, []);

  useEffect(() => {
    if (balance > 0 && bet > balance) setBet([...BETS].reverse().find((b) => b <= balance) ?? 1);
  }, [balance, bet]);

  const showGrid = (next: Grid) => {
    gridRef.current = next;
    setGrid(next);
  };

  const showPopup = (text: string) => setPopup({ text, id: ++popId.current });

  const waitOverlay = (ms: number) =>
    new Promise<void>((resolve) => {
      const timer = window.setTimeout(() => done(), ms);
      const done = () => {
        window.clearTimeout(timer);
        overlayDone.current = null;
        resolve();
      };
      overlayDone.current = done;
    });

  /* ------------------------- playback ------------------------- */

  async function spinReels(spin: Spin) {
    const final = spin.steps[0]!.grid;
    const shown = spin.before ?? final;
    setHl(null);
    setLanded(false);
    const quick = turboRef.current;
    setStrips((current) =>
      final.map((col, c) => {
        const now = current[c] ?? [];
        const visible = now.slice(Math.max(0, now.length - logic.rows));
        const table = reelTable(logic, spin.phase, c);
        const filler = Array.from({ length: (quick ? 4 : 9) + c * (quick ? 1 : 3) }, () => ({ id: pickW(table, visualPick) }));
        return [...visible, ...filler, ...shown[c]!.map((cell) => ({ id: cell.id, v: cell.v }))];
      }),
    );
    showGrid(final);
    setSpinId((n) => n + 1);
    await sleep(t().reel(logic.cols - 1) * 1000 + 80);
    setLanded(true);
    if (spin.before) {
      // the mystery boxes open: all turn into the same symbol
      await sleep(t().extra * 0.45);
      const opened = new Set<string>();
      final.forEach((col, c) => col.forEach((cell, r) => { if (cell.revealed) opened.add(posKey(c, r)); }));
      setStrips((current) =>
        current.map((strip, c) => {
          const copy = strip.slice();
          final[c]!.forEach((cell, r) => { copy[copy.length - logic.rows + r] = { id: cell.id, v: cell.v }; });
          return copy;
        }),
      );
      setReveal(opened);
      await sleep(t().extra * 0.8);
      setReveal(null);
    }
    if (final.some((col) => col.some((cell) => cell.expanded))) await sleep(t().extra * 0.7);
  }

  async function dropStepIn(step: Step, index: number, before: Grid | null) {
    if (index === 0) {
      setPhase("leaving");
      await sleep(t().leave);
    }
    setRemoved(new Set());
    setFalls(fallsFor(index === 0 ? null : before, step.grid, logic.rows));
    showGrid(step.grid);
    setDropStep((n) => n + 1);
    setPhase("falling");
    await sleep(t().drop + (index === 0 ? logic.cols * 45 : 0));
    setPhase("still");
  }

  /** plays one spin; returns nothing, updates the running win via `acc` */
  async function playSpin(spin: Spin, stake: number, acc: { value: number }) {
    const start = acc.value;
    let before: Grid | null = null;
    for (let i = 0; i < spin.steps.length; i += 1) {
      const step = spin.steps[i]!;
      if (drop) await dropStepIn(step, i, before);
      else if (i === 0) await spinReels(spin);
      if (logic.spots) setSpots(step.spots ?? null);
      before = step.grid;
      if ((logic.ladder || logic.fs?.ladder || logic.fs?.progressive) && step.mult > 1) setMultBadge(`×${num(step.mult)}`);
      if (!step.wins.length) continue;
      const cells = new Set(step.wins.flatMap((w) => w.cells.map(([c, r]) => posKey(c, r))));
      setHl({ cells, lines: [...new Set(step.wins.flatMap((w) => (w.line === undefined ? [] : [w.line])))] });
      acc.value += step.win;
      setRoundWin(payoutTokens(stake, acc.value));
      showPopup(`+${formatTokens(payoutTokens(stake, step.win))}${step.mult > 1 ? `  (×${num(step.mult)})` : ""}`);
      await sleep(t().win);
      if (drop && step.removed.length) {
        setRemoved(new Set(step.removed));
        setPhase("pop");
        if (step.spotsAfter) setSpots(step.spotsAfter);
        await sleep(t().pop);
      }
      setHl(null);
    }
    if (spin.book) {
      const { cols: bc, symbol } = spin.book;
      setBookCols({ cols: bc, id: symbol });
      setHl({ cells: new Set(bc.flatMap((c) => Array.from({ length: logic.rows }, (_, r) => posKey(c, r)))), lines: [] });
      acc.value += spin.book.win;
      setRoundWin(payoutTokens(stake, acc.value));
      showPopup(`${names[symbol]} auf allen Linien +${formatTokens(payoutTokens(stake, spin.book.win))}`);
      await sleep(t().extra * 1.5);
      setBookCols(null);
      setHl(null);
    }
    const stepSum = spin.steps.reduce((s, x) => s + x.win, 0);
    if (spin.multiCells.length && stepSum > 0 && spin.spinMult > 1) {
      setHl({ cells: new Set(spin.multiCells.map(([c, r]) => posKey(c, r))), lines: [] });
      showPopup(`Multiplikator ×${num(spin.spinMult)}`);
      await sleep(t().extra);
    } else if (spin.free && logic.fs?.multiplier && stepSum > 0) {
      showPopup(`Freispiel-Gewinn ×${num(logic.fs.multiplier)}`);
      await sleep(t().extra);
    }
    if (spin.lucky && spin.lucky > 1) {
      setMultBadge(`×${num(spin.lucky)}`);
      showPopup(`${spin.free ? "Disco" : "Glücks"}-Multiplikator ×${num(spin.lucky)}`);
      await sleep(t().extra * 1.2);
      setMultBadge(null);
    }
    if (spin.collectWin > 0) {
      setHl({ cells: new Set(spin.collectCells.map(([c, r]) => posKey(c, r))), lines: [] });
      showPopup(`${spin.phase === "hold" ? "Summe" : "Eingesammelt"} +${formatTokens(payoutTokens(stake, spin.collectWin))}`);
      await sleep(t().extra);
    }
    if (spin.phase === "hold" && spin.hold?.fresh && !spin.collectWin) {
      showPopup(spin.hold.fresh === 1 ? `Neu: 1 ${coinName} – wieder ${logic.hold!.respins} Respins` : `Neu: ${spin.hold.fresh}× ${coinName} – wieder ${logic.hold!.respins} Respins`);
      await sleep(t().extra * 0.8);
    }
    if (spin.scatterWin > 0 || spin.awarded > 0) {
      setHl({ cells: new Set(spin.scatterCells.map(([c, r]) => posKey(c, r))), lines: [] });
      if (spin.scatterWin > 0) showPopup(`${scatterName} +${formatTokens(payoutTokens(stake, spin.scatterWin))}`);
      await sleep(t().extra);
    }
    setHl(null);
    acc.value = start + spin.total;
    setRoundWin(payoutTokens(stake, acc.value));
  }

  /** one paid round incl. free spins; false = could not start */
  async function play(): Promise<boolean> {
    if (busyRef.current) return false;
    const stake = betRef.current;
    if (!placeBet(stake)) {
      say("loss", "Nicht genug Tokens für diesen Einsatz.");
      return false;
    }
    busyRef.current = true;
    setBusy(true);
    setRoundWin(0);
    setMultBadge(null);
    say("neutral", "Die Walzen drehen sich …");
    let round = playRound(logic, cryptoPick, keyRef.current);
    // local testing only: "?bonus" in the address forces free spins (does nothing on the live site)
    if (import.meta.env.DEV && new URLSearchParams(window.location.search).has("bonus")) {
      for (let i = 0; i < 20000 && !round.free.length && !round.wheel; i += 1) round = playRound(logic, cryptoPick, keyRef.current);
    }
    keyRef.current += 100_000;
    const acc = { value: 0 };

    await playSpin(round.base, stake, acc);
    setMultBadge(null);

    if (round.wheel && alive.current) await playWheel(round, stake, acc);

    if (round.bonus === "hold" && alive.current) await playHold(round, stake, acc);

    if (round.bonus === "free" && alive.current) {
      const fsStart = acc.value;
      setPopup(null);
      setOverlay({ kind: "fs-start", n: round.base.awarded, book: round.book });
      await waitOverlay(t().overlay * (round.book ? 1.3 : 1));
      setOverlay(null);
      if (round.book) setBookSym(round.book);
      let left = round.base.awarded;
      let played = 0;
      if (logic.fs?.multiplier) setMultBadge(`×${num(logic.fs.multiplier)}`);
      if (logic.fs?.progressive) setMultBadge("×1");
      for (const spin of round.free) {
        if (!alive.current) break;
        left -= 1;
        played += 1;
        setFsState({ label: "Freispiele", value: `${played} / ${played + left}` });
        await playSpin(spin, stake, acc);
        if (logic.fs?.multiAdd && spin.fsMult > 0) setMultBadge(`×${num(spin.fsMult)}`);
        if (logic.fs?.progressive) setMultBadge(`×${num(spin.fsMult)}`);
        if (spin.awarded) {
          left += spin.awarded;
          setFsState({ label: "Freispiele", value: `${played} / ${played + left}` });
          setOverlay({ kind: "fs-more", n: spin.awarded });
          await waitOverlay(t().overlay * 0.6);
          setOverlay(null);
        }
        await sleep(t().between);
      }
      setPopup(null);
      setOverlay({ kind: "fs-end", n: played, win: payoutTokens(stake, acc.value - fsStart) });
      await waitOverlay(t().overlay * 1.2);
      setOverlay(null);
      setFsState(null);
      setMultBadge(null);
      setBookSym(null);
      setSpots(null);
    }

    const payout = payoutTokens(stake, round.total);
    if (payout > 0) credit(payout);
    setRoundWin(payout);
    const o = outcome(stake, payout);
    const bonus = round.bonus === "free" ? `${round.free.length} Freispiele · ` : round.bonus === "hold" ? `${round.free.length} Respins · ` : round.wheel ? "Glücksrad · " : "";
    say(o.kind, `${bonus}${payout > 0 ? `${times(round.total)} · ` : ""}${o.text}${round.capped ? " (Höchstgewinn erreicht)" : ""}`);
    setHistory((items) =>
      [
        {
          id: Date.now() + secureInt(1, 999),
          title: payout > stake ? `${def.name} · Gewinn` : def.name,
          detail: `${bonus}${payout > 0 ? times(round.total) : "kein Treffer"}`,
          change: payout - stake,
          tone: (payout > stake ? "win" : payout > 0 ? "neutral" : "loss") as HistoryItem["tone"],
        },
        ...items,
      ].slice(0, 5),
    );
    busyRef.current = false;
    setBusy(false);
    return true;
  }

  /** hold & win: coins stay, respins count down */
  async function playHold(round: Round, stake: number, acc: { value: number }) {
    const final = round.base.steps[round.base.steps.length - 1]!.grid;
    const coins: Pos[] = [];
    final.forEach((col, c) => col.forEach((cell, r) => {
      const role = logic.symbols.find((x) => x.id === cell.id)?.role;
      if (role === "coin" || role === "multi") coins.push([c, r]);
    }));
    setHl({ cells: new Set(coins.map(([c, r]) => posKey(c, r))), lines: [] });
    showPopup(`${coins.length}× ${coinName}!`);
    await sleep(t().extra);
    setHl(null);
    setPopup(null);
    const start = acc.value;
    setOverlay({ kind: "hold-start", n: logic.hold!.respins });
    await waitOverlay(t().overlay);
    setOverlay(null);
    setFsState({ label: "Respins", value: String(logic.hold!.respins) });
    for (const spin of round.free) {
      if (!alive.current) break;
      await playSpin(spin, stake, acc);
      setFsState({ label: "Respins", value: String(spin.hold?.left ?? 0) });
      await sleep(t().between);
    }
    setPopup(null);
    setOverlay({ kind: "hold-end", n: round.free.length, win: payoutTokens(stake, acc.value - start) });
    await waitOverlay(t().overlay * 1.2);
    setOverlay(null);
    setFsState(null);
  }

  /** prize wheel: every segment is equally likely */
  async function playWheel(round: Round, stake: number, acc: { value: number }) {
    const w = round.wheel!;
    setHl({ cells: new Set(round.base.scatterCells.map(([c, r]) => posKey(c, r))), lines: [] });
    showPopup("Glücksrad!");
    await sleep(t().extra);
    setHl(null);
    setPopup(null);
    setOverlay({ kind: "wheel", n: round.base.scatterCells.length, index: w.index, win: payoutTokens(stake, w.value), factor: w.factor, done: false });
    await sleep(wheelMs() + 300);
    if (!alive.current) return;
    acc.value += w.value;
    setRoundWin(payoutTokens(stake, acc.value));
    setOverlay({ kind: "wheel", n: round.base.scatterCells.length, index: w.index, win: payoutTokens(stake, w.value), factor: w.factor, done: true });
    await waitOverlay(t().overlay);
    setOverlay(null);
  }
  const wheelMs = () => (turboRef.current ? 1600 : 3400);

  async function runAuto(count: number) {
    setAutoMenu(false);
    if (busyRef.current || autoRef.current) return;
    const start = balanceRef.current;
    autoRef.current = { left: count, stop: false };
    setAutoLeft(count);
    let played = 0;
    let reason = "";
    while (autoRef.current.left > 0 && !autoRef.current.stop) {
      if (balanceRef.current < betRef.current) {
        reason = " Dein Guthaben reicht nicht für den nächsten Einsatz.";
        break;
      }
      if (start - balanceRef.current >= start / 2) {
        reason = " Gestoppt: Du hast die Hälfte deines Guthabens vom Start verloren.";
        break;
      }
      const ok = await play();
      if (!ok) break;
      played += 1;
      autoRef.current.left -= 1;
      setAutoLeft(autoRef.current.left);
      await sleep(t().between);
    }
    await sleep(60);
    autoRef.current = null;
    setAutoLeft(null);
    if (!alive.current) return;
    const net = balanceRef.current - start;
    say(
      net > 0 ? "win" : net < 0 ? "loss" : "neutral",
      `Auto-Spin beendet: ${played} Drehs, Ergebnis ${net > 0 ? "+" : net < 0 ? "−" : "±"}${formatTokens(Math.abs(net))} TOKEN.${reason}`,
    );
  }

  const stopAuto = () => {
    if (autoRef.current) autoRef.current.stop = true;
  };

  const onSpinButton = () => {
    if (autoRef.current) stopAuto();
    else if (overlayDone.current) overlayDone.current();
    else void play();
  };

  // space bar spins (not while typing or when a button has focus: that button gets the key)
  const spinKey = useRef(onSpinButton);
  spinKey.current = onSpinButton;
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.code !== "Space" || event.repeat) return;
      const el = event.target as HTMLElement | null;
      if (el && el.closest("input, textarea, select, button, a, [contenteditable]")) return;
      event.preventDefault();
      spinKey.current();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const toggleFast = () => {
    setFast((on) => {
      writeFast(!on);
      return !on;
    });
  };

  const stepBet = (dir: 1 | -1) => {
    const i = BETS.indexOf(bet);
    const next = BETS[Math.max(0, Math.min(BETS.length - 1, (i < 0 ? 3 : i) + dir))]!;
    if (next <= Math.max(1, balance)) setBet(next);
  };

  /* -------------------------- render -------------------------- */

  const cols = logic.cols;
  const rows = logic.rows;
  const cellStyle = (c: number, r: number, span = 1) => ({
    left: `calc((100% + var(--gap)) * ${c} / ${cols})`,
    width: `calc((100% - var(--gap) * ${cols - 1}) / ${cols})`,
    top: `${(r / rows) * 100}%`,
    height: `${(span / rows) * 100}%`,
  });
  const isDim = (c: number, r: number) => hl !== null && !hl.cells.has(posKey(c, r));
  const isWin = (c: number, r: number) => hl?.cells.has(posKey(c, r)) ?? false;
  const locked = busy || autoLeft !== null;

  const reels = (
    <>
      {strips.map((strip, c) => {
        const len = strip.length;
        return (
          <div className="xs-reel" key={c}>
            <motion.div
              key={`${spinId}-${c}`}
              className="xs-strip"
              initial={{ y: "0%" }}
              animate={{ y: `${-((len - rows) / len) * 100}%` }}
              transition={{ duration: spinId ? T.reel(c) : 0, ease: [0.2, 0.7, 0.25, 1.06] }}
              style={{ height: `${(len / rows) * 100}%` }}
            >
              {strip.map((cell, k) => {
                const row = k - (len - rows);
                const shown = row >= 0;
                return (
                  <span
                    key={k}
                    className={`xs-cell ${shown && landed && isWin(c, row) ? "is-win" : ""} ${shown && landed && isDim(c, row) ? "is-dim" : ""} ${shown && reveal?.has(posKey(c, row)) ? "is-reveal" : ""}`}
                    style={{ height: `${100 / len}%` }}
                  >
                    <SymbolArt id={cell.id} v={shown ? cell.v : undefined} unit={bet} />
                  </span>
                );
              })}
            </motion.div>
          </div>
        );
      })}
      {grid.map((col, c) =>
        col.map((cell, r) =>
          cell.sticky ? (
            <span key={`s${cell.key}`} className={`sm-over sm-sticky ${logic.fs?.walkingWilds ? "is-walking" : ""} ${isWin(c, r) ? "is-win" : ""}`} style={cellStyle(c, r)}>
              <SymbolArt id={cell.id} v={cell.v} unit={bet} />
            </span>
          ) : null,
        ),
      )}
      {landed &&
        grid.map((col, c) =>
          col[0]?.expanded && !col.some((x) => x.sticky) ? (
            <span key={`e${c}-${spinId}`} className={`sm-over sm-expand ${hl && col.some((_, r) => isWin(c, r)) ? "is-win" : ""} ${hl && !col.some((_, r) => isWin(c, r)) ? "is-dim" : ""}`} style={cellStyle(c, 0, rows)}>
              <SymbolArt id={col[0].id} v={col[0].v} />
            </span>
          ) : null,
        )}
      {bookCols?.cols.map((c) => (
        <span key={`b${c}`} className="sm-over sm-expand is-book is-win" style={cellStyle(c, 0, rows)}>
          <SymbolArt id={bookCols.id} />
        </span>
      ))}
    </>
  );

  const spotCells = spots
    ? spots.map((v, i) => {
        if (!v) return null;
        const c = Math.floor(i / rows);
        const r = i % rows;
        return (
          <span key={`spot${i}`} className={`xs-spot ${v >= 2 ? "is-mult" : ""}`} style={{ gridColumn: c + 1, gridRow: r + 1 }}>
            {v >= 2 && <b>×{v}</b>}
          </span>
        );
      })
    : null;

  const dropCells = grid.map((col, c) =>
    col.map((cell: Cell, r) => {
      const fall = phase === "falling" ? (falls?.get(cell.key) ?? 0) : 0;
      const popping = phase === "pop" && removed.has(cell.key);
      return (
        <span
          key={`${cell.key}-${dropStep}`}
          className={`xs-ccell ${fall > 0 ? "is-falling" : ""} ${isWin(c, r) ? "is-win" : ""} ${isDim(c, r) ? "is-dim" : ""} ${popping ? "is-pop" : ""}`}
          style={{ gridColumn: c + 1, gridRow: r + 1, "--fall": fall, "--delay": dropStep <= 1 || !falls ? "0ms" : `${c * (turbo ? 20 : 45)}ms` } as CSSProperties}
        >
          <SymbolArt id={cell.id} v={cell.v} label={names[cell.id]} unit={bet} />
        </span>
      );
    }),
  );


  return (
    <GameLayout
      wide
      back={{ to: "/slots", label: "Alle Slots" }}
      eyebrow={def.eyebrow}
      title={def.name}
      description={def.description}
      rules={<ul>{def.rules.map((rule) => <li key={rule}>{rule}</li>)}</ul>}
    >
      <div className={`sm-machine sm-theme-${entry.theme} ${fsState ? "is-free" : ""}`}>
        <div className="sm-scene" aria-hidden="true" />
        <div className="sm-top">
          <div className="sm-logo">{def.name}</div>
          {fsState && (
            <div className="sm-fs" role="status">
              <span>{fsState.label}</span>
              <strong>{fsState.value}</strong>
            </div>
          )}
          {multBadge && <div className="sm-mult" role="status">{multBadge}</div>}
          {bookSym && !multBadge && (
            <div className="sm-book" role="status" aria-label={`Sondersymbol: ${names[bookSym]}`}>
              <span>Sondersymbol</span>
              <i><SymbolArt id={bookSym} /></i>
            </div>
          )}
        </div>
        <div className={`sm-body ${Mascot ? "has-mascot" : ""}`}>
          {Mascot && (
            <div className={`sm-mascot ${hl ? "is-cheer" : ""}`} aria-hidden="true">
              <Mascot />
            </div>
          )}
          <div className="sm-frame">
            <div
              className={`sm-grid ${drop ? `sm-drop is-${phase}` : "sm-reels"}`}
              style={{ "--cols": cols, "--rows": rows } as React.CSSProperties}
              aria-label={`${def.name}: ${grid.map((col) => col.map((x) => names[x.id]).join(", ")).join(" | ")}`}
            >
              {drop ? <>{spotCells}{dropCells}</> : reels}
              {landed && hl && hl.lines.length > 0 && logic.lines && (
                <svg className="xs-lines" viewBox={`0 0 ${cols} ${rows}`} preserveAspectRatio="none" aria-hidden="true">
                  {hl.lines.map((line, i) => (
                    <polyline
                      key={line}
                      points={logic.lines![line]!.map((row, reel) => `${reel + 0.5},${row + 0.5}`).join(" ")}
                      style={{ stroke: LINE_COLORS[line % LINE_COLORS.length], animationDelay: `${i * 0.08}s` }}
                    />
                  ))}
                </svg>
              )}
              {popup && (
                <span key={popup.id} className="sm-popup" aria-hidden="true">
                  {popup.text}
                </span>
              )}
            </div>
          </div>
        </div>

        {overlay && (
          <button type="button" className={`sm-overlay is-${overlay.kind}`} onClick={() => overlayDone.current?.()}>
            {overlay.kind === "fs-start" && (
              <>
                {overlay.book ? (
                  <span className="sm-overlay-book"><SymbolArt id={overlay.book} /></span>
                ) : (
                  Mascot && <span className="sm-overlay-mascot"><Mascot /></span>
                )}
                <small>{scatterName}-Bonus</small>
                <strong>{overlay.n} Freispiele</strong>
                {overlay.book && <span>Sondersymbol: <b>{names[overlay.book]}</b></span>}
                {def.bonusText && <span>{def.bonusText}</span>}
                <em>Tippen zum Starten</em>
              </>
            )}
            {overlay.kind === "hold-start" && (
              <>
                {Mascot && <span className="sm-overlay-mascot"><Mascot /></span>}
                <small>{coinName}-Bonus</small>
                <strong>{overlay.n} Respins</strong>
                {def.bonusText && <span>{def.bonusText}</span>}
                <em>Tippen zum Starten</em>
              </>
            )}
            {overlay.kind === "hold-end" && (
              <>
                <small>Respins vorbei</small>
                <strong>{formatTokens(overlay.win ?? 0)} TOKEN</strong>
                <span>aus {overlay.n} Respins</span>
              </>
            )}
            {overlay.kind === "wheel" && (
              <>
                <Wheel segments={logic.wheel!.segments.map((x) => shortTokens(payoutTokens(bet, x)))} index={overlay.index} ms={wheelMs()} />
                {overlay.done ? (
                  <strong>{formatTokens(overlay.win)} TOKEN</strong>
                ) : (
                  <small>Das Rad dreht sich …</small>
                )}
                {overlay.factor > 1 && <span>{overlay.n} Räder: Preis ×{overlay.factor}</span>}
              </>
            )}
            {overlay.kind === "fs-more" && (
              <>
                <small>Noch mehr</small>
                <strong>+{overlay.n} Freispiele</strong>
              </>
            )}
            {overlay.kind === "fs-end" && (
              <>
                <small>Freispiele vorbei</small>
                <strong>{formatTokens(overlay.win ?? 0)} TOKEN</strong>
                <span>aus {overlay.n} Freispielen</span>
              </>
            )}
          </button>
        )}

        <div className="sm-bar">
          <div className="sm-bet" role="group" aria-label="Einsatz">
            <button type="button" onClick={() => stepBet(-1)} disabled={locked || bet <= BETS[0]!} aria-label="Einsatz verringern"><Minus size={16} /></button>
            <div><small>Einsatz</small><strong>{formatTokens(bet)}</strong></div>
            <button type="button" onClick={() => stepBet(1)} disabled={locked || bet >= BETS[BETS.length - 1]! || (BETS[BETS.indexOf(bet) + 1] ?? Infinity) > balance} aria-label="Einsatz erhöhen"><Plus size={16} /></button>
          </div>

          <div className="sm-tools">
            <div className="sm-auto-wrap">
              <button type="button" className={`sm-tool ${autoLeft !== null ? "is-on" : ""}`} onClick={() => (autoLeft !== null ? stopAuto() : setAutoMenu((v) => !v))} disabled={busy && autoLeft === null} aria-expanded={autoMenu}>
                <RotateCw size={15} aria-hidden="true" /> {autoLeft !== null ? `Auto ${autoLeft}` : "Auto"}
              </button>
              {autoMenu && (
                <div className="sm-auto-menu" role="dialog" aria-label="Auto-Spin">
                  <strong>Wie oft automatisch drehen?</strong>
                  <div>
                    {AUTO_COUNTS.map((n) => (
                      <button key={n} type="button" onClick={() => void runAuto(n)} disabled={balance < bet}>{n}</button>
                    ))}
                  </div>
                  <p>Stoppt jederzeit mit dem Stopp-Knopf – und von selbst, wenn du die Hälfte deines Guthabens vom Start verloren hast.</p>
                </div>
              )}
            </div>
            <button type="button" className={`sm-tool ${fast ? "is-on" : ""}`} onClick={toggleFast} aria-pressed={fast}>
              <Zap size={15} aria-hidden="true" /> Schnell
            </button>
          </div>

          <button
            type="button"
            className={`sm-spin ${autoLeft !== null ? "is-stop" : ""}`}
            onClick={onSpinButton}
            disabled={autoLeft === null && !overlay && (busy || balance < bet)}
            aria-label={autoLeft !== null ? "Auto-Spin stoppen" : overlay ? "Weiter" : `Drehen für ${bet} Token`}
          >
            {autoLeft !== null ? <Square size={22} fill="currentColor" /> : <RotateCw size={30} strokeWidth={2.6} className={busy ? "is-turning" : ""} />}
          </button>

          <div className={`sm-winbox ${roundWin > bet && !busy ? "is-gain" : ""}`}>
            <small>Gewinn</small>
            <strong>{formatTokens(roundWin)}</strong>
          </div>
        </div>
      </div>

      <ResultBanner kind={message.kind}>{message.text}</ResultBanner>
      <p className="sm-hint">Leertaste = Drehen · Schnell-Modus verkürzt die Animationen · Auto-Spin stoppt jederzeit</p>

      <PayTable entry={entry} />
      <SessionHistory items={history} />
    </GameLayout>
  );
}

function payText(pays: Readonly<Record<number, number>> | undefined, mode: string) {
  if (!pays) return [];
  const keys = Object.keys(pays).map(Number).sort((a, b) => b - a);
  return keys.map((k, i) => {
    const label = mode === "anywhere" || mode === "cluster" ? (i === 0 ? `${k}+` : `${k}–${keys[i - 1]! - 1}`) : `${k}×`;
    return { label, value: times(pays[k]!) };
  });
}

function PayTable({ entry }: { entry: SlotEntry }) {
  const logic = entry.def!.logic;
  const paying = logic.symbols.filter((s) => !s.role || (s.role === "wild" && s.pays)).slice().reverse();
  const specials = logic.symbols.filter((s) => s.role && s.role !== "blank" && !(s.role === "wild" && s.pays));
  const scatterFor = Object.entries(logic.scatterTrigger ?? {}).map(([n, spins]) => `${n}× = ${spins} Freispiele`).join(" · ");
  const range = (w?: readonly { value: number }[]) => (w ? `×${num(Math.min(...w.map((x) => x.value)))} bis ×${num(Math.max(...w.map((x) => x.value)))}` : "");
  return (
    <section className="sm-paytable" aria-label="Auszahlungstabelle">
      <h2>Auszahlungen <small>als Vielfaches deines Einsatzes{logic.mode === "ways" ? " · pro Weg" : ""}</small></h2>
      <div className="sm-paygrid">
        {paying.map((s) => (
          <div className="sm-paycard" key={s.id}>
            <span className="sm-paysym"><SymbolArt id={s.id} /></span>
            <div>
              <strong>{s.name}{s.role === "wild" ? " (Joker)" : ""}</strong>
              {payText(s.pays, logic.mode).map((p) => (
                <span key={p.label}><em>{p.label}</em> {p.value}</span>
              ))}
              {s.role === "wild" && logic.wildValues && <span>trägt {range(logic.wildValues)}</span>}
            </div>
          </div>
        ))}
        {specials.map((s) => (
          <div className="sm-paycard is-special" key={s.id}>
            <span className="sm-paysym"><SymbolArt id={s.id} v={s.role === "coin" ? 5 : s.role === "multi" ? (logic.hold ? 2 : 10) : undefined} /></span>
            <div>
              <strong>{s.name}</strong>
              {s.role === "scatter" && (
                <>
                  {scatterFor && <span>{scatterFor}</span>}
                  {logic.wheel && (
                    <span>
                      {logic.wheel.trigger}+ drehen das Glücksrad: 12 gleich große Felder von {times(Math.min(...logic.wheel.segments))} bis {times(Math.max(...logic.wheel.segments))}
                    </span>
                  )}
                  {logic.scatterPays && <span>zahlt {payText(logic.scatterPays, "lines").map((p) => `${p.label} ${p.value}`).join(" · ")}</span>}
                </>
              )}
              {s.role === "wild" && <span>Joker: ersetzt normale Symbole{logic.wildValues ? ` · Multiplikator ${range(logic.wildValues)}` : ""}</span>}
              {s.role === "wild" && logic.wildScatter && (
                <>
                  <span>zählt auch als Bonus: {scatterFor}</span>
                  {logic.scatterPays && <span>zahlt {payText(logic.scatterPays, "lines").map((p) => `${p.label} ${p.value}`).join(" · ")}</span>}
                </>
              )}
              {s.role === "multi" && <span>{logic.hold ? `×${num(logic.multiValues?.[0]?.value ?? 2)} auf die Summe · nur in den Respins` : `Multiplikator ${range(logic.multiValues)}`}</span>}
              {s.role === "coin" && (
                <span>
                  Wert {range(logic.coinValues).replace(/×/g, "")}× ·{" "}
                  {logic.hold ? `${logic.hold.trigger}+ starten die Respins` : logic.collectAlways ? "wird vom Joker eingesammelt" : "zählt nur in Freispielen"}
                </span>
              )}
              {s.role === "mystery" && <span>Alle Kisten werden zum gleichen Symbol</span>}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export default SlotGamePage;

/** 1580 -> "1,6k" so the wheel labels fit */
const shortTokens = (t: number) => (t >= 1000 ? `${num(Math.round(t / 100) / 10)}k` : formatTokens(t));

const WHEEL_COLORS = ["#ff5a6e", "#ffd23f", "#3a9bff", "#2fb36b", "#b46bff", "#ff9d2e"];

/** prize wheel with equal segments; turns so that segment `index` stops under the pointer */
function Wheel({ segments, index, ms }: { segments: string[]; index: number; ms: number }) {
  const seg = 360 / segments.length;
  const [angle, setAngle] = useState(0);
  useEffect(() => {
    const id = window.requestAnimationFrame(() => setAngle(360 * 5 - (index + 0.5) * seg));
    return () => window.cancelAnimationFrame(id);
  }, [index, seg]);
  const point = (deg: number) => {
    const a = ((deg - 90) * Math.PI) / 180;
    return `${(Math.cos(a) * 100).toFixed(2)} ${(Math.sin(a) * 100).toFixed(2)}`;
  };
  return (
    <span className="sm-wheel" aria-hidden="true">
      <svg viewBox="-108 -108 216 216" style={{ transform: `rotate(${angle}deg)`, transition: `transform ${ms}ms cubic-bezier(.12,.7,.18,1)` }}>
        {segments.map((label, i) => (
          <g key={i}>
            <path d={`M0 0 L${point(i * seg)} A100 100 0 0 1 ${point((i + 1) * seg)} Z`} fill={WHEEL_COLORS[i % WHEEL_COLORS.length]} stroke="#22152b" strokeWidth="3" />
            <text transform={`rotate(${(i + 0.5) * seg}) translate(0 -72)`} textAnchor="middle" dominantBaseline="middle" className="sm-wheel-label">
              {label}
            </text>
          </g>
        ))}
        <circle r="100" fill="none" stroke="#22152b" strokeWidth="6" />
        <circle r="16" fill="#ffd23f" stroke="#22152b" strokeWidth="4" />
      </svg>
      <span className="sm-wheel-pointer" />
    </span>
  );
}
