// Coin Flip on the empty craps felt from the lobby: a brass coin is tossed high and lands between the two fields.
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
import { Badge, BetField, ChipStack, TableStage } from "../tables/TableStage";

type Side = "Kopf" | "Zahl";

const L = tables.coin;
const W = 2.6; // metres across the image (render_tables.py: coin())
const H = 1.6;
const px = (dx: number) => 50 + (dx / W) * 100;
const py = (dy: number) => 50 - (dy / H) * 100;
const FIELD: Record<Side, Pt> = { Kopf: [px(-0.62), py(-0.06)], Zahl: [px(0.62), py(-0.06)] };
const FIELD_W = (0.5 / W) * 100;
const chipW = ((2 * 0.0195) / W) * 100 * CHIP_SCALE;
const COIN = 7.5; // coin diameter in % of the image width
const EDGE_LAYERS = 9;
const START: Pt = [50, 96];

function CoinFace({ side }: { side: Side }) {
  return (
    <span className={`coin3d-face ${side === "Kopf" ? "is-heads" : "is-tails"}`}>
      {side === "Kopf"
        ? <><b className="coin3d-crown" aria-hidden="true">♛</b><small>KOPF</small></>
        : <><b className="coin3d-num" aria-hidden="true">1</b><small>ZAHL</small></>}
    </span>
  );
}

type Toss = { id: number; side: Side; end: Pt; turns: number };

function Coin({ toss }: { toss: Toss | null }) {
  const reduced = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const end = toss?.end ?? [50, 48];
  const finalX = toss ? toss.turns * 360 + (toss.side === "Zahl" ? 180 : 0) : 0;
  const d = reduced ? 0.01 : 1.9;
  return (
    <motion.div
      key={toss?.id ?? "idle"}
      className="coin3d-wrap"
      style={{ width: `${COIN}%`, "--coin": `${COIN}cqw` } as CSSProperties}
      initial={toss ? { left: `${START[0]}%`, top: `${START[1]}%`, scale: 0.9 } : false}
      animate={{ left: [`${START[0]}%`, `${(START[0] + end[0]) / 2}%`, `${end[0]}%`, `${end[0]}%`], top: [`${START[1]}%`, `${end[1] - 8}%`, `${end[1]}%`, `${end[1]}%`], scale: [0.9, 2.35, 1.04, 1] }}
      transition={{ duration: d, times: [0, 0.45, 0.88, 1], ease: ["easeOut", "easeIn", "easeOut"] }}
    >
      <motion.span
        className="coin3d-shadow"
        animate={toss ? { opacity: [0.65, 0.15, 0.7, 0.7], scale: [1, 0.55, 1.05, 1] } : { opacity: 0.7 }}
        transition={{ duration: d, times: [0, 0.45, 0.88, 1] }}
      />
      <motion.div
        className="coin3d"
        initial={{ rotateX: 0 }}
        animate={{ rotateX: [0, finalX - 40, finalX + 12, finalX] }}
        transition={{ duration: d, times: [0, 0.82, 0.92, 1], ease: ["linear", "easeOut", "easeInOut"] }}
      >
        {Array.from({ length: EDGE_LAYERS }, (_, i) => (
          <span key={i} className="coin3d-edge" style={{ "--z": (i - (EDGE_LAYERS - 1) / 2) / (EDGE_LAYERS - 1) } as CSSProperties} />
        ))}
        <CoinFace side="Kopf" />
        <CoinFace side="Zahl" />
      </motion.div>
    </motion.div>
  );
}

