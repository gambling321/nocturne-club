// Limbo at the neon bar: pick a target, the sign lights up a number. Reaching the target pays exactly the target.
// Chance = 0.97 / target, so it pays back 97 % in the long run.
import { useEffect, useRef, useState } from "react";
import { BetControls } from "../components/BetControls";
import { GameLayout } from "../components/GameLayout";
import { ResultBanner, type ResultKind } from "../components/ResultBanner";
import { SessionHistory } from "../components/SessionHistory";
import { useTokens } from "../context/TokenContext";
import { formatTokens, payoutFor } from "../lib/format";
import { reachChance, rollMultiplier, targetForChance } from "./originals/odds";
import { FairNote, fmtMult, fmtShort, parseNumber, reducedMotion, useSessionHistory } from "./originals/ui";
import "./originals/originals.css";

const MIN_TARGET = 1.01;
const MAX_TARGET = 1000;
const QUICK = [1.5, 2, 5, 10, 100];
const clampTarget = (value: number) => Math.min(MAX_TARGET, Math.max(MIN_TARGET, Math.floor(value * 100 + 1e-9) / 100));
const pos = (value: number) => `${Math.min(100, Math.max(0, (Math.log10(value) / 3) * 100))}%`;
const pctText = (target: number) => (reachChance(target) * 100).toFixed(target > 100 ? 3 : 2).replace(".", ",");
const multText = (target: number) => target.toFixed(2).replace(".", ",");

