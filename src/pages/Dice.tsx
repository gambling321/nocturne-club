// Dice at the craps table from the lobby: two real dice are thrown against the far wall.
// Bets: under 7 / exactly 7 / over 7 on the front band, or an exact sum in one of the six boxes.
import { motion } from "framer-motion";
import { useEffect, useState, type CSSProperties } from "react";
import { BetControls } from "../components/BetControls";
import { GameLayout } from "../components/GameLayout";
import { ResultBanner, type ResultKind } from "../components/ResultBanner";
import { SessionHistory } from "../components/SessionHistory";
import { useTokens } from "../context/TokenContext";
import { formatTokens, payoutFor, sleep } from "../lib/format";
import { secureInt } from "../lib/random";
import type { HistoryItem } from "../types";
import { CHIP_SCALE, tables, type Pt } from "../tables/layout";
import { at, Badge, BetField, ChipStack, TableStage } from "../tables/TableStage";

const L = tables.craps;
const W = 3.4; // metres shown across the image (see render_tables.py)
const H = 1.95;
const px = (dx: number) => 50 + (dx / W) * 100; // table-local metres -> image %
const py = (dy: number) => 50 - (dy / H) * 100;
const chipW = ((2 * 0.0195) / W) * 100 * CHIP_SCALE;
const DIE = 3.3; // die size in % of the image width

type DiceBet = { kind: "under" | "seven" | "over" } | { kind: "sum"; value: 4 | 5 | 6 | 8 | 9 | 10 };

const SUM_MULT: Record<number, number> = { 4: 11.5, 10: 11.5, 5: 8.6, 9: 8.6, 6: 6.9, 8: 6.9 };
const BOX_SUMS = [4, 5, 6, 8, 9, 10] as const;
const boxes = BOX_SUMS.map((value, k) => ({ value, p: [px(-0.55 + k * 0.22), py(0.2)] as Pt }));
const BAND_Y = py(-0.385);
const band = {
  under: { p: [31, BAND_Y] as Pt, w: 23 },
  seven: { p: [50, BAND_Y] as Pt, w: 11 },
  over: { p: [69, BAND_Y] as Pt, w: 23 },
};
const BAND_H = ((0.15 / H) * 100 * 1376) / 2400; // band height expressed in % of width (for the aspect ratio)

function multiplierFor(bet: DiceBet) {
  return bet.kind === "sum" ? SUM_MULT[bet.value]! : bet.kind === "seven" ? 5.75 : 2.3;
}
function labelFor(bet: DiceBet) {
  return bet.kind === "sum" ? `Summe ${bet.value}` : bet.kind === "seven" ? "Genau 7" : bet.kind === "under" ? "Unter 7" : "Über 7";
}
function wins(bet: DiceBet, sum: number) {
  if (bet.kind === "sum") return sum === bet.value;
  if (bet.kind === "seven") return sum === 7;
  return bet.kind === "under" ? sum < 7 : sum > 7;
}
function pointOf(bet: DiceBet): Pt {
  return bet.kind === "sum" ? boxes.find((b) => b.value === bet.value)!.p : band[bet.kind].p;
}
const same = (a: DiceBet, b: DiceBet) => a.kind === b.kind && (a.kind !== "sum" || (b.kind === "sum" && a.value === b.value));

// cube orientation that shows face v on top: [rotateX, rotateY]
const FACE_UP: Record<number, [number, number]> = { 1: [0, 0], 6: [0, 180], 3: [0, -90], 4: [0, 90], 2: [-90, 0], 5: [90, 0] };
const PIPS: Record<number, number[]> = { 1: [4], 2: [2, 6], 3: [2, 4, 6], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };

function Face({ value, className }: { value: number; className: string }) {
  return (
    <span className={`die-face ${className} ${value === 1 ? "is-one" : ""}`}>
      {Array.from({ length: 9 }, (_, i) => <i key={i} className={PIPS[value]!.includes(i) ? "pip" : ""} />)}
    </span>
  );
}

type Throw = { id: number; values: [number, number]; ends: [Pt, Pt]; walls: [Pt, Pt]; spins: [number, number][]; turns: [number, number] };