export function CoinFlip() {
  const { balance, credit, placeBet } = useTokens();
  const [bet, setBet] = useState(10);
  const [choice, setChoice] = useState<Side>("Kopf");
  const [result, setResult] = useState<Side | null>(null);
  const [flipping, setFlipping] = useState(false);
  const [message, setMessage] = useState("Wähle Kopf oder Zahl. Jede Seite hat dieselbe Chance.");
  const [kind, setKind] = useState<ResultKind>("neutral");
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [toss, setToss] = useState<Toss | null>(null);
  const [round, setRound] = useState(0);
  const [stake, setStake] = useState<{ amount: number; on: Side } | null>(null);
  const [fate, setFate] = useState<"none" | "won" | "lost">("none");
  const [winAmount, setWinAmount] = useState(0);

  useEffect(() => {
    if (balance > 0) setBet((current) => Math.max(1, Math.min(current, balance)));
  }, [balance]);

  const flip = async () => {
    if (flipping || bet > balance || !placeBet(bet)) return;
    const chosen = choice;
    const landed: Side = secureInt(0, 1) ? "Kopf" : "Zahl";
    setFlipping(true);
    setResult(null);
    setKind("neutral");
    setMessage("Die Münze ist in der Luft …");
    setRound((value) => value + 1);
    setStake({ amount: bet, on: chosen });
    setFate("none");
    setWinAmount(0);
    setToss({ id: Date.now(), side: landed, end: [50 + secureInt(-3, 3), 47 + secureInt(-3, 3)], turns: secureInt(7, 10) });
    await sleep(2050);
    setResult(landed);
    const won = landed === chosen;
    const payout = won ? payoutFor(bet, 1.95) : 0;
    if (payout) credit(payout);
    setFate(won ? "won" : "lost");
    setWinAmount(payout - bet);
    setKind(won ? "win" : "loss");
    setMessage(won ? `${landed} – Treffer. ${formatTokens(payout)} TOKEN wurden gutgeschrieben.` : `${landed} – diese Runde geht nicht auf.`);
    setHistory((items) => [{ id: Date.now(), title: won ? "Coin Flip gewonnen" : "Coin Flip verloren", detail: `${chosen} gewählt · ${landed} gefallen`, change: payout - bet, tone: won ? "win" as const : "loss" as const }, ...items].slice(0, 5));
    setFlipping(false);
  };

  return (
    <GameLayout
      wide
      eyebrow="FIFTY / FIFTY"
      title="Coin Flip"
      description="Eine Messingmünze, hoch geworfen über dem Würfeltisch der Lobby: Kopf oder Zahl."
      rules={<ul><li>Wähle vor dem Wurf Kopf oder Zahl – per Tipp auf das Feld.</li><li>Beide Seiten haben eine Gewinnchance von 50 %.</li><li>Ein Treffer zahlt den Einsatz mit ×1,95 aus.</li></ul>}
    >
      <div className="tbl-game">
        <TableStage image={L.image} w={L.w} h={L.h} label="Münztisch von oben" minWidth={560} crop={[0, 9, 100, 81]}>
          {(["Kopf", "Zahl"] as Side[]).map((side) => (
            <BetField key={side} p={FIELD[side]} size={FIELD_W} selected={choice === side} disabled={flipping} onClick={() => setChoice(side)} label={`Auf ${side} setzen, Auszahlung 1,95-fach`}>
              <span className={`coin-field-print ${result === side ? "is-hit" : ""}`}>
                <i aria-hidden="true">{side === "Kopf" ? "♛" : "1"}</i>
                {side}
                <small>×1,95</small>
              </span>
            </BetField>
          ))}
          <Coin toss={toss} />
          {result && toss && <Badge p={[toss.end[0], toss.end[1] + 9]} tone={kind === "win" ? "win" : "neutral"}>{result}</Badge>}
          {stake && <ChipStack key={`s${round}-${fate}`} p={[FIELD[stake.on][0], FIELD[stake.on][1] + 12]} from={fate === "none" ? [FIELD[stake.on][0], 100] : undefined} amount={stake.amount} size={chipW} leave={fate === "lost"} label={fate !== "lost"} />}
          {stake && fate === "won" && winAmount > 0 && <ChipStack key={`w${round}`} p={[FIELD[stake.on][0] + chipW * 1.3, FIELD[stake.on][1] + 12]} from={[FIELD[stake.on][0], 0]} amount={winAmount} size={chipW} win />}
        </TableStage>
        <p className="tbl-hint">Tippe auf Kopf oder Zahl und wirf die Münze.</p>
        <ResultBanner kind={kind}>{message}</ResultBanner>
        <div className="game-action-area">
          <BetControls bet={bet} onBetChange={setBet} balance={balance} disabled={flipping} label={`Einsatz auf ${choice}`} />
          <button className="primary-action" type="button" disabled={flipping || balance < 1 || bet > balance} onClick={flip}>{flipping ? "Münze fällt …" : `${formatTokens(bet)} TOKEN auf ${choice} · werfen`}</button>
        </div>
        <SessionHistory items={history} />
      </div>
    </GameLayout>
  );
}

export default CoinFlip;
