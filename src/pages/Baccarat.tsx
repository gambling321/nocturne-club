import { useRef, useState } from "react";
import { BetControls } from "../components/BetControls";
import { GameLayout } from "../components/GameLayout";
import type { CardData } from "../components/PlayingCard";
import { ResultBanner, type ResultKind } from "../components/ResultBanner";
import { SessionHistory } from "../components/SessionHistory";
import { useTokens } from "../context/TokenContext";
import { formatTokens, payoutFor, sleep } from "../lib/format";
import { securePick } from "../lib/random";
import type { HistoryItem } from "../types";
import { CARD_SCALE, CHIP_SCALE, mySeat, tables, type Pt } from "../tables/layout";
import { Badge, BetField, ChipStack, SeatTag, TableCard, TableStage } from "../tables/TableStage";

const L = tables.baccarat;
const seat = mySeat(L.seats);
const cardW = L.card[0] * CARD_SCALE;
const chipW = L.chip * CHIP_SCALE;
// third card lies sideways on the outer side of the box
const cardSpot = (box: Pt, index: number): Pt => [box[0] + (index === 2 ? (box[0] < 50 ? -1.6 : 1.6) : index - 0.5) * cardW * 1.12, box[1] - 1.6];
const chipSpot = (on: BaccaratBet): Pt => on === "player" ? seat.player : on === "banker" ? seat.banker : seat.tie;

type BaccaratBet = "player" | "banker" | "tie";
type BaccaratCard = CardData & { value: number };

const RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "B", "D", "K"] as const;
const SUITS = ["♥", "♦", "♣", "♠"] as const;
const BET_LABELS: Record<BaccaratBet, string> = { player: "Spieler", banker: "Bank", tie: "Unentschieden" };
const PAYOUTS: Record<BaccaratBet, string> = { player: "×2,00", banker: "×1,95", tie: "×9,00" };

function cardValue(rank: (typeof RANKS)[number]): number {
  if (rank === "A") return 1;
  if (rank === "B" || rank === "D" || rank === "K" || rank === "10") return 0;
  return Number(rank);
}

function drawCard(): BaccaratCard {
  const rank = securePick(RANKS);
  return { rank, suit: securePick(SUITS), value: cardValue(rank) };
}

function handTotal(cards: BaccaratCard[]): number {
  return cards.reduce((total, card) => total + card.value, 0) % 10;
}