function Die({ t, index }: { t: Throw; index: number }) {
  const end = t.ends[index]!;
  const start: Pt = [86, 47 + index * 8];
  const wall = t.walls[index]!;
  const [rx, ry] = FACE_UP[t.values[index]!]!;
  const [sx, sy] = t.spins[index]!;
  const reduced = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const duration = reduced ? 0.01 : 1.65;
  return (
    <motion.div
      className="die-wrap"
      style={{ width: `${DIE}%`, "--d": `${DIE}cqw` } as CSSProperties}
      initial={{ left: `${start[0]}%`, top: `${start[1]}%`, rotate: 0, scale: 1 }}
      animate={{ left: [`${start[0]}%`, `${wall[0]}%`, `${end[0]}%`], top: [`${start[1]}%`, `${wall[1]}%`, `${end[1]}%`], rotate: [0, 240, t.turns[index]!], scale: [1, 1.35, 1.12, 1] }}
      transition={{ duration, times: [0, 0.5, 1], ease: ["easeOut", [0.2, 0.7, 0.3, 1]], scale: { duration, times: [0, 0.3, 0.6, 1] } }}
    >
      <span className="die-shadow" />
      <motion.div
        className="die-cube"
        initial={{ rotateX: 0, rotateY: 0 }}
        animate={{ rotateX: rx + sx * 360, rotateY: ry + sy * 360 }}
        transition={{ duration: duration * 0.92, ease: [0.25, 0.65, 0.3, 1] }}
      >
        <Face value={1} className="f-front" />
        <Face value={6} className="f-back" />
        <Face value={3} className="f-right" />
        <Face value={4} className="f-left" />
        <Face value={2} className="f-top" />
        <Face value={5} className="f-bottom" />
      </motion.div>
    </motion.div>
  );
}

