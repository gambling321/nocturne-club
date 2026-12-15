// Mines in the treasure chamber: 25 fields, 1–24 mines. The round value follows the real odds
// (0.97 / chance that all opened fields are safe), so every stop pays back about 97 %.
import { useState } from "react";
import { BetControls } from "../components/BetControls";
import { GameLayout } from "../components/GameLayout";
import { ResultBanner, type ResultKind } from "../components/ResultBanner";
import { SessionHistory } from "../components/SessionHistory";
import { useTokens } from "../context/TokenContext";
import { formatTokens, payoutFor } from "../lib/format";
import { secureInt } from "../lib/random";
import { MINE_FIELDS, MINE_OPTIONS, minesMultiplier, minesNextChance, placeMines } from "./originals/odds";
import { BombIcon, FairNote, GemIcon, Segmented, fmtChance, fmtMult, useSessionHistory } from "./originals/ui";
import "./originals/originals.css";

type Phase = "idle" | "play" | "over";
const FIELDS = Array.from({ length: MINE_FIELDS }, (_, i) => i);

export function Mines() {
  const { balance, credit, placeBet } = useTokens();
  const [bet, setBet] = useState(10);
  const [mineCount, setMineCount] = useState<number>(3);
  const [mines, setMines] = useState<Set<number>>(new Set());
  const [opened, setOpened] = useState<Set<number>>(new Set());
  const [phase, setPhase] = useState<Phase>("idle");
  const [stake, setStake] = useState(0);
  const [result, setResult] = useState<{ kind: ResultKind; text: string }>({ kind: "neutral", text: "Wähle Minen und Einsatz, dann starte die Runde." });
  const history = useSessionHistory();

  const gems = opened.size;
  const safeFields = MINE_FIELDS - mineCount;
  const nowMult = minesMultiplier(mineCount, gems);
  const nextMult = minesMultiplier(mineCount, gems + 1);
  const nextChance = minesNextChance(mineCount, gems);
  const nowPay = payoutFor(stake || bet, nowMult);

  const start = () => {
    if (phase === "play" || !placeBet(bet)) return;
    setMines(placeMines(mineCount));
    setOpened(new Set());
    setStake(bet);
    setPhase("play");
    setResult({ kind: "neutral", text: `${mineCount} ${mineCount === 1 ? "Mine liegt" : "Minen liegen"} versteckt. Öffne Felder und zahle aus, wann du willst.` });
  };

  const cashout = (count = gems) => {
    if (phase !== "play" || count < 1) return;
    const mult = minesMultiplier(mineCount, count);
    const payout = payoutFor(stake, mult);
    credit(payout);
    setPhase("over");
    setResult({ kind: "win", text: `${formatTokens(payout)} TOKEN ausgezahlt (${fmtMult(mult)}).` });
    history.push({ title: "Mines ausgezahlt", detail: `${count} Edelsteine · ${mineCount} Minen · ${fmtMult(mult)}`, change: payout - stake, tone: "win" });
  };

  const reveal = (cell: number) => {
    if (phase !== "play" || opened.has(cell)) return;
    if (mines.has(cell)) {
      setOpened((set) => new Set(set).add(cell));
      setPhase("over");
      setResult({ kind: "loss", text: `Mine! Die Runde ist vorbei – ${formatTokens(stake)} TOKEN verloren.` });
      history.push({ title: "Mines: Mine getroffen", detail: `${gems} Edelsteine · ${mineCount} Minen`, change: -stake, tone: "loss" });
      return;
    }
    const next = new Set(opened).add(cell);
    setOpened(next);
    if (next.size >= safeFields) {
      cashout(next.size);
      return;
    }
    setResult({ kind: "neutral", text: `${next.size} ${next.size === 1 ? "Edelstein" : "Edelsteine"} gefunden – jetzt ${fmtMult(minesMultiplier(mineCount, next.size))}.` });
  };

  const revealRandom = () => {
    const closed = FIELDS.filter((cell) => !opened.has(cell));
    if (closed.length) reveal(closed[secureInt(0, closed.length - 1)]!);
  };

  const tileClass = (cell: number) => {
    const isMine = mines.has(cell);
    if (opened.has(cell)) return isMine ? "is-mine is-pop" : "is-gem is-pop";
    if (phase === "over") return isMine ? "is-mine is-ghost" : "is-gem is-ghost";
    return "";
  };

  return (
    <GameLayout
      wide
      eyebrow="SCHATZKAMMER · 25 FELDER"
      title="Mines"
      description="Unter den Feldern liegen Edelsteine und Minen. Jeder Edelstein erhöht deinen Gewinn – eine Mine beendet die Runde."
      rules={<ul>
        <li>Wähle vor der Runde, wie viele Minen versteckt werden (1 bis 24).</li>
        <li>Jedes sichere Feld erhöht den Wert. Neben dem Brett steht immer die Chance, dass das nächste Feld sicher ist.</li>
        <li>Du kannst nach jedem Edelstein auszahlen. Triffst du eine Mine, ist der Einsatz weg.</li>
        <li>Die Werte folgen den echten Chancen: Auf lange Sicht kommen etwa 97 % der Einsätze zurück.</li>
      </ul>}
    >
      <div className="og">
        <section className="og-stage is-mines" aria-label="Schatzkammer">
          <div className="og-chest">
            <div className="og-mines-grid">
              {FIELDS.map((cell) => {
                const isOpen = opened.has(cell) || phase === "over";
                return (
                  <button
                    key={cell}
                    type="button"
                    className={`og-tile ${tileClass(cell)}`}
                    disabled={phase !== "play" || opened.has(cell)}
                    data-next={fmtMult(nextMult)}
                    onClick={() => reveal(cell)}
                    aria-label={isOpen ? (mines.has(cell) ? "Mine" : "Edelstein") : `Feld ${cell + 1} öffnen`}
                  >
                    {isOpen && (mines.has(cell) ? <BombIcon /> : <GemIcon />)}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        <aside className="og-panel" aria-label="Einstellungen">
          <div className="og-box">
            <span className="og-label">Minen</span>
            <Segmented label="Anzahl Minen" options={MINE_OPTIONS.map((m) => ({ value: m, label: String(m) }))} value={mineCount} onChange={setMineCount} disabled={phase === "play"} />
            <div className="og-stats">
              <div className="og-stat"><span>Jetzt</span><strong>{fmtMult(nowMult)}</strong><small>{phase === "play" && gems ? `${formatTokens(nowPay)} TOKEN` : "–"}</small></div>
              <div className="og-stat"><span>Nächstes Feld</span><strong>{gems < safeFields ? fmtMult(nextMult) : "–"}</strong><small>Chance {fmtChance(nextChance)}</small></div>
            </div>
          </div>
          <div className="og-box"><BetControls bet={bet} onBetChange={setBet} balance={balance} disabled={phase === "play"} /></div>
          {phase === "play" ? (
            <>
              <button type="button" className="og-go is-cash" disabled={gems < 1} onClick={() => cashout()}>
                {gems ? `${formatTokens(nowPay)} TOKEN auszahlen` : "Erst ein Feld öffnen"}
              </button>
              <button type="button" className="og-ghost" onClick={revealRandom}>Zufälliges Feld öffnen</button>
            </>
          ) : (
            <button type="button" className="og-go" disabled={balance < bet} onClick={start}>{formatTokens(bet)} TOKEN · Runde starten</button>
          )}
          <ResultBanner kind={result.kind}>{result.text}</ResultBanner>
          <FairNote />
        </aside>
        <div className="og-bottom"><SessionHistory items={history.items} /></div>
      </div>
    </GameLayout>
  );
}