function dealRound(): { player: BaccaratCard[]; banker: BaccaratCard[]; winner: BaccaratBet; playerTotal: number; bankerTotal: number } {
  const player = [drawCard(), drawCard()];
  const banker = [drawCard(), drawCard()];
  let playerTotal = handTotal(player);
  let bankerTotal = handTotal(banker);

  if (playerTotal < 8 && bankerTotal < 8) {
    let playerThird: BaccaratCard | undefined;
    if (playerTotal <= 5) {
      playerThird = drawCard();
      player.push(playerThird);
      playerTotal = handTotal(player);
    }

    let bankerDraws = false;
    if (!playerThird) {
      bankerDraws = bankerTotal <= 5;
    } else if (bankerTotal <= 2) {
      bankerDraws = true;
    } else if (bankerTotal === 3) {
      bankerDraws = playerThird.value !== 8;
    } else if (bankerTotal === 4) {
      bankerDraws = playerThird.value >= 2 && playerThird.value <= 7;
    } else if (bankerTotal === 5) {
      bankerDraws = playerThird.value >= 4 && playerThird.value <= 7;
    } else if (bankerTotal === 6) {
      bankerDraws = playerThird.value === 6 || playerThird.value === 7;
    }

    if (bankerDraws) banker.push(drawCard());
    bankerTotal = handTotal(banker);
  }

  const winner: BaccaratBet = playerTotal === bankerTotal ? "tie" : playerTotal > bankerTotal ? "player" : "banker";
  return { player, banker, winner, playerTotal, bankerTotal };
}

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function Baccarat() {
  const { balance, placeBet, credit } = useTokens();
  const [bet, setBet] = useState(10);
  const [selection, setSelection] = useState<BaccaratBet>("player");
  const [playerCards, setPlayerCards] = useState<BaccaratCard[]>([]);
  const [bankerCards, setBankerCards] = useState<BaccaratCard[]>([]);
  const [isDealing, setIsDealing] = useState(false);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [feedback, setFeedback] = useState<{ kind: ResultKind; message: string }>({
    kind: "neutral",
    message: "Wähle Spieler, Bank oder Unentschieden und eröffne die nächste Coup-Runde.",
  });
  const historyId = useRef(0);
  const [round, setRound] = useState(0);
  const [stake, setStake] = useState<{ amount: number; on: BaccaratBet } | null>(null);
  const [fate, setFate] = useState<"none" | "won" | "lost">("none");
  const [winAmount, setWinAmount] = useState(0);
  const [result, setResult] = useState<BaccaratBet | null>(null);

  const pushHistory = (item: Omit<HistoryItem, "id">) => {
    historyId.current += 1;
    setHistory((items) => [{ id: historyId.current, ...item }, ...items].slice(0, 5));
  };

  const updateBet = (value: number) => {
    setBet(Math.max(1, Math.min(Math.max(1, balance), Math.floor(value) || 1)));
  };

  const deal = async () => {
    if (isDealing) return;
    if (bet > balance || !placeBet(bet)) {
      setFeedback({ kind: "loss", message: "Für diesen Einsatz sind nicht genug Tokens verfügbar." });
      return;
    }

    const round = dealRound();
    const delay = prefersReducedMotion() ? 35 : 480;
    setRound((value) => value + 1);
    setStake({ amount: bet, on: selection });
    setFate("none");
    setWinAmount(0);
    setResult(null);
    setPlayerCards([]);
    setBankerCards([]);
    setIsDealing(true);
    setFeedback({ kind: "neutral", message: "Die Karten werden ausgeteilt …" });

    setPlayerCards([round.player[0]!]);
    await sleep(delay);
    setBankerCards([round.banker[0]!]);
    await sleep(delay);
    setPlayerCards(round.player.slice(0, 2));
    await sleep(delay);
    setBankerCards(round.banker.slice(0, 2));
    await sleep(delay);
    setPlayerCards(round.player);
    setBankerCards(round.banker);
    await sleep(delay);

    const won = round.winner === selection;
    const multiplier = selection === "player" ? 2 : selection === "banker" ? 1.95 : 9;
    const payout = won ? payoutFor(bet, multiplier) : 0;
    if (payout > 0) credit(payout);
    setResult(round.winner);
    setFate(won ? "won" : "lost");
    setWinAmount(payout - bet);
    const change = payout - bet;
    const kind: ResultKind = won ? "win" : "loss";
    pushHistory({
      title: `Baccarat · ${won ? "Treffer" : "Verloren"}`,
      detail: `${BET_LABELS[round.winner]} gewinnt ${round.playerTotal} : ${round.bankerTotal}.`,
      change,
      tone: kind,
    });
    setFeedback({
      kind,
      message: won
        ? `${BET_LABELS[round.winner]} gewinnt ${round.playerTotal} : ${round.bankerTotal}. ${formatTokens(payout)} TOKEN wurden gutgeschrieben.`
        : `${BET_LABELS[round.winner]} gewinnt ${round.playerTotal} : ${round.bankerTotal}. Dein Tipp auf ${BET_LABELS[selection]} trifft nicht.`,
    });
    setIsDealing(false);
  };

  return (
    <GameLayout
      wide
      eyebrow="SALON-TISCH · 07"
      title="Baccarat"
      description="Setze auf Spieler, Bank oder Gleichstand und erlebe einen klassischen Coup mit transparenten Auszahlungen."
      rules={(
        <ul>
          <li>Setze vor dem Austeilen auf Spieler, Bank oder Unentschieden.</li>
          <li>Die höchste Punktzahl nahe 9 gewinnt; Zehner und Bilder zählen 0.</li>
          <li>Spieler zahlt ×2,00, Bank ×1,95 und Unentschieden ×9,00 aus.</li>
          <li>Dritte Karten werden nach den üblichen Baccarat-Regeln gezogen.</li>
        </ul>
      )}
    >
      <div className="tbl-game">
        <TableStage image={L.image} w={L.w} h={L.h} label="Baccarat-Tisch von oben" focusX={50} crop={[0, 9, 100, 77]}>
          {L.seats.map((s, index) => s === seat ? null : <SeatTag key={index} p={s.player} dy={5} />)}
          <SeatTag p={seat.player} mine dy={5.5} />

          {bankerCards.map((card, index) => (
            <TableCard key={`b${round}-${index}`} card={card} p={cardSpot(L.bankerBox, index)} from={L.shoe} width={cardW} rotate={index === 2 ? 90 : 0} />
          ))}
          {playerCards.map((card, index) => (
            <TableCard key={`p${round}-${index}`} card={card} p={cardSpot(L.playerBox, index)} from={L.shoe} width={cardW} rotate={index === 2 ? 90 : 0} />
          ))}
          <Badge p={[L.bankerBox[0], L.bankerBox[1] + 6.4]} tone={result === "banker" ? "win" : "neutral"}>{bankerCards.length ? `Bank · ${handTotal(bankerCards)}` : "Bank"}</Badge>
          <Badge p={[L.playerBox[0], L.playerBox[1] + 6.4]} tone={result === "player" ? "win" : "neutral"}>{playerCards.length ? `Spieler · ${handTotal(playerCards)}` : "Spieler"}</Badge>

          <BetField p={seat.player} size={6.4} aspect={1.9} round={false} selected={selection === "player"} disabled={isDealing} onClick={() => setSelection("player")} label="Auf Spieler setzen, Auszahlung 2,00-fach">Spieler<small>×2,00</small></BetField>
          <BetField p={seat.banker} size={6} aspect={1.9} round={false} selected={selection === "banker"} disabled={isDealing} onClick={() => setSelection("banker")} label="Auf Bank setzen, Auszahlung 1,95-fach">Bank<small>×1,95</small></BetField>
          <BetField p={seat.tie} size={6} aspect={2.4} selected={selection === "tie"} disabled={isDealing} onClick={() => setSelection("tie")} label="Auf Unentschieden setzen, Auszahlung 9-fach">Unent.<small>×9,00</small></BetField>

          {stake && (
            <ChipStack key={`stake-${round}-${fate}`} p={fate === "lost" ? L.rack : chipSpot(stake.on)} from={fate === "lost" ? chipSpot(stake.on) : [chipSpot(stake.on)[0], 100]} amount={stake.amount} size={chipW} leave={fate === "lost"} label={fate !== "lost"} />
          )}
          {stake && fate === "won" && winAmount > 0 && (
            <ChipStack key={`win-${round}`} p={[chipSpot(stake.on)[0] + chipW * 1.3, chipSpot(stake.on)[1]]} from={L.rack} amount={winAmount} size={chipW} win />
          )}
        </TableStage>
        <p className="tbl-hint">Tippe auf Spieler, Bank oder Unentschieden an deinem Platz, um deinen Tipp zu wählen.</p>

        <ResultBanner kind={feedback.kind}>{feedback.message}</ResultBanner>

        <div className="game-controls">
          <BetControls bet={bet} onBetChange={updateBet} balance={balance} disabled={isDealing} label={`Einsatz auf ${BET_LABELS[selection]}`} />
          <button type="button" className="game-action primary full-width" disabled={isDealing || balance < 1} onClick={() => void deal()}>
            {isDealing ? "Karten werden ausgeteilt …" : `${formatTokens(bet)} TOKEN auf ${BET_LABELS[selection]} setzen`}
          </button>
        </div>

        <SessionHistory items={history} />
      </div>
    </GameLayout>
  );
}
