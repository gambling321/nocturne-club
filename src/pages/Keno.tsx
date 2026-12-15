// Keno as a ball draw: tick 1–10 of 40 numbers, ten balls roll out. Exact chances and payouts are shown
// for the current number of picks; every table pays back about 96 %.
import { useEffect, useRef, useState } from "react";
import { BetControls } from "../components/BetControls";
import { GameLayout } from "../components/GameLayout";
import { ResultBanner, type ResultKind } from "../components/ResultBanner";
import { SessionHistory } from "../components/SessionHistory";
import { useTokens } from "../context/TokenContext";
import { formatTokens, payoutFor } from "../lib/format";
import { shuffled } from "../lib/random";
import { KENO_DRAWN, KENO_MAX_PICKS, KENO_NUMBERS, drawKeno, kenoChance, kenoPays, type KenoRisk } from "./originals/odds";
import { FairNote, Segmented, fmtChance, fmtShort, reducedMotion, useSessionHistory } from "./originals/ui";
import "./originals/originals.css";

const NUMBERS = Array.from({ length: KENO_NUMBERS }, (_, i) => i + 1);
const RISKS = [{ value: "low", label: "Niedrig" }, { value: "medium", label: "Mittel" }, { value: "high", label: "Hoch" }] as const;

export function Keno() {
  const { balance, credit, placeBet } = useTokens();
  const [bet, setBet] = useState(10);
  const [risk, setRisk] = useState<KenoRisk>("medium");
  const [picks, setPicks] = useState<number[]>([]);
  const [drawn, setDrawn] = useState<number[]>([]);
  const [drawing, setDrawing] = useState(false);
  const [lastHits, setLastHits] = useState<number | null>(null);
  const [result, setResult] = useState<{ kind: ResultKind; text: string }>({ kind: "neutral", text: "Kreuze 1 bis 10 Zahlen an." });
  const history = useSessionHistory();
  const timer = useRef<number[]>([]);

  useEffect(() => () => timer.current.forEach((t) => window.clearTimeout(t)), []);

  const resetDraw = () => { setDrawn([]); setLastHits(null); };
  const toggle = (n: number) => {
    if (drawing) return;
    resetDraw();
    setPicks((list) => (list.includes(n) ? list.filter((x) => x !== n) : list.length >= KENO_MAX_PICKS ? list : [...list, n]));
  };
  const randomPicks = () => {
    if (drawing) return;
    resetDraw();
    setPicks(shuffled(NUMBERS).slice(0, picks.length || 5));
  };
  const clear = () => { if (!drawing) { resetDraw(); setPicks([]); } };

  const pays = picks.length ? kenoPays(risk, picks.length) : [];

  const play = () => {
    if (drawing || !picks.length || !placeBet(bet)) return;
    const balls = drawKeno();
    const chosen = [...picks];
    const table = kenoPays(risk, chosen.length);
    const stake = bet;
    setDrawing(true);
    setDrawn([]);
    setLastHits(null);
    setResult({ kind: "neutral", text: "Die Kugeln rollen …" });
    const finish = () => {
      const hits = balls.filter((b) => chosen.includes(b)).length;
      const mult = table[hits] ?? 0;
      const payout = payoutFor(stake, mult);
      if (payout) credit(payout);
      setDrawn(balls);
      setLastHits(hits);
      setDrawing(false);
      setResult(payout
        ? { kind: "win", text: `${hits} von ${chosen.length} getroffen – ${fmtShort(mult)}, ${formatTokens(payout)} TOKEN.` }
        : { kind: "loss", text: `${hits} von ${chosen.length} getroffen – diesmal kein Gewinn.` });
      history.push({ title: payout ? "Keno gewonnen" : "Keno verloren", detail: `${hits}/${chosen.length} Treffer · ${fmtShort(mult)}`, change: payout - stake, tone: payout ? "win" : "loss" });
    };
    if (reducedMotion()) return finish();
    timer.current = balls.map((_, i) => window.setTimeout(() => {
      setDrawn(balls.slice(0, i + 1));
      if (i === balls.length - 1) finish();
    }, 220 * (i + 1)));
  };

  const cellClass = (n: number) => {
    const p = picks.includes(n);
    const d = drawn.includes(n);
    return p && d ? "is-hit" : p ? "is-picked" : d ? "is-drawn" : "";
  };

  return (
    <GameLayout
      wide
      eyebrow="KUGEL-ZIEHUNG · 40 ZAHLEN · 10 KUGELN"
      title="Keno"
      description="Kreuze 1 bis 10 Zahlen an. Zehn Kugeln rollen aus der Trommel – je mehr deiner Zahlen dabei sind, desto mehr gewinnst du."
      rules={<ul>
        <li>Wähle 1 bis 10 Zahlen von 1 bis 40. Dann werden 10 Kugeln gezogen.</li>
        <li>Die Tabelle rechts zeigt für deine Anzahl Zahlen, was jede Trefferzahl zahlt und wie oft sie vorkommt.</li>
        <li>Risiko „Hoch“: seltener Gewinne, dafür größere. „Niedrig“: öfter, aber kleiner.</li>
        <li>Jede Tabelle zahlt auf lange Sicht etwa 96 % der Einsätze zurück.</li>
      </ul>}
    >
      <div className="og">
        <section className="og-stage is-keno" aria-label="Spielschein">
          <div className="og-tray" aria-label="Gezogene Kugeln">
            {Array.from({ length: KENO_DRAWN }, (_, i) => {
              const n = drawn[i];
              return n === undefined
                ? <span key={i} className="og-ball is-empty" />
                : <span key={i} className={`og-ball is-new ${picks.includes(n) ? "is-hit" : ""}`}>{n}</span>;
            })}
          </div>
          <div className="og-board">
            {NUMBERS.map((n) => (
              <button key={n} type="button" className={`og-num ${cellClass(n)}`} aria-pressed={picks.includes(n)} disabled={drawing || (!picks.includes(n) && picks.length >= KENO_MAX_PICKS)} onClick={() => toggle(n)}>{n}</button>
            ))}
          </div>
        </section>

        <aside className="og-panel" aria-label="Einstellungen">
          <div className="og-box">
            <span className="og-label">Risiko</span>
            <Segmented label="Risiko" options={RISKS} value={risk} onChange={(r) => { setRisk(r); resetDraw(); }} disabled={drawing} />
          </div>
          <div className="og-box">
            <span className="og-label" style={{ display: "flex", justifyContent: "space-between" }}><span>Treffer ({picks.length} {picks.length === 1 ? "Zahl" : "Zahlen"})</span><span>Gewinn · Chance</span></span>
            {picks.length ? (
              <div className="og-pays">
                {pays.map((mult, hits) => (
                  <div key={hits} className={`${hits === lastHits ? "is-on" : ""} ${mult ? "" : "is-zero"}`}>
                    <span>{hits} Treffer</span><span><b>{mult ? fmtShort(mult) : "–"}</b> · {fmtChance(kenoChance(picks.length, hits))}</span>
                  </div>
                ))}
              </div>
            ) : <p className="og-hint">Kreuze zuerst Zahlen an – dann siehst du hier die Gewinne.</p>}
          </div>
          <div className="og-row">
            <button type="button" className="og-ghost" onClick={randomPicks} disabled={drawing}>Zufällig</button>
            <button type="button" className="og-ghost" onClick={clear} disabled={drawing || !picks.length}>Leeren</button>
          </div>
          <div className="og-box"><BetControls bet={bet} onBetChange={setBet} balance={balance} disabled={drawing} /></div>
          <button type="button" className="og-go" onClick={play} disabled={drawing || !picks.length || balance < bet}>
            {drawing ? "Ziehung läuft …" : picks.length ? `${formatTokens(bet)} TOKEN · ziehen` : "Wähle 1–10 Zahlen"}
          </button>
          <ResultBanner kind={result.kind}>{result.text}</ResultBanner>
          <FairNote percent={96} />
        </aside>
        <div className="og-bottom"><SessionHistory items={history.items} /></div>
      </div>
    </GameLayout>
  );
}
