// Crash as a night flight: a firework rocket climbs, the multiplier grows, and at a secret point it bursts.
// The burst point is fixed at launch: the chance to reach ×x is 0.97 / x (×2 → 48,5 %), and it never starts below ×1,00.
import { useEffect, useMemo, useRef, useState } from "react";
import { BetControls } from "../components/BetControls";
import { GameLayout } from "../components/GameLayout";
import { ResultBanner, type ResultKind } from "../components/ResultBanner";
import { SessionHistory } from "../components/SessionHistory";
import { useTokens } from "../context/TokenContext";
import { formatTokens, payoutFor } from "../lib/format";
import { reachChance, rollMultiplier } from "./originals/odds";
import { FairNote, fmtChance, fmtMult, fmtShort, parseNumber, useSessionHistory } from "./originals/ui";
import "./originals/originals.css";

type Phase = "idle" | "flying" | "crashed" | "cashed";
const GROWTH = 0.19; // multiplier = e^(0.19 · seconds): ×2 after about 3,6 s, ×10 after about 12 s
const multAt = (seconds: number) => Math.floor(Math.exp(GROWTH * seconds) * 100) / 100;
const secondsFor = (mult: number) => Math.log(mult) / GROWTH;

// fixed starry sky
const STARS = Array.from({ length: 46 }, (_, i) => ({ x: (i * 173.3) % 800, y: (i * 97.7) % 300, r: i % 5 === 0 ? 1.8 : 1 }));
const CITY = "M0 450V396h30v-22h26v30h20v-44h34v40h18v-26h30v48h22v-60h28v36h24v-18h36v52h20v-34h30v-30h26v64h22v-40h34v22h28v-52h30v58h22v-26h36v40h20v-62h30v48h26v-20h32v34h24v-46h30v54h22v-30h32v40h20v-24h28V450z";

