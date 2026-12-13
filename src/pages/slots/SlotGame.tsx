// The screen for every video slot: machine, control bar (bet, auto spin, fast mode, spin),
// free spin overlays and pay table. The round itself is worked out by machine.ts.
import { useEffect, useRef, useState } from "react";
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
import { pickW, playRound, reelTable, type Cell, type Grid, type Spin, type Step } from "./machine";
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
type Overlay = { kind: "fs-start" | "fs-more" | "fs-end"; n: number; win?: number } | null;
type FsState = { left: number; played: number } | null;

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
  const scatterName = logic.symbols.find((s) => s.role === "scatter")?.name ?? "Bonus";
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
    setHl(null);
    setLanded(false);
    const quick = turboRef.current;
    setStrips((current) =>
      final.map((col, c) => {
        const now = current[c] ?? [];
        const visible = now.slice(Math.max(0, now.length - logic.rows));
        const table = reelTable(logic, spin.free, c);
        const filler = Array.from({ length: (quick ? 4 : 9) + c * (quick ? 1 : 3) }, () => ({ id: pickW(table, visualPick) }));
        return [...visible, ...filler, ...col.map((cell) => ({ id: cell.id, v: cell.v }))];
      }),
    );
    showGrid(final);
    setSpinId((n) => n + 1);
    await sleep(t().reel(logic.cols - 1) * 1000 + 80);
    setLanded(true);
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
      before = step.grid;
      if ((logic.ladder || logic.fs?.ladder || logic.fs?.progressive) && step.mult > 1) setMultBadge(`×${num(step.mult)}`);
      if (!step.wins.length) continue;
      const cells = new Set(step.wins.flatMap((w) => w.cells.map(([c, r]) => posKey(c, r))));
      setHl({ cells, lines: step.wins.flatMap((w) => (w.line === undefined ? [] : [w.line])) });
      acc.value += step.win;
      setRoundWin(payoutTokens(stake, acc.value));
      showPopup(`+${formatTokens(payoutTokens(stake, step.win))}${step.mult > 1 ? `  (×${num(step.mult)})` : ""}`);
      await sleep(t().win);
      if (drop && step.removed.length) {
        setRemoved(new Set(step.removed));
        setPhase("pop");
        await sleep(t().pop);
      }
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
    if (spin.collectWin > 0) {
      setHl({ cells: new Set(spin.collectCells.map(([c, r]) => posKey(c, r))), lines: [] });
      showPopup(`Eingesammelt +${formatTokens(payoutTokens(stake, spin.collectWin))}`);
      await sleep(t().extra);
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
      for (let i = 0; i < 5000 && !round.free.length; i += 1) round = playRound(logic, cryptoPick, keyRef.current);
    }
    keyRef.current += 100_000;
    const acc = { value: 0 };

    await playSpin(round.base, stake, acc);
    setMultBadge(null);

    if (round.free.length && alive.current) {
      const fsStart = acc.value;
      setPopup(null);
      setOverlay({ kind: "fs-start", n: round.base.awarded });
      await waitOverlay(t().overlay);
      setOverlay(null);
      let left = round.base.awarded;
      let played = 0;
      if (logic.fs?.multiplier) setMultBadge(`×${num(logic.fs.multiplier)}`);
      if (logic.fs?.progressive) setMultBadge("×1");
      for (const spin of round.free) {
        if (!alive.current) break;
        left -= 1;
        played += 1;
        setFsState({ left, played });
        await playSpin(spin, stake, acc);
        if (logic.fs?.multiAdd && spin.fsMult > 0) setMultBadge(`×${num(spin.fsMult)}`);
        if (logic.fs?.progressive) setMultBadge(`×${num(spin.fsMult)}`);
        if (spin.awarded) {
          left += spin.awarded;
          setFsState({ left, played });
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
    }

    const payout = payoutTokens(stake, round.total);
    if (payout > 0) credit(payout);
    setRoundWin(payout);
    const o = outcome(stake, payout);
    const bonus = round.free.length ? `${round.free.length} Freispiele · ` : "";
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
                    className={`xs-cell ${shown && landed && isWin(c, row) ? "is-win" : ""} ${shown && landed && isDim(c, row) ? "is-dim" : ""}`}
                    style={{ height: `${100 / len}%` }}
                  >
                    <SymbolArt id={cell.id} v={shown ? cell.v : undefined} />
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
            <span key={`s${c}-${r}`} className={`sm-over sm-sticky ${isWin(c, r) ? "is-win" : ""}`} style={cellStyle(c, r)}>
              <SymbolArt id={cell.id} v={cell.v} />
            </span>
          ) : null,
        ),
      )}
      {landed &&
        grid.map((col, c) =>
          col[0]?.expanded ? (
            <span key={`e${c}`} className={`sm-over sm-expand ${hl && col.some((_, r) => isWin(c, r)) ? "is-win" : ""}`} style={cellStyle(c, 0, rows)}>
              <SymbolArt id={col.find((x) => x.id === wild?.id)?.id ?? wild!.id} />
            </span>
          ) : null,
        )}
    </>
  );

  const dropCells = grid.map((col, c) =>
    col.map((cell: Cell, r) => {
      const fall = phase === "falling" ? (falls?.get(cell.key) ?? 0) : 0;
      const popping = phase === "pop" && removed.has(cell.key);
      return (
        <span
          key={`${cell.key}-${dropStep}`}
          className={`xs-ccell ${fall > 0 ? "is-falling" : ""} ${isWin(c, r) ? "is-win" : ""} ${isDim(c, r) ? "is-dim" : ""} ${popping ? "is-pop" : ""}`}
          style={{ gridColumn: c + 1, gridRow: r + 1, "--fall": fall, "--delay": dropStep <= 1 || !falls ? "0ms" : `${c * (turbo ? 20 : 45)}ms` } as React.CSSProperties}
        >
          <SymbolArt id={cell.id} v={cell.v} label={names[cell.id]} />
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
              <span>Freispiele</span>
              <strong>{fsState.played} / {fsState.played + fsState.left}</strong>
            </div>
          )}
          {multBadge && <div className="sm-mult" role="status">{multBadge}</div>}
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
              {drop ? dropCells : reels}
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
                {Mascot && <span className="sm-overlay-mascot"><Mascot /></span>}
                <small>{scatterName}-Bonus</small>
                <strong>{overlay.n} Freispiele</strong>
                {def.bonusText && <span>{def.bonusText}</span>}
                <em>Tippen zum Starten</em>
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
    const label = mode === "anywhere" ? (i === 0 ? `${k}+` : `${k}–${keys[i - 1]! - 1}`) : `${k}×`;
    return { label, value: times(pays[k]!) };
  });
}

function PayTable({ entry }: { entry: SlotEntry }) {
  const logic = entry.def!.logic;
  const paying = logic.symbols.filter((s) => !s.role || (s.role === "wild" && s.pays)).slice().reverse();
  const specials = logic.symbols.filter((s) => s.role && !(s.role === "wild" && s.pays));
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
            <span className="sm-paysym"><SymbolArt id={s.id} v={s.role === "coin" ? 5 : s.role === "multi" ? 10 : undefined} /></span>
            <div>
              <strong>{s.name}</strong>
              {s.role === "scatter" && (
                <>
                  <span>{scatterFor}</span>
                  {logic.scatterPays && <span>zahlt {payText(logic.scatterPays, "lines").map((p) => `${p.label} ${p.value}`).join(" · ")}</span>}
                </>
              )}
              {s.role === "wild" && <span>Joker: ersetzt normale Symbole{logic.wildValues ? ` · Multiplikator ${range(logic.wildValues)}` : ""}</span>}
              {s.role === "multi" && <span>Multiplikator {range(logic.multiValues)}</span>}
              {s.role === "coin" && <span>Wert {range(logic.coinValues).replace(/×/g, "")}× · zählt nur in Freispielen</span>}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export default SlotGamePage;
