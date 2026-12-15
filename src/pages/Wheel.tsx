// Glücksrad on the fairground: 20 equal fields, every field equally likely. Three risk levels,
// each wheel pays back exactly 97 % on average (sum of all fields / 20).
import { useEffect, useRef, useState } from "react";
import { BetControls } from "../components/BetControls";
import { GameLayout } from "../components/GameLayout";
import { ResultBanner, type ResultKind } from "../components/ResultBanner";
import { SessionHistory } from "../components/SessionHistory";
import { useTokens } from "../context/TokenContext";
import { formatTokens, payoutFor, sleep } from "../lib/format";
import { secureInt } from "../lib/random";
import { WHEEL_LAYOUTS, wheelLegend, type WheelRisk } from "./originals/odds";
import { FairNote, Segmented, fmtChance, fmtShort, reducedMotion, useSessionHistory } from "./originals/ui";
import "./originals/originals.css";

const RISKS = [{ value: "low", label: "Niedrig" }, { value: "medium", label: "Mittel" }, { value: "high", label: "Hoch" }] as const;
const RISK_HINT: Record<WheelRisk, string> = {
  low: "Niedrig: drei von vier Feldern gewinnen, aber nur wenig.",
  medium: "Mittel: jedes zweite Feld gewinnt, bis ×4.",
  high: "Hoch: meist nichts, aber ein Feld zahlt ×19,4.",
};
const COLORS: Record<string, { fill: string; ink: string }> = {
  "0": { fill: "#2b2f2a", ink: "#9aa39a" },
  "1.2": { fill: "#3f8a5c", ink: "#ffffff" },
  "1.5": { fill: "#2f8f86", ink: "#ffffff" },
  "1.8": { fill: "#3a6fd1", ink: "#ffffff" },
  "2": { fill: "#8a5cd6", ink: "#ffffff" },
  "4": { fill: "#e8c46f", ink: "#1a1408" },
  "19.4": { fill: "#e8c46f", ink: "#1a1408" },
};
const colorOf = (mult: number) => COLORS[String(mult)] ?? { fill: "#c0569a", ink: "#ffffff" };
const SPIN_MS = 4600;

function pt(deg: number, r: number) {
  const a = ((deg - 90) * Math.PI) / 180;
  return `${(Math.cos(a) * r).toFixed(2)} ${(Math.sin(a) * r).toFixed(2)}`;
}