function Sky({ seconds, mult, phase }: { seconds: number; mult: number; phase: Phase }) {
  const spanT = Math.max(8, seconds * 1.15);
  const spanM = Math.max(2, mult * 1.2);
  const X = (t: number) => 50 + (t / spanT) * 700;
  const Y = (m: number) => 400 - ((m - 1) / (spanM - 1)) * 320;
  const steps = 48;
  const pts: string[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = (seconds * i) / steps;
    pts.push(`${X(t).toFixed(1)},${Y(Math.exp(GROWTH * t)).toFixed(1)}`);
  }
  const end = { x: X(seconds), y: Y(mult) };
  const slope = (GROWTH * mult * 320) / (spanM - 1) / (700 / spanT);
  const angle = (Math.atan2(-slope, 1) * 180) / Math.PI;
  return (
    <svg className="og-sky" viewBox="0 0 800 450" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      {STARS.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#fff6dc" opacity={0.35 + (i % 3) * 0.2} />)}
      <path d={CITY} fill="#0a0818" />
      {seconds > 0 && <polyline points={pts.join(" ")} fill="none" stroke="#e8c46f" strokeWidth="4" strokeLinecap="round" style={{ filter: "drop-shadow(0 0 6px rgba(240,215,154,.7))" }} />}
      {phase === "crashed" ? (
        <g transform={`translate(${end.x} ${end.y})`}>
          {Array.from({ length: 12 }, (_, i) => {
            const a = (i / 12) * Math.PI * 2;
            return <line key={i} x1={Math.cos(a) * 10} y1={Math.sin(a) * 10} x2={Math.cos(a) * 34} y2={Math.sin(a) * 34} stroke={i % 2 ? "#ff8da1" : "#ffd27a"} strokeWidth="4" strokeLinecap="round" />;
          })}
          <circle r="8" fill="#fff3cf" />
        </g>
      ) : (
        <g transform={`translate(${end.x} ${end.y}) rotate(${angle})`}>
          <path d="M-30 0l8-5 0 10z" fill="#ffb347" opacity=".9" />
          <path d="M-22 -6h28l12 6-12 6h-28z" fill="#f0e9d9" />
          <path d="M6 -6l12 6-12 6z" fill="#d2b477" />
          <path d="M-22 -6l-6 -6v12l6-0z M-22 6l-6 6" fill="#c0569a" stroke="#c0569a" strokeWidth="2" />
          <circle cx="-4" r="3" fill="#3a6fd1" />
        </g>
      )}
    </svg>
  );
}

export function Crash() {
  const { balance, credit, placeBet } = useTokens();
  const [bet, setBet] = useState(10);
  const [autoText, setAutoText] = useState("2,00");
  const [phase, setPhase] = useState<Phase>("idle");
  const [mult, setMult] = useState(1);
  const [seconds, setSeconds] = useState(0);
  const [recent, setRecent] = useState<number[]>([]);
  const [result, setResult] = useState<{ kind: ResultKind; text: string }>({ kind: "neutral", text: "Setze ein Ziel zum automatischen Auszahlen – oder zahle selbst aus, bevor die Rakete platzt." });
  const history = useSessionHistory();

  const frame = useRef(0);
  const run = useRef({ crash: 1, start: 0, stake: 0, auto: 0, mult: 1, live: false });

  const auto = useMemo(() => {
    const value = parseNumber(autoText);
    return Number.isFinite(value) && value >= 1.01 ? Math.floor(value * 100) / 100 : 0;
  }, [autoText]);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const finish = (kind: "crashed" | "cashed", at: number) => {
    const r = run.current;
    r.live = false;
    cancelAnimationFrame(frame.current);
    setRecent((list) => [r.crash, ...list].slice(0, 8));
    if (kind === "cashed") {
      const payout = payoutFor(r.stake, at);
      credit(payout);
      setMult(at);
      setSeconds(secondsFor(at));
      setPhase("cashed");
      setResult({ kind: "win", text: `Bei ${fmtMult(at)} ausgezahlt: ${formatTokens(payout)} TOKEN. Geplatzt wäre sie bei ${fmtMult(r.crash)}.` });
      history.push({ title: "Crash ausgezahlt", detail: `${fmtMult(at)} · geplatzt bei ${fmtMult(r.crash)}`, change: payout - r.stake, tone: "win" });
    } else {
      setMult(r.crash);
      setSeconds(secondsFor(r.crash));
      setPhase("crashed");
      setResult({ kind: "loss", text: `Geplatzt bei ${fmtMult(r.crash)} – ${formatTokens(r.stake)} TOKEN verloren.` });
      history.push({ title: "Crash geplatzt", detail: `bei ${fmtMult(r.crash)}${r.auto ? ` · Ziel ${fmtMult(r.auto)}` : ""}`, change: -r.stake, tone: "loss" });
    }
  };

  const tick = () => {
    const r = run.current;
    if (!r.live) return;
    const t = (performance.now() - r.start) / 1000;
    const m = multAt(t);
    if (r.auto && m >= r.auto && r.auto <= r.crash) return finish("cashed", r.auto);
    if (m >= r.crash) return finish("crashed", r.crash);
    r.mult = m;
    setMult(m);
    setSeconds(t);
    frame.current = requestAnimationFrame(tick);
  };

  const launch = () => {
    if (run.current.live || !placeBet(bet)) return;
    run.current = { crash: rollMultiplier(), start: performance.now(), stake: bet, auto, mult: 1, live: true };
    setPhase("flying");
    setMult(1);
    setSeconds(0);
    setResult({ kind: "neutral", text: auto ? `Die Rakete steigt. Bei ${fmtMult(auto)} wird automatisch ausgezahlt.` : "Die Rakete steigt – zahle aus, wann du willst." });
    if (run.current.crash <= 1) {
      finish("crashed", 1);
      return;
    }
    frame.current = requestAnimationFrame(tick);
  };

  const cashNow = () => {
    const r = run.current;
    if (!r.live || r.mult <= 1) return;
    finish("cashed", r.mult);
  };

  const flying = phase === "flying";
  const readout = phase === "idle" ? "BEREIT" : flying ? "IM FLUG" : phase === "crashed" ? "GEPLATZT" : "AUSGEZAHLT";

  return (
    <GameLayout
      wide
      eyebrow="NACHTFLUG · AUSSTEIGEN ZUR RICHTIGEN ZEIT"
      title="Crash"
      description="Eine Leuchtrakete steigt über der Stadt, und der Multiplikator wächst. Zahle aus, bevor sie platzt."
      rules={<ul>
        <li>Die Rakete startet bei ×1,00 und steigt immer schneller.</li>
        <li>Wo sie platzt, steht beim Start schon fest – du kannst es nicht sehen und nicht beeinflussen.</li>
        <li>Die Chance, ×x zu erreichen, ist 97 % geteilt durch x: ×2 klappt in 48,5 % der Runden, ×10 in 9,7 %.</li>
        <li>In 3 % der Runden platzt sie sofort bei ×1,00.</li>
      </ul>}
    >
      <div className="og">
        <section className="og-stage is-crash" aria-label="Nachthimmel">
          <Sky seconds={seconds} mult={mult} phase={phase} />
          <div className="og-crash-top og-pills" aria-label="Letzte Runden">
            {recent.map((value, i) => <span key={i} className={`og-pill ${value >= 2 ? "is-high" : ""}`}>{fmtMult(value)}</span>)}
          </div>
          <div className={`og-crash-readout ${phase === "crashed" ? "is-crashed" : phase === "cashed" ? "is-cashed" : ""}`} aria-live="polite">
            <strong>{fmtMult(mult)}</strong>
            <span>{readout}</span>
          </div>
        </section>

        <aside className="og-panel" aria-label="Einstellungen">
          <div className="og-box"><BetControls bet={bet} onBetChange={setBet} balance={balance} disabled={flying} /></div>
          <div className="og-box">
            <label className="og-field">Automatisch auszahlen bei (leer = aus)
              <input inputMode="decimal" value={autoText} disabled={flying} placeholder="aus" onChange={(e) => setAutoText(e.target.value)} onBlur={() => setAutoText(auto ? auto.toFixed(2).replace(".", ",") : "")} />
            </label>
            <span className="og-hint">{auto ? `Chance, ${fmtMult(auto)} zu erreichen: ${fmtChance(reachChance(auto))}` : "Ohne Ziel zahlst du selbst aus."}</span>
            <div className="og-chances">
              {[1.5, 2, 10, 100].map((x) => <div key={x}><span>{fmtShort(x)}</span><b>{fmtChance(reachChance(x))}</b></div>)}
            </div>
          </div>
          {flying ? (
            <button type="button" className="og-go is-cash" onClick={cashNow} disabled={mult <= 1}>{formatTokens(payoutFor(run.current.stake, mult))} TOKEN auszahlen</button>
          ) : (
            <button type="button" className="og-go" onClick={launch} disabled={balance < bet}>{formatTokens(bet)} TOKEN · starten</button>
          )}
          <ResultBanner kind={result.kind}>{result.text}</ResultBanner>
          <FairNote />
        </aside>
        <div className="og-bottom"><SessionHistory items={history.items} /></div>
      </div>
    </GameLayout>
  );
}
