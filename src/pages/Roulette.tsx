import { useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { BetControls } from "../components/BetControls";
import { GameLayout } from "../components/GameLayout";
import { ResultBanner, type ResultKind } from "../components/ResultBanner";
import { SessionHistory } from "../components/SessionHistory";
import { useTokens } from "../context/TokenContext";
import { formatTokens, payoutFor } from "../lib/format";
import { secureInt } from "../lib/random";
import type { HistoryItem } from "../types";
import { CHIP_SCALE, imageUrl, tables, type Box, type Pt } from "../tables/layout";
import { at, Badge, BetField, ChipStack, TableStage } from "../tables/TableStage";

type BetSelection =
  | { kind: "number"; value: number }
  | { kind: "color"; value: "red" | "black" }
  | { kind: "parity"; value: "even" | "odd" }
  | { kind: "range"; value: "low" | "high" }
  | { kind: "dozen"; value: 1 | 2 | 3 }
  | { kind: "column"; value: 1 | 2 | 3 };

const RED_NUMBERS = new Set([
  1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36,
]);

const L = tables.roulette;
const chipW = L.chip * CHIP_SCALE;
const cellAspect = (L.cell[0] * L.w) / (L.cell[1] * L.h);
/** ball size in % of the wheel box */
const BALL = ((0.021 * 1.7) / 3.05) * 100 / L.rotorBox[2] * 100;
const pocketAngle = new Map(L.wheel.pockets.map(([n, a]) => [n, a]));
// radii in % of the wheel box (the box is square)
const TRACK_R = (L.wheel.trackR / L.rotorBox[2]) * 100;
const POCKET_R = (L.wheel.pocketR / L.rotorBox[2]) * 100;

// outside fields on the felt, left to right
const OUTSIDE: BetSelection[] = [
  { kind: "range", value: "low" },
  { kind: "parity", value: "even" },
  { kind: "color", value: "red" },
  { kind: "color", value: "black" },
  { kind: "parity", value: "odd" },
  { kind: "range", value: "high" },
];

const boxStyle = (b: Box): CSSProperties => ({ left: `${b[0]}%`, top: `${b[1]}%`, width: `${b[2]}%`, height: `${b[3]}%` });

function fieldPoint(sel: BetSelection): Pt {
  switch (sel.kind) {
    case "number":
      return sel.value === 0 ? [L.zero[0] + L.zero[2] / 2, L.zero[1] + L.zero[3] / 2] : L.numbers[String(sel.value)]!;
    case "column":
      return L.columns[sel.value - 1]!;
    case "dozen":
      return L.dozens[sel.value - 1]!;
    default:
      return L.outside[OUTSIDE.findIndex((o) => o.kind === sel.kind && o.value === sel.value)]!;
  }
}

function selectionLabel(selection: BetSelection): string {
  switch (selection.kind) {
    case "number":
      return `Zahl ${selection.value}`;
    case "color":
      return selection.value === "red" ? "Rot" : "Schwarz";
    case "parity":
      return selection.value === "even" ? "Gerade" : "Ungerade";
    case "range":
      return selection.value === "low" ? "1–18" : "19–36";
    case "dozen":
      return `${(selection.value - 1) * 12 + 1}–${selection.value * 12}`;
    case "column":
      return `Kolonne ${selection.value}`;
  }
}

function multiplierFor(selection: BetSelection): number {
  return selection.kind === "number" ? 36 : selection.kind === "dozen" || selection.kind === "column" ? 3 : 2;
}

function winsSelection(selection: BetSelection, winningNumber: number): boolean {
  if (winningNumber === 0) return selection.kind === "number" && selection.value === 0;

  switch (selection.kind) {
    case "number":
      return selection.value === winningNumber;
    case "color":
      return selection.value === "red"
        ? RED_NUMBERS.has(winningNumber)
        : !RED_NUMBERS.has(winningNumber);
    case "parity":
      return selection.value === "even" ? winningNumber % 2 === 0 : winningNumber % 2 === 1;
    case "range":
      return selection.value === "low" ? winningNumber <= 18 : winningNumber >= 19;
    case "dozen":
      return Math.ceil(winningNumber / 12) === selection.value;
    case "column":
      return ((winningNumber - 1) % 3) + 1 === selection.value;
  }
}

function numberDescription(number: number): string {
  if (number === 0) return "0 · Grün";
  return `${number} · ${RED_NUMBERS.has(number) ? "Rot" : "Schwarz"}`;
}

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const easeOutQuart = (t: number) => 1 - Math.pow(1 - t, 4);

export function Roulette() {
  const { balance, credit, placeBet } = useTokens();
  const [bet, setBet] = useState(10);
  const [selection, setSelection] = useState<BetSelection>({ kind: "color", value: "red" });
  const [isSpinning, setIsSpinning] = useState(false);
  const [winningNumber, setWinningNumber] = useState<number | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [message, setMessage] = useState("Tippe auf ein Feld des Tisches und starte das Rad.");
  const [resultKind, setResultKind] = useState<ResultKind>("neutral");
  const [round, setRound] = useState(0);
  const [stake, setStake] = useState<{ amount: number; on: BetSelection } | null>(null);
  const [fate, setFate] = useState<"none" | "won" | "lost">("none");
  const [winAmount, setWinAmount] = useState(0);
  const rotorRef = useRef<HTMLImageElement>(null);
  const ballRef = useRef<HTMLDivElement>(null);
  // wheel state: rotor angle and the ball's angle relative to the rotor (degrees, clockwise), ball radius
  const wheel = useRef({ rotor: 0, ball: 200, radius: POCKET_R });
  const frame = useRef(0);

  const paint = () => {
    const w = wheel.current;
    if (rotorRef.current) rotorRef.current.style.transform = `rotate(${w.rotor}deg)`;
    if (ballRef.current) {
      ballRef.current.style.transform = `rotate(${w.rotor + w.ball}deg)`;
      ballRef.current.style.setProperty("--r", `${w.radius}%`);
    }
  };

  useEffect(() => {
    paint();
    return () => cancelAnimationFrame(frame.current);
  }, []);

  useEffect(() => {
    if (balance > 0) setBet((current) => Math.max(1, Math.min(current, balance)));
  }, [balance]);

  const selectedLabel = useMemo(() => selectionLabel(selection), [selection]);
  const selectedMultiplier = useMemo(() => multiplierFor(selection), [selection]);
  const isSel = (s: BetSelection) => s.kind === selection.kind && s.value === selection.value;

  const addHistory = (item: Omit<HistoryItem, "id">) => {
    setHistory((current) => [
      { ...item, id: Date.now() + secureInt(1, 999) },
      ...current,
    ].slice(0, 5));
  };

  /** Rotor spins clockwise, the ball runs the other way on the track, drops and lands in the pocket. */
  const animateWheel = (landedOn: number) => new Promise<void>((resolve) => {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const T = reduced ? 1200 : 7000;
    const T1 = T * 0.74;
    const w = wheel.current;
    const r0 = w.rotor;
    const b0 = w.ball;
    const rotorTurn = 360 * 2 + secureInt(0, 359);
    const target = pocketAngle.get(landedOn) ?? 0;
    const back = (((b0 - target) % 360) + 360) % 360;
    const ballTurn = -(360 * 6 + back);
    const start = performance.now();
    cancelAnimationFrame(frame.current);
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / T);
      const t1 = Math.min(1, (now - start) / T1);
      w.rotor = r0 + rotorTurn * easeOut(t);
      w.ball = b0 + ballTurn * easeOutQuart(t1);
      const drop = Math.min(1, Math.max(0, (t1 - 0.55) / 0.45));
      const bounce = drop > 0 && drop < 1 ? Math.sin(drop * Math.PI * 3) * (1 - drop) * 2.2 : 0;
      w.radius = TRACK_R + (POCKET_R - TRACK_R) * easeOut(drop) + bounce;
      paint();
      if (t < 1) frame.current = requestAnimationFrame(step);
      else {
        w.rotor %= 360;
        w.ball = ((w.ball % 360) + 360) % 360;
        resolve();
      }
    };
    w.radius = TRACK_R;
    frame.current = requestAnimationFrame(step);
  });

  const spin = async () => {
    if (isSpinning || balance < 1 || bet > balance) return;

    const stakeAmount = bet;
    const placed = placeBet(stakeAmount);
    if (!placed) {
      setResultKind("loss");
      setMessage("Der Einsatz ist nicht mehr verfügbar.");
      return;
    }

    const landedOn = secureInt(0, 36);
    const chosen = selection;
    setIsSpinning(true);
    setResultKind("neutral");
    setMessage("Nichts geht mehr – die Kugel läuft …");
    setWinningNumber(null);
    setRound((value) => value + 1);
    setStake({ amount: stakeAmount, on: chosen });
    setFate("none");
    setWinAmount(0);
    await animateWheel(landedOn);

    const won = winsSelection(chosen, landedOn);
    const multiplier = multiplierFor(chosen);
    const label = selectionLabel(chosen);
    const payout = won ? payoutFor(stakeAmount, multiplier) : 0;
    const net = payout - stakeAmount;
    setWinningNumber(landedOn);
    setFate(won ? "won" : "lost");
    setWinAmount(net);

    if (payout > 0) credit(payout);

    if (won) {
      setResultKind("win");
      setMessage(`${numberDescription(landedOn)} gewinnt. ${label}: Auszahlung ${formatTokens(payout)} TOKEN.`);
    } else {
      setResultKind("loss");
      setMessage(`${numberDescription(landedOn)}. ${label} gewinnt diese Runde nicht.`);
    }
    addHistory({
      title: won ? "Roulette gewonnen" : "Roulette verloren",
      detail: `${label} · Ergebnis ${landedOn} · ${multiplier}×`,
      change: net,
      tone: won ? "win" : "loss",
    });
    setIsSpinning(false);
  };

  const choose = (next: BetSelection) => {
    if (!isSpinning) setSelection(next);
  };

  return (
    <GameLayout
      wide
      eyebrow="EUROPÄISCHES ROULETTE"
      title="Roulette Salon"
      description="Eine Null, klare Quoten und ein echter Kessel – für deine private Game Night."
      rules={(
        <ul>
          <li>Das Rad enthält die Zahlen 0 bis 36; die 0 ist grün.</li>
          <li>Einzelzahlen zahlen 36× aus, Dutzende und Kolonnen (2 to 1) 3×, einfache Chancen 2×.</li>
          <li>Der Einsatz wird vor dem Dreh abgezogen; die Auszahlung enthält den Einsatz.</li>
        </ul>
      )}
    >
      <div className="tbl-game">
        <TableStage image={L.image} w={L.w} h={L.h} label="Roulette-Tisch von oben" minWidth={720} focusX={50} crop={[0, 4, 100, 92]}>
          <div className="rl-rotor" style={boxStyle(L.rotorBox)} aria-hidden="true">
            <img ref={rotorRef} src={imageUrl("roulette_rotor")} srcSet={`${imageUrl("roulette_rotor", true)} 260w, ${imageUrl("roulette_rotor")} 520w`} sizes="25vw" alt="" draggable={false} />
          </div>
          <div className="rl-ball-layer" style={boxStyle(L.rotorBox)} aria-hidden="true">
            <div className="rl-ball-arm" ref={ballRef}><span className="rl-ball" style={{ width: `${BALL}%` }} /></div>
          </div>

          <BetField p={[L.zero[0] + L.zero[2] / 2, L.zero[1] + L.zero[3] / 2]} size={L.zero[2]} aspect={(L.zero[2] * L.w) / (L.zero[3] * L.h)} round={false} selected={isSel({ kind: "number", value: 0 })} disabled={isSpinning} onClick={() => choose({ kind: "number", value: 0 })} label="Auf 0 setzen, 36-fach" />
          {Array.from({ length: 36 }, (_, i) => i + 1).map((n) => (
            <BetField key={n} p={L.numbers[String(n)]!} size={L.cell[0]} aspect={cellAspect} round={false} selected={isSel({ kind: "number", value: n })} disabled={isSpinning} onClick={() => choose({ kind: "number", value: n })} label={`Auf ${n} setzen, 36-fach`} />
          ))}
          {L.columns.map((p, i) => (
            <BetField key={`c${i}`} p={p} size={L.cell[0] * 1.15} aspect={cellAspect * 1.15} round={false} selected={isSel({ kind: "column", value: (i + 1) as 1 | 2 | 3 })} disabled={isSpinning} onClick={() => choose({ kind: "column", value: (i + 1) as 1 | 2 | 3 })} label={`Auf Kolonne ${i + 1} setzen, 3-fach`} />
          ))}
          {L.dozens.map((p, i) => (
            <BetField key={`d${i}`} p={p} size={L.dozenSize[0]} aspect={(L.dozenSize[0] * L.w) / (L.dozenSize[1] * L.h)} round={false} selected={isSel({ kind: "dozen", value: (i + 1) as 1 | 2 | 3 })} disabled={isSpinning} onClick={() => choose({ kind: "dozen", value: (i + 1) as 1 | 2 | 3 })} label={`Auf ${i * 12 + 1} bis ${i * 12 + 12} setzen, 3-fach`} />
          ))}
          {OUTSIDE.map((sel, i) => (
            <BetField key={`o${i}`} p={L.outside[i]!} size={L.outsideSize[0]} aspect={(L.outsideSize[0] * L.w) / (L.outsideSize[1] * L.h)} round={false} selected={isSel(sel)} disabled={isSpinning} onClick={() => choose(sel)} label={`Auf ${selectionLabel(sel)} setzen, 2-fach`} />
          ))}

          {winningNumber !== null && <div className="rl-dolly" style={at(winningNumber === 0 ? [L.zero[0] + L.zero[2] / 2, L.zero[1] + L.zero[3] / 2] : L.numbers[String(winningNumber)]!)} aria-hidden="true" />}
          {stake && (
            <ChipStack key={`s${round}-${fate}`} p={fieldPoint(stake.on)} from={fate === "none" ? [fieldPoint(stake.on)[0], 100] : undefined} amount={stake.amount} size={chipW} leave={fate === "lost"} label={fate !== "lost"} />
          )}
          {stake && fate === "won" && winAmount > 0 && (
            <ChipStack key={`w${round}`} p={[fieldPoint(stake.on)[0] + chipW * 1.2, fieldPoint(stake.on)[1] - 3]} from={[fieldPoint(stake.on)[0], 0]} amount={winAmount} size={chipW} win />
          )}
          {winningNumber !== null && !isSpinning && (
            <Badge p={[L.wheel.center[0], L.wheel.center[1] + (L.rotorBox[3] / 2) + 6]} tone={resultKind === "win" ? "win" : "neutral"}>{numberDescription(winningNumber)}</Badge>
          )}
        </TableStage>
        <p className="tbl-hint">Tippe auf ein Feld des Tisches, um deinen Einsatz dorthin zu legen.</p>

        <ResultBanner kind={resultKind}>{message}</ResultBanner>

        <div className="game-action-area">
          <BetControls bet={bet} onBetChange={setBet} balance={balance} disabled={isSpinning} />
          <div className="selected-bet-summary">
            <span>Aktives Feld</span>
            <strong>{selectedLabel}</strong>
            <small>Auszahlung: {selectedMultiplier}×</small>
          </div>
          <button className="primary-action" type="button" onClick={spin} disabled={isSpinning || balance < 1 || bet > balance}>
            {isSpinning ? "Kugel läuft …" : `${formatTokens(bet)} TOKEN setzen & drehen`}
          </button>
        </div>

        <SessionHistory items={history} />
      </div>
    </GameLayout>
  );
}

export default Roulette;