export function Limbo() {
  const { balance, credit, placeBet } = useTokens();
  const [bet, setBet] = useState(10);
  const [target, setTarget] = useState(2);
  const [targetText, setTargetText] = useState(multText(2));
  const [chanceText, setChanceText] = useState(pctText(2));
  const [shown, setShown] = useState<number | null>(null);
  const [outcome, setOutcome] = useState<"win" | "loss" | null>(null);
  const [rolling, setRolling] = useState(false);
  const [recent, setRecent] = useState<{ value: number; win: boolean }[]>([]);
  const [result, setResult] = useState<{ kind: ResultKind; text: string }>({ kind: "neutral", text: "Wähle ein Ziel – je höher, desto seltener, aber desto mehr." });
  const history = useSessionHistory();
  const frame = useRef(0);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const applyTarget = (value: number) => {
    const next = clampTarget(value);
    setTarget(next);
    setTargetText(multText(next));
    setChanceText(pctText(next));
  };
  const commitTarget = () => {
    const value = parseNumber(targetText);
    applyTarget(Number.isFinite(value) ? value : target);
  };
  const commitChance = () => {
    const value = parseNumber(chanceText);
    if (!Number.isFinite(value) || value <= 0) return applyTarget(target);
    applyTarget(targetForChance(Math.min(96, value) / 100));
  };

  const play = () => {
    if (rolling || !placeBet(bet)) return;
    const value = rollMultiplier();
    const goal = target;
    const stake = bet;
    setRolling(true);
    setOutcome(null);
    const done = () => {
      const win = value >= goal;
      const payout = win ? payoutFor(stake, goal) : 0;
      if (payout) credit(payout);
      setShown(value);
      setOutcome(win ? "win" : "loss");
      setRolling(false);
      setRecent((list) => [{ value, win }, ...list].slice(0, 8));
      setResult(win
        ? { kind: "win", text: `${fmtMult(value)} – Ziel ${fmtMult(goal)} erreicht! ${formatTokens(payout)} TOKEN.` }
        : { kind: "loss", text: `${fmtMult(value)} – unter deinem Ziel von ${fmtMult(goal)}.` });
      history.push({ title: win ? "Limbo gewonnen" : "Limbo verloren", detail: `Ziel ${fmtMult(goal)} · Ergebnis ${fmtMult(value)}`, change: payout - stake, tone: win ? "win" : "loss" });
    };
    if (reducedMotion()) return done();
    // the number climbs from ×1,00 to the result (log scale, eased)
    const start = performance.now();
    const duration = 650;
    const step = () => {
      const p = Math.min(1, (performance.now() - start) / duration);
      const eased = 1 - (1 - p) ** 3;
      setShown(Math.floor(Math.exp(Math.log(value) * eased) * 100) / 100);
      if (p < 1) frame.current = requestAnimationFrame(step);
      else done();
    };
    frame.current = requestAnimationFrame(step);
  };

  const neon = outcome === "win" ? "is-win" : outcome === "loss" ? "is-loss" : "";
  const label = rolling ? "…" : outcome === "win" ? "GEWONNEN" : outcome === "loss" ? "LEIDER DRUNTER" : "BEREIT";

  return (
    <GameLayout
      wide
      eyebrow="NEON-BAR · SETZE DEIN ZIEL"
      title="Limbo"
      description="Wähle ein Ziel. Leuchtet die Zahl mindestens so hoch auf, gewinnst du genau dein Ziel mal den Einsatz."
      rules={<ul>
        <li>Lege ein Ziel zwischen ×1,01 und ×1.000 fest – oder gib direkt die Gewinnchance ein.</li>
        <li>Ist die leuchtende Zahl mindestens so hoch wie dein Ziel, bekommst du Einsatz × Ziel.</li>
        <li>Die Chance ist 97 % geteilt durch das Ziel: ×2 gewinnt in 48,5 % der Runden, ×10 in 9,7 %.</li>
      </ul>}
    >
      <div className="og">
        <section className="og-stage is-limbo" aria-label="Neon-Schild">
          <div className={`og-neon ${neon}`} aria-live="polite">
            <span>{label}</span>
            <strong>{shown === null ? "×–" : fmtMult(shown)}</strong>
          </div>
          <div className="og-scale" aria-hidden="true">
            <div className="og-scale-bar" style={{ background: `linear-gradient(90deg, #ff4f7a 0 ${pos(target)}, #5affc8 ${pos(target)} 100%)`, opacity: 0.85 }}>
              <span className="og-scale-mark" style={{ left: pos(target) }} />
              {shown !== null && !rolling && <span className="og-scale-dot" style={{ left: pos(shown) }} />}
            </div>
            <div className="og-scale-labels">
              <span style={{ left: "0%" }}>×1</span>
              <span style={{ left: pos(10) }}>×10</span>
              <span style={{ left: pos(100) }}>×100</span>
              <span style={{ left: "100%" }}>×1.000</span>
            </div>
          </div>
          <div className="og-pills" aria-label="Letzte Ergebnisse">
            {recent.map((r, i) => <span key={i} className={`og-pill ${r.win ? "is-win" : "is-loss"}`}>{fmtMult(r.value)}</span>)}
          </div>
        </section>

        <aside className="og-panel" aria-label="Einstellungen">
          <div className="og-box">
            <div className="og-stats">
              <label className="og-field">Ziel (×)
                <input inputMode="decimal" value={targetText} disabled={rolling} onChange={(e) => setTargetText(e.target.value)} onBlur={commitTarget} onKeyDown={(e) => e.key === "Enter" && commitTarget()} />
              </label>
              <label className="og-field">Gewinnchance (%)
                <input inputMode="decimal" value={chanceText} disabled={rolling} onChange={(e) => setChanceText(e.target.value)} onBlur={commitChance} onKeyDown={(e) => e.key === "Enter" && commitChance()} />
              </label>
            </div>
            <div className="og-quick" role="group" aria-label="Schnell-Ziele">
              {QUICK.map((x) => <button key={x} type="button" aria-pressed={target === x} disabled={rolling} onClick={() => applyTarget(x)}>{fmtShort(x)}</button>)}
            </div>
            <span className="og-hint">Bei Gewinn: <b style={{ color: "#f0d79a" }}>{formatTokens(payoutFor(bet, target))} TOKEN</b></span>
          </div>
          <div className="og-box"><BetControls bet={bet} onBetChange={setBet} balance={balance} disabled={rolling} /></div>
          <button type="button" className="og-go" onClick={play} disabled={rolling || balance < bet}>{rolling ? "Die Zahl leuchtet auf …" : `${formatTokens(bet)} TOKEN · springen`}</button>
          <ResultBanner kind={result.kind}>{result.text}</ResultBanner>
          <FairNote />
        </aside>
        <div className="og-bottom"><SessionHistory items={history.items} /></div>
      </div>
    </GameLayout>
  );
}