export function Wheel() {
  const { balance, credit, placeBet } = useTokens();
  const [bet, setBet] = useState(10);
  const [risk, setRisk] = useState<WheelRisk>("medium");
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [last, setLast] = useState<{ mult: number; payout: number } | null>(null);
  const [result, setResult] = useState<{ kind: ResultKind; text: string }>({ kind: "neutral", text: "Wähle ein Risiko und drehe das Rad." });
  const history = useSessionHistory();
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => { alive.current = false; };
  }, []);

  const layout = WHEEL_LAYOUTS[risk];
  const seg = 360 / layout.length;

  const spin = async () => {
    if (spinning || !placeBet(bet)) return;
    const index = secureInt(0, layout.length - 1);
    const mult = layout[index]!;
    const stake = bet;
    const jitter = secureInt(-6, 6);
    const wanted = -((index + 0.5) * seg) + jitter; // field centre under the pointer at the top
    const current = ((rotation % 360) + 360) % 360;
    const delta = (((wanted - current) % 360) + 360) % 360;
    const fast = reducedMotion();
    setSpinning(true);
    setResult({ kind: "neutral", text: "Das Rad dreht sich …" });
    setRotation(rotation + (fast ? 0 : 360 * 5) + delta);
    await sleep(fast ? 50 : SPIN_MS);
    if (!alive.current) return;
    const payout = payoutFor(stake, mult);
    if (payout) credit(payout);
    setLast({ mult, payout });
    setSpinning(false);
    setResult(payout
      ? { kind: payout >= stake ? "win" : "neutral", text: `${fmtShort(mult)} – ${formatTokens(payout)} TOKEN.` }
      : { kind: "loss", text: "×0 – diesmal nichts." });
    history.push({ title: payout ? "Glücksrad gewonnen" : "Glücksrad verloren", detail: `${fmtShort(mult)} · Risiko ${RISKS.find((r) => r.value === risk)!.label}`, change: payout - stake, tone: payout ? "win" : "loss" });
  };

  return (
    <GameLayout
      wide
      eyebrow="JAHRMARKT · 20 FELDER"
      title="Glücksrad"
      description="Jedes Feld ist gleich groß und gleich wahrscheinlich. Du siehst vorher genau, was auf dem Rad steht."
      rules={<ul>
        <li>Das Rad hat 20 gleich große Felder. Jedes Feld kommt mit 5 % Chance.</li>
        <li>Das Risiko bestimmt, welche Werte auf dem Rad stehen. Die Liste unter dem Rad zeigt jede Chance.</li>
        <li>Auf jedem Rad ergeben alle Felder zusammen im Schnitt ×0,97 – also etwa 97 % zurück.</li>
      </ul>}
    >
      <div className="og">
        <section className="og-stage is-wheel" aria-label="Glücksrad">
          <div className="og-wheel">
            <svg viewBox="-122 -122 244 244" role="img" aria-label={`Glücksrad mit ${layout.length} Feldern`}>
              <circle r="119" fill="#7a2235" stroke="#e8c46f" strokeWidth="4" />
              {layout.map((_, i) => {
                const [x, y] = pt(i * seg, 112).split(" ");
                return <circle key={i} cx={x} cy={y} r="3.2" fill={spinning && i % 2 ? "#ffd27a" : "#fff3cf"} />;
              })}
              <g className="og-wheel-spin" style={{ transform: `rotate(${rotation}deg)`, transition: spinning ? `transform ${SPIN_MS}ms cubic-bezier(.12,.8,.22,1)` : "none" }}>
                <circle r="105" fill="#1a0d14" />
                {layout.map((mult, i) => {
                  const c = colorOf(mult);
                  return (
                    <g key={i}>
                      <path d={`M0 0 L${pt(i * seg, 104)} A104 104 0 0 1 ${pt((i + 1) * seg, 104)} Z`} fill={c.fill} stroke="#1a0d14" strokeWidth="1.2" />
                      <text transform={`rotate(${(i + 0.5) * seg}) translate(0 -84)`} textAnchor="middle" dominantBaseline="middle" fontFamily="Inter, sans-serif" fontWeight="800" fontSize={mult >= 10 ? 7.5 : 8.5} fill={c.ink}>{fmtShort(mult)}</text>
                    </g>
                  );
                })}
              </g>
              <circle r="20" fill="#e8c46f" stroke="#1a0d14" strokeWidth="3" />
              <circle r="8" fill="#7a2235" />
            </svg>
            <span className="og-pointer" aria-hidden="true" />
          </div>
          <div className="og-legend" aria-label="Felder und Chancen">
            {wheelLegend(risk).map(({ mult, count }) => (
              <span key={mult} style={{ "--c": colorOf(mult).fill } as React.CSSProperties}><b>{fmtShort(mult)}</b><small>{count} {count === 1 ? "Feld" : "Felder"} · {fmtChance(count / layout.length)}</small></span>
            ))}
          </div>
        </section>

        <aside className="og-panel" aria-label="Einstellungen">
          <div className="og-box">
            <span className="og-label">Risiko</span>
            <Segmented label="Risiko" options={RISKS} value={risk} onChange={setRisk} disabled={spinning} />
            <p className="og-hint">{RISK_HINT[risk]}</p>
          </div>
          <div className="og-box"><BetControls bet={bet} onBetChange={setBet} balance={balance} disabled={spinning} /></div>
          <div className="og-box">
            <span className="og-label">Letzter Dreh</span>
            <strong className="og-big">{last ? `${fmtShort(last.mult)} · ${formatTokens(last.payout)} TOKEN` : "–"}</strong>
          </div>
          <button type="button" className="og-go" onClick={spin} disabled={spinning || balance < bet}>{spinning ? "Das Rad dreht sich …" : `${formatTokens(bet)} TOKEN · drehen`}</button>
          <ResultBanner kind={result.kind}>{result.text}</ResultBanner>
          <FairNote />
        </aside>
        <div className="og-bottom"><SessionHistory items={history.items} /></div>
      </div>
    </GameLayout>
  );
}
