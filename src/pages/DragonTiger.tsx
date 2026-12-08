import { useState } from "react";
import { BetControls } from "../components/BetControls";
import { GameLayout } from "../components/GameLayout";
import { ResultBanner, type ResultKind } from "../components/ResultBanner";
import { SessionHistory } from "../components/SessionHistory";
import { useTokens } from "../context/TokenContext";
import { formatTokens, payoutFor, sleep } from "../lib/format";
import { secureInt, securePick } from "../lib/random";
import type { HistoryItem } from "../types";
import { CARD_SCALE, CHIP_SCALE, mySeat, tables, type Pt } from "../tables/layout";
import { Badge, BetField, ChipStack, SeatTag, TableCard, TableStage, type TableCardData } from "../tables/TableStage";

type Pick = "Drache" | "Tiger" | "Gleichstand";
const ranks = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "B", "D", "K"];
const SUITS = ["♥", "♦", "♣", "♠"] as const;

const L = tables.dragontiger;
const seat = mySeat(L.seats);
const cardW = L.card[0] * CARD_SCALE * 1.15;
const chipW = L.chip * CHIP_SCALE;
const chipSpot = (pick: Pick): Pt => pick === "Drache" ? seat.dragon : pick === "Tiger" ? seat.tiger : L.center;

export function DragonTiger() {
  const { balance, credit, placeBet } = useTokens();
  const [bet, setBet] = useState(10); const [pick, setPick] = useState<Pick>("Drache");
  const [cards, setCards] = useState<[TableCardData, TableCardData] | null>(null); const [dealing, setDealing] = useState(false);
  const [kind, setKind] = useState<ResultKind>("neutral"); const [message, setMessage] = useState("Setze auf die höhere Karte oder auf Gleichstand.");
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [round, setRound] = useState(0);
  const [stake, setStake] = useState<{ amount: number; on: Pick } | null>(null);
  const [fate, setFate] = useState<"none" | "won" | "lost">("none");
  const [winAmount, setWinAmount] = useState(0);
  const [winner, setWinner] = useState<Pick | null>(null);
  const [values, setValues] = useState<[number, number] | null>(null);

  const deal = async () => {
    if (dealing || !placeBet(bet)) return;
    const dragon = secureInt(1, 13); const tiger = secureInt(1, 13); const result: Pick = dragon === tiger ? "Gleichstand" : dragon > tiger ? "Drache" : "Tiger";
    setDealing(true); setCards(null); setWinner(null); setValues(null); setKind("neutral"); setMessage("Die beiden Karten werden aufgedeckt …");
    setRound((value) => value + 1); setStake({ amount: bet, on: pick }); setFate("none"); setWinAmount(0);
    await sleep(350);
    setCards([{ rank: ranks[dragon - 1]!, suit: securePick(SUITS) }, { rank: ranks[tiger - 1]!, suit: securePick(SUITS) }]);
    await sleep(1150);
    setValues([dragon, tiger]); setWinner(result);
    const won = pick === result; const payout = won ? payoutFor(bet, result === "Gleichstand" ? 10 : 2) : 0;
    if (payout) credit(payout); setKind(won ? "win" : "loss"); setMessage(won ? `${result} gewinnt. ${formatTokens(payout)} TOKEN wurden gutgeschrieben.` : `${result} gewinnt – dein Tipp trifft nicht.`);
    setFate(won ? "won" : "lost"); setWinAmount(payout - bet);
    setHistory((items) => [{ id: Date.now(), title: won ? "Dragon Tiger gewonnen" : "Dragon Tiger verloren", detail: `${result} · Tipp: ${pick}`, change: payout - bet, tone: won ? "win" as const : "loss" as const }, ...items].slice(0, 5)); setDealing(false);
  };

  return <GameLayout wide eyebrow="EIN KARTE · EIN DUELL" title="Dragon Tiger" description="Zwei Karten, ein Vergleich. Entscheide, welche Seite die höhere Karte erhält." rules={<ul><li>Drache und Tiger erhalten jeweils eine Karte.</li><li>Die höhere Karte gewinnt die Runde.</li><li>Drache und Tiger zahlen ×2, Gleichstand ×10 aus.</li></ul>}><div className="tbl-game">
    <TableStage image={L.image} w={L.w} h={L.h} label="Dragon-Tiger-Tisch von oben" focusX={(seat.dragon[0] + seat.tiger[0]) / 2} crop={[0, 9, 100, 77]}>
      {L.seats.map((s, index) => s === seat ? null : <SeatTag key={index} p={[(s.dragon[0] + s.tiger[0]) / 2, (s.dragon[1] + s.tiger[1]) / 2]} dy={5} />)}
      <SeatTag p={[(seat.dragon[0] + seat.tiger[0]) / 2, (seat.dragon[1] + seat.tiger[1]) / 2]} mine dy={6} />
      <Badge p={[L.dragonBox[0], L.dragonBox[1] - 10.4]} tone={winner === "Drache" ? "win" : "neutral"}>{values ? `Drache · ${values[0]}` : "Drache ×2"}</Badge>
      <Badge p={[L.tigerBox[0], L.tigerBox[1] - 10.4]} tone={winner === "Tiger" ? "win" : "neutral"}>{values ? `Tiger · ${values[1]}` : "Tiger ×2"}</Badge>
      {cards && <TableCard key={`d${round}`} card={cards[0]} p={L.dragonBox} from={L.shoe} width={cardW} highlight={winner === "Drache"} />}
      {cards && <TableCard key={`t${round}`} card={cards[1]} p={L.tigerBox} from={L.shoe} width={cardW} delay={0.35} highlight={winner === "Tiger"} />}

      <BetField p={L.dragonBox} size={11.8} aspect={1.17} round={false} selected={pick === "Drache"} disabled={dealing} onClick={() => setPick("Drache")} label="Auf Drache setzen, Auszahlung 2-fach" />
      <BetField p={L.tigerBox} size={11.8} aspect={1.17} round={false} selected={pick === "Tiger"} disabled={dealing} onClick={() => setPick("Tiger")} label="Auf Tiger setzen, Auszahlung 2-fach" />
      <BetField p={L.center} size={3.6} aspect={0.62} selected={pick === "Gleichstand"} disabled={dealing} onClick={() => setPick("Gleichstand")} label="Auf Gleichstand setzen, Auszahlung 10-fach">=<small>×10</small></BetField>

      {stake && <ChipStack key={`s${round}-${fate}`} p={fate === "lost" ? L.rack : chipSpot(stake.on)} from={fate === "lost" ? chipSpot(stake.on) : [chipSpot(stake.on)[0], 100]} amount={stake.amount} size={chipW} leave={fate === "lost"} label={fate !== "lost"} />}
      {stake && fate === "won" && winAmount > 0 && <ChipStack key={`w${round}`} p={[chipSpot(stake.on)[0] + chipW * 1.3, chipSpot(stake.on)[1] + 2.5]} from={L.rack} amount={winAmount} size={chipW} win />}
    </TableStage>
    <p className="tbl-hint">Tippe auf das Feld Drache oder Tiger – oder auf das kleine Feld in der Mitte für Gleichstand (×10).</p>
    <ResultBanner kind={kind}>{message}</ResultBanner>
    <div className="game-action-area"><BetControls bet={bet} onBetChange={setBet} balance={balance} disabled={dealing} label={`Einsatz auf ${pick}`} /><button className="primary-action" type="button" disabled={dealing || balance < bet} onClick={deal}>{dealing ? "Karten kommen …" : `${formatTokens(bet)} TOKEN auf ${pick} setzen`}</button></div><SessionHistory items={history} />
  </div></GameLayout>;
}
