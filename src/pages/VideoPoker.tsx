// Video Poker on the slot-machine cabinet from the lobby: the cards appear in the machine's screen,
// the five buttons on the desk are the HALTEN buttons and the lever deals / draws.
import { motion } from "framer-motion";
import { useEffect, useState, type CSSProperties } from "react";
import { BetControls } from "../components/BetControls";
import { GameLayout } from "../components/GameLayout";
import { ResultBanner, type ResultKind } from "../components/ResultBanner";
import { SessionHistory } from "../components/SessionHistory";
import { useTokens } from "../context/TokenContext";
import { formatTokens, payoutFor, sleep } from "../lib/format";
import { shuffled } from "../lib/random";
import type { HistoryItem } from "../types";
import { tables } from "../tables/layout";
import { at, TableStage } from "../tables/TableStage";

type Card = { rank: string; suit: "♠" | "♥" | "♦" | "♣"; value: number };
const ranks = ["2", "3", "4", "5", "6", "7", "8", "9", "10", "B", "D", "K", "A"];
const suits = ["♠", "♥", "♦", "♣"] as const;
const deck = (): Card[] => shuffled(suits.flatMap((suit) => ranks.map((rank, index) => ({ rank, suit, value: index + 2 }))));

const PAYTABLE = [
  { label: "Straight Flush", multiplier: 20 },
  { label: "Vierling", multiplier: 12 },
  { label: "Full House", multiplier: 8 },
  { label: "Flush", multiplier: 5 },
  { label: "Straight", multiplier: 4 },
  { label: "Drilling", multiplier: 3 },
  { label: "Zwei Paare", multiplier: 2 },
  { label: "Ein Paar", multiplier: 1.5 },
] as const;

function evaluate(hand: Card[]) {
  const countOf = (value: number) => hand.filter((card) => card.value === value).length;
  const counts = [...new Set(hand.map((card) => card.value))].map(countOf).sort((a, b) => b - a);
  const flush = new Set(hand.map((card) => card.suit)).size === 1;
  const values = [...new Set(hand.map((card) => card.value))].sort((a, b) => a - b);
  const straight = values.length === 5 && (values[4]! - values[0]! === 4 || values.join(",") === "2,3,4,5,14");
  const all = [0, 1, 2, 3, 4];
  const grouped = all.filter((index) => countOf(hand[index]!.value) >= 2);
  const result = (label: (typeof PAYTABLE)[number]["label"], cards: number[]) => ({ label, multiplier: PAYTABLE.find((row) => row.label === label)!.multiplier, cards });
  if (straight && flush) return result("Straight Flush", all);
  if (counts[0] === 4) return result("Vierling", grouped);
  if (counts[0] === 3 && counts[1] === 2) return result("Full House", all);
  if (flush) return result("Flush", all);
  if (straight) return result("Straight", all);
  if (counts[0] === 3) return result("Drilling", grouped);
  if (counts[0] === 2 && counts[1] === 2) return result("Zwei Paare", grouped);
  if (counts[0] === 2) return result("Ein Paar", grouped);
  return { label: "Keine Kombination", multiplier: 0, cards: [] as number[] };
}

const L = tables.slots;
const [WX, WY, WW, WH] = L.window;
const CARD_CQW = (WW - 2.4) / 5 - 1.2; // card width in % of the machine width

function ScreenCard({ card, faceDown, delay, held, win, disabled, onClick, index }: {
  card?: Card; faceDown: boolean; delay: number; held: boolean; win: boolean; disabled: boolean; onClick: () => void; index: number;
}) {
  const red = card?.suit === "♥" || card?.suit === "♦";
  return (
    <button
      type="button"
      className={`vp-card ${held ? "is-held" : ""} ${win ? "is-win" : ""}`}
      style={{ "--cw": `${CARD_CQW}cqw` } as CSSProperties}
      disabled={disabled}
      onClick={onClick}
      aria-pressed={held}
      aria-label={card && !faceDown ? `Karte ${index + 1}: ${card.rank} ${card.suit}${held ? ", gehalten" : ""}` : `Karte ${index + 1}: verdeckt`}
    >
      <motion.span
        className="tbl-card-inner"
        initial={{ rotateY: 180 }}
        animate={{ rotateY: faceDown || !card ? 180 : 0 }}
        transition={{ duration: 0.38, delay }}
      >
        <span className={`tbl-card-face ${red ? "red" : ""}`}>
          {card && (
            <>
              <span className="tbl-card-corner">{card.rank}<i>{card.suit}</i></span>
              <strong>{card.suit}</strong>
              <span className="tbl-card-corner is-flipped">{card.rank}<i>{card.suit}</i></span>
            </>
          )}
        </span>
        <span className="tbl-card-back" aria-hidden="true" />
      </motion.span>
      <span className="vp-held-tag" aria-hidden="true">{held ? "GEHALTEN" : ""}</span>
    </button>
  );
}