export function Dice() {
  const { balance, credit, placeBet } = useTokens();
  const [bet, setBet] = useState(10);
  const [choice, setChoice] = useState<DiceBet>({ kind: "over" });
  const [isRolling, setIsRolling] = useState(false);
  const [toss, setToss] = useState<Throw | null>(null);
  const [sum, setSum] = useState<number | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [message, setMessage] = useState("Lege deinen Einsatz auf ein Feld und wirf die Würfel.");
  const [resultKind, setResultKind] = useState<ResultKind>("neutral");
  const [round, setRound] = useState(0);
  const [stake, setStake] = useState<{ amount: number; on: DiceBet } | null>(null);
  const [fate, setFate] = useState<"none" | "won" | "lost">("none");
  const [winAmount, setWinAmount] = useState(0);

  useEffect(() => {
    if (balance > 0) setBet((current) => Math.max(1, Math.min(current, balance)));
  }, [balance]);

  const roll = async () => {
    if (isRolling || balance < 1 || bet > balance) return;
    const chosen = choice;
    if (!placeBet(bet)) {
      setResultKind("loss");
      setMessage("Der Einsatz ist nicht mehr verfügbar.");
      return;
    }
    const values: [number, number] = [secureInt(1, 6), secureInt(1, 6)];
    const total = values[0] + values[1];
    const cx = secureInt(32, 52);
    setIsRolling(true);
    setSum(null);
    setResultKind("neutral");
    setMessage("Die Würfel rollen …");
    setRound((value) => value + 1);
    setStake({ amount: bet, on: chosen });
    setFate("none");
    setWinAmount(0);
    setToss({
      id: Date.now(),
      values,
      ends: [[cx, secureInt(48, 53)], [cx + secureInt(5, 9), secureInt(54, 59)]],
      walls: [[21 + secureInt(0, 5), 41 + secureInt(-2, 3)], [21 + secureInt(0, 5), 55 + secureInt(-2, 4)]],
      spins: [[secureInt(2, 4), secureInt(1, 3)], [secureInt(2, 4), secureInt(1, 3)]],
      turns: [secureInt(300, 520), secureInt(-480, -280)],
    });
    await sleep(1800);

    const won = wins(chosen, total);
    const payout = won ? payoutFor(bet, multiplierFor(chosen)) : 0;
    if (payout > 0) credit(payout);
    setSum(total);
    setFate(won ? "won" : "lost");
    setWinAmount(payout - bet);
    setResultKind(won ? "win" : "loss");
    setMessage(won
      ? `${values[0]} + ${values[1]} = ${total}. ${labelFor(chosen)} trifft: ${formatTokens(payout)} TOKEN ausgezahlt.`
      : `${values[0]} + ${values[1]} = ${total}. ${labelFor(chosen)} trifft diesmal nicht.`);
    setHistory((items) => [{ id: Date.now(), title: won ? "Würfelwurf gewonnen" : "Würfelwurf verloren", detail: `${labelFor(chosen)} · Summe ${total} · ${multiplierFor(chosen)}×`, change: payout - bet, tone: won ? "win" as const : "loss" as const }, ...items].slice(0, 5));
    setIsRolling(false);
  };

  const pick = (next: DiceBet) => { if (!isRolling) setChoice(next); };

  return (
    <GameLayout
      wide
      eyebrow="WÜRFELTISCH"
      title="Dice"
      description="Zwei echte Würfel am Würfeltisch der Lobby: Unter 7, genau 7, über 7 – oder eine genaue Summe."
      rules={(
        <ul>
          <li>Es werden zwei Würfel geworfen; gezählt wird die Summe (2 bis 12).</li>
          <li>Unter 7 und Über 7 zahlen 2,3×, genau 7 zahlt 5,75×.</li>
          <li>Genaue Summe: 4 oder 10 zahlen 11,5×, 5 oder 9 zahlen 8,6×, 6 oder 8 zahlen 6,9×.</li>
          <li>Die Auszahlung enthält den Einsatz und wird auf ganze Tokens abgerundet.</li>
        </ul>
      )}
    >
      <div className="tbl-game">
        <TableStage image={L.image} w={L.w} h={L.h} label="Würfeltisch von oben" minWidth={660} crop={[4, 10, 92, 80]}>
          {boxes.map((b) => (
            <BetField key={b.value} p={b.p} size={5.6} aspect={1.11} round={false} selected={same(choice, { kind: "sum", value: b.value })} disabled={isRolling} onClick={() => pick({ kind: "sum", value: b.value })} label={`Auf Summe ${b.value} setzen, ${SUM_MULT[b.value]}-fach`}>
              <b className="dice-box-num">{b.value}</b><small>×{String(SUM_MULT[b.value]).replace(".", ",")}</small>
            </BetField>
          ))}
          {(["under", "seven", "over"] as const).map((k) => (
            <BetField key={k} p={band[k].p} size={band[k].w} aspect={band[k].w / BAND_H} round={false} selected={same(choice, { kind: k })} disabled={isRolling} onClick={() => pick({ kind: k })} label={`Auf ${labelFor({ kind: k })} setzen`}>
              {labelFor({ kind: k })}<small>×{k === "seven" ? "5,75" : "2,3"}</small>
            </BetField>
          ))}
          <i className="dice-band-marks" style={{ left: `${band.seven.p[0] - band.seven.w / 2}%`, width: `${band.seven.w}%`, top: `${BAND_Y}%` }} aria-hidden="true" />

          {toss && <Die key={`${toss.id}-a`} t={toss} index={0} />}
          {toss && <Die key={`${toss.id}-b`} t={toss} index={1} />}
          {sum !== null && toss && <Badge p={[toss.ends[0][0] + 4, toss.ends[1][1] + 6]} tone={resultKind === "win" ? "win" : "neutral"}>Summe {sum}</Badge>}

          {stake && <ChipStack key={`s${round}-${fate}`} p={pointOf(stake.on)} from={fate === "none" ? [pointOf(stake.on)[0], 100] : undefined} amount={stake.amount} size={chipW} leave={fate === "lost"} label={fate !== "lost"} />}
          {stake && fate === "won" && winAmount > 0 && <ChipStack key={`w${round}`} p={[pointOf(stake.on)[0] + chipW * 1.3, pointOf(stake.on)[1]]} from={[pointOf(stake.on)[0], 0]} amount={winAmount} size={chipW} win />}
          <div className="tbl-box-label" style={at([50, py(0.36)])}>Genaue Summe</div>
        </TableStage>
        <p className="tbl-hint">Tippe auf ein Feld: vorne Unter 7 / genau 7 / Über 7, oben eine genaue Summe.</p>

        <ResultBanner kind={resultKind}>{message}</ResultBanner>

        <div className="game-action-area">
          <BetControls bet={bet} onBetChange={setBet} balance={balance} disabled={isRolling} label={`Einsatz auf ${labelFor(choice)}`} />
          <button className="primary-action" type="button" onClick={roll} disabled={isRolling || balance < 1 || bet > balance}>
            {isRolling ? "Würfel rollen …" : `${formatTokens(bet)} TOKEN · Würfeln (${labelFor(choice)} ×${String(multiplierFor(choice)).replace(".", ",")})`}
          </button>
        </div>

        <SessionHistory items={history} />
      </div>
    </GameLayout>
  );
}

export default Dice;