export function VideoPoker() {
  const { balance, credit, placeBet } = useTokens();
  const [bet, setBet] = useState(10);
  const [hand, setHand] = useState<Card[]>([]);
  const [held, setHeld] = useState<Set<number>>(new Set());
  const [remaining, setRemaining] = useState<Card[]>([]);
  const [phase, setPhase] = useState<"ready" | "hold" | "drawing" | "done">("ready");
  const [kind, setKind] = useState<ResultKind>("neutral");
  const [message, setMessage] = useState("Gib fünf Karten aus und halte die Karten, die du behalten möchtest.");
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [dealId, setDealId] = useState(0);
  const [drawn, setDrawn] = useState<Set<number>>(new Set());
  const [result, setResult] = useState<ReturnType<typeof evaluate> | null>(null);
  const [stake, setStake] = useState(0);

  useEffect(() => {
    if (balance > 0 && phase !== "hold") setBet((current) => Math.max(1, Math.min(current, balance)));
  }, [balance, phase]);

  const deal = () => {
    if (phase === "hold" || phase === "drawing" || bet > balance || !placeBet(bet)) return;
    const cards = deck();
    setStake(bet);
    setHand(cards.slice(0, 5));
    setRemaining(cards.slice(5));
    setHeld(new Set());
    setDrawn(new Set());
    setResult(null);
    setDealId((value) => value + 1);
    setPhase("hold");
    setKind("neutral");
    setMessage("Tippe auf die Karten (oder die Knöpfe darunter), die du halten willst – dann ziehen.");
  };

  const draw = async () => {
    if (phase !== "hold") return;
    const next = [...hand];
    const replaced = new Set<number>();
    let cursor = 0;
    for (let index = 0; index < 5; index += 1) {
      if (!held.has(index)) {
        next[index] = remaining[cursor++]!;
        replaced.add(index);
      }
    }
    setPhase("drawing");
    setDrawn(replaced);
    setHand(next);
    await sleep(replaced.size ? 650 + replaced.size * 90 : 200);
    const outcome = evaluate(next);
    const payout = payoutFor(stake, outcome.multiplier);
    if (payout) credit(payout);
    setResult(outcome);
    setPhase("done");
    setKind(payout ? "win" : "loss");
    setMessage(payout ? `${outcome.label} · ×${String(outcome.multiplier).replace(".", ",")} · ${formatTokens(payout)} TOKEN wurden ausgezahlt.` : "Keine gewinnende Kombination in dieser Runde.");
    setHistory((items) => [{ id: Date.now(), title: outcome.label, detail: `Video Poker · ×${String(outcome.multiplier).replace(".", ",")}`, change: payout - stake, tone: payout ? "win" as const : "loss" as const }, ...items].slice(0, 5));
  };

  const toggle = (index: number) => {
    if (phase !== "hold") return;
    setHeld((current) => {
      const next = new Set(current);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  };

  const busy = phase === "drawing";
  const canDeal = !busy && phase !== "hold" && balance >= 1 && bet <= balance;
  const screenTitle = phase === "ready" ? "VIDEO POKER" : phase === "hold" ? "KARTEN HALTEN · DANN ZIEHEN" : phase === "drawing" ? "NEUE KARTEN …" : result && result.multiplier > 0 ? `${result.label.toUpperCase()} · ×${String(result.multiplier).replace(".", ",")}` : "KEINE KOMBINATION";

  return (
    <GameLayout
      wide
      eyebrow="FÜNF KARTEN · AM AUTOMATEN"
      title="Video Poker"
      description="Video Poker am Automaten der Lobby: austeilen, Karten halten und einmal nachziehen."
      rules={(
        <ul>
          <li>Du erhältst fünf Karten und kannst beliebige Karten halten – per Tipp auf die Karte oder auf den Knopf darunter.</li>
          <li>Alle nicht gehaltenen Karten werden einmal ersetzt. Der Hebel teilt aus bzw. zieht.</li>
          <li>Die Auszahlungstabelle zeigt, was jede Kombination zahlt (inklusive Einsatz).</li>
        </ul>
      )}
    >
      <div className="slots-cabinet-layout vp-layout">
        <div className="slots-machine-col">
          <TableStage image={L.image} w={L.w} h={L.h} label="Video-Poker-Automat" minWidth={260} crop={[0, 27, 100, 35]} className="slots-stage">
            <div className={`vp-screen ${phase === "done" && result?.multiplier ? "is-win" : ""}`} style={{ left: `${WX}%`, top: `${WY}%`, width: `${WW}%`, height: `${WH}%` }}>
              <div className="vp-screen-title" aria-live="polite">{screenTitle}</div>
              <div className="vp-cards">
                {Array.from({ length: 5 }, (_, index) => (
                  <ScreenCard
                    key={`${dealId}-${index}-${drawn.has(index) ? "n" : "o"}`}
                    index={index}
                    card={hand[index]}
                    faceDown={!hand[index]}
                    delay={drawn.has(index) ? 0.1 + [...drawn].indexOf(index) * 0.09 : index * 0.09}
                    held={held.has(index)}
                    win={phase === "done" && !!result?.cards.includes(index)}
                    disabled={phase !== "hold"}
                    onClick={() => toggle(index)}
                  />
                ))}
              </div>
              <div className="vp-screen-foot">
                <span>EINSATZ {formatTokens(phase === "ready" ? bet : stake)}</span>
                <span>GUTHABEN {formatTokens(balance)}</span>
              </div>
            </div>
            {L.buttons.map((point, index) => (
              <button
                key={index}
                type="button"
                className={`vp-hold-button ${held.has(index) ? "is-held" : ""} ${phase === "hold" ? "is-live" : ""}`}
                style={at(point)}
                disabled={phase !== "hold"}
                onClick={() => toggle(index)}
                aria-label={`Karte ${index + 1} halten`}
                aria-pressed={held.has(index)}
              />
            ))}
            <button type="button" className="slot-lever-hit" style={at(L.lever, -1, 0)} onClick={() => (phase === "hold" ? void draw() : deal())} disabled={phase === "hold" ? false : !canDeal} aria-label={phase === "hold" ? "Am Hebel ziehen: Karten ziehen" : "Am Hebel ziehen: austeilen"} />
          </TableStage>
        </div>
        <div className="slots-side">
          <ResultBanner kind={kind}>{message}</ResultBanner>
          <div className="game-action-area">
            <BetControls bet={bet} onBetChange={setBet} balance={balance} disabled={phase === "hold" || busy} />
            {phase === "hold" || busy
              ? <button className="primary-action" type="button" onClick={() => void draw()} disabled={busy}>{busy ? "Karten kommen …" : `Karten ziehen (${5 - held.size} neu)`}</button>
              : <button className="primary-action" type="button" onClick={deal} disabled={!canDeal}>{formatTokens(bet)} TOKEN · austeilen</button>}
          </div>
          <section className="slot-paytable vp-paytable" aria-label="Auszahlungstabelle">
            <div className="paytable-heading"><span>Kombination</span><span>Auszahlung</span></div>
            {PAYTABLE.map((row) => (
              <div key={row.label} className={`paytable-row ${phase === "done" && result?.label === row.label ? "is-hit" : ""}`}>
                <span>{row.label}</span>
                <strong>×{String(row.multiplier).replace(".", ",")} · {formatTokens(payoutFor(phase === "ready" ? bet : stake, row.multiplier))}</strong>
              </div>
            ))}
          </section>
          <SessionHistory items={history} />
        </div>
      </div>
    </GameLayout>
  );
}

export default VideoPoker;
