// The whole round flow for both Blackjack views: dealing, hit / stand / double / split,
// the blind mode (own cards – and optionally the dealer's up card – stay hidden until you stand),
// the dealer's play and the payout of every hand.
import { useEffect, useRef, useState } from "react";
import type { ResultKind } from "../../components/ResultBanner";
import { useTokens } from "../../context/TokenContext";
import { formatTokens, sleep } from "../../lib/format";
import type { HistoryItem } from "../../types";
import {
  MAX_CARDS, canDouble, canSplit, dealerMustDraw, handScore, isBust, isDealerNatural, isNatural, newDeck, newHand,
  settleHand, splitHands, type Card, type Hand, type Outcome,
} from "./engine";

export type Phase = "idle" | "player" | "dealer" | "resolved";
export type Mode = "normal" | "blind";
export type HandResult = { outcome: Outcome; payout: number };

const OUTCOME_WORD: Record<Outcome, string> = { win: "gewonnen", blackjack: "Blackjack", push: "unentschieden", loss: "verloren" };

export function useBlackjack({ dealMs }: { dealMs: number }) {
  const { balance, credit, placeBet } = useTokens();
  const [bet, setBet] = useState(10);
  const [mode, setMode] = useState<Mode>("normal");
  const [dealerBlind, setDealerBlind] = useState(false);
  const [hands, setHandsState] = useState<Hand[]>([]);
  const [active, setActiveState] = useState(0);
  const [dealer, setDealerState] = useState<Card[]>([]);
  const [phase, setPhase] = useState<Phase>("idle");
  const [busy, setBusy] = useState(false);
  const [results, setResults] = useState<HandResult[]>([]);
  const [blindRound, setBlindRound] = useState({ blind: false, dealer: false });
  const [round, setRound] = useState(0);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [message, setMessage] = useState("Gib Karten aus, wenn du bereit bist.");
  const [resultKind, setResultKind] = useState<ResultKind>("neutral");

  const deck = useRef<Card[]>([]);
  const handsRef = useRef<Hand[]>([]);
  const dealerRef = useRef<Card[]>([]);
  const activeRef = useRef(0);
  const blindRef = useRef(false);
  const historyId = useRef(0);

  useEffect(() => {
    if (balance > 0) setBet((current) => Math.max(1, Math.min(current, balance)));
  }, [balance]);

  const setHands = (next: Hand[]) => { handsRef.current = next; setHandsState(next); };
  const setDealer = (next: Card[]) => { dealerRef.current = next; setDealerState(next); };
  const setActive = (index: number) => { activeRef.current = index; setActiveState(index); };
  const draw = (): Card => {
    if (!deck.current.length) deck.current = newDeck();
    return deck.current.pop()!;
  };
  const say = (text: string, kind: ResultKind = "neutral") => { setMessage(text); setResultKind(kind); };
  const label = (index: number) => (handsRef.current.length > 1 ? `Hand ${index + 1}: ` : "");

  const finish = async () => {
    const all = handsRef.current;
    let dealerCards = dealerRef.current;
    setPhase("dealer");
    setBusy(true);
    if (blindRef.current) {
      say("Alles wird aufgedeckt …");
      await sleep(700);
    }
    const needDealer = all.some((h) => !isBust(h.cards) && !isNatural(h)) && !isDealerNatural(dealerCards);
    say("Der Dealer deckt auf …");
    await sleep(450);
    while (needDealer && dealerMustDraw(dealerCards)) {
      dealerCards = [...dealerCards, draw()];
      setDealer(dealerCards);
      say("Der Dealer zieht eine Karte …");
      await sleep(500);
    }

    const settled = all.map((h) => settleHand(h, dealerCards));
    const paid = settled.reduce((sum, r) => sum + r.payout, 0);
    const staked = all.reduce((sum, h) => sum + h.stake, 0);
    if (paid > 0) credit(paid);
    const dealerTotal = handScore(dealerCards).total;
    const dealerText = isDealerNatural(dealerCards) ? "Blackjack" : dealerTotal > 21 ? `${dealerTotal} (überkauft)` : String(dealerTotal);

    let text: string;
    let title: string;
    if (all.length === 1) {
      const h = all[0]!;
      const { outcome } = settled[0]!;
      const you = handScore(h.cards).total;
      const detail = you > 21 ? `Du hast ${you} und bist über 21.`
        : outcome === "blackjack" ? "21 mit zwei Karten · Auszahlung 3:2 (auf ganze Tokens abgerundet)."
          : isDealerNatural(dealerCards) && outcome !== "push" ? "Der Dealer hat Blackjack."
            : isNatural(h) ? "Beide Hände zeigen Blackjack."
              : dealerTotal > 21 ? `Dealer ${dealerTotal}, du ${you}. Dealer überkauft.`
                : outcome === "push" ? `Du und der Dealer haben ${you}.` : `Du ${you}, Dealer ${dealerTotal}.`;
      const headline = outcome === "blackjack" ? "Blackjack!" : outcome === "win" ? "Gewonnen!" : outcome === "push" ? "Unentschieden." : "Diese Hand geht an den Dealer.";
      text = `${headline} ${detail}`;
      title = outcome === "push" ? "Blackjack unentschieden" : outcome === "loss" ? "Blackjack verloren" : outcome === "blackjack" ? "Blackjack" : "Blackjack gewonnen";
    } else {
      const parts = all.map((h, i) => {
        const you = handScore(h.cards).total;
        return `Hand ${i + 1}: ${you > 21 ? "über 21" : `${you} – ${OUTCOME_WORD[settled[i]!.outcome]}`}`;
      });
      text = `Dealer ${dealerText}. ${parts.join(" · ")}.`;
      title = paid > staked ? "Blackjack geteilt · gewonnen" : paid < staked ? "Blackjack geteilt · verloren" : "Blackjack geteilt · unentschieden";
    }
    if (paid > 0) text += ` Auszahlung: ${formatTokens(paid)} TOKEN.`;
    const kind: ResultKind = paid > staked ? "win" : paid < staked ? "loss" : "neutral";
    if (blindRef.current) title += " (blind)";

    historyId.current += 1;
    const item: HistoryItem = { id: historyId.current, title, detail: `Du ${all.map((h) => handScore(h.cards).total).join(" / ")} · Dealer ${dealerText}`, change: paid - staked, tone: kind };
    setHistory((list) => [item, ...list].slice(0, 5));
    setResults(settled);
    say(text, kind);
    setPhase("resolved");
    setBusy(false);
  };

  /** normal mode: a hand with 21 or more is finished by itself */
  const autoDone = (h: Hand) => (!blindRef.current && handScore(h.cards).total >= 21 ? { ...h, done: true } : h);

  const advance = async () => {
    let list = handsRef.current;
    for (let i = activeRef.current; i < list.length; i += 1) {
      const h = autoDone(list[i]!);
      if (h !== list[i]) {
        list = list.map((x, k) => (k === i ? h : x));
        setHands(list);
      }
      if (!h.done) {
        setActive(i);
        if (list.length > 1) say(`Hand ${i + 1} von ${list.length}: du hast ${handScore(h.cards).total}. Ziehen, stehen${canDouble(h) ? " oder verdoppeln" : ""}?`);
        setBusy(false);
        return;
      }
    }
    await finish();
  };

  const updateActive = (change: (h: Hand) => Hand) => {
    const i = activeRef.current;
    setHands(handsRef.current.map((h, k) => (k === i ? change(h) : h)));
    return handsRef.current[i]!;
  };

  const roundRunning = phase === "player" || phase === "dealer" || busy;

  const deal = async () => {
    if (roundRunning || balance < 1 || bet > balance) return;
    const stake = bet;
    if (!placeBet(stake)) {
      say("Der Einsatz ist nicht mehr verfügbar.", "loss");
      return;
    }
    const blind = mode === "blind";
    blindRef.current = blind;
    deck.current = newDeck();
    const player = [draw(), draw()];
    const dealerCards = [draw(), draw()];
    setHands([newHand(player, stake)]);
    setDealer(dealerCards);
    setActive(0);
    setResults([]);
    setBlindRound({ blind, dealer: blind && dealerBlind });
    setRound((value) => value + 1);
    setPhase("player");
    setBusy(true);
    say("Die Karten werden ausgegeben …");
    await sleep(dealMs);

    if (!blind && (isNatural(handsRef.current[0]!) || isDealerNatural(dealerCards))) {
      await finish();
      return;
    }
    say(blind
      ? "Blind-Runde: Deine Karten bleiben verdeckt. Ziehen oder stehen?"
      : canSplit(handsRef.current[0]!, 1) ? "Ein Paar! Ziehen, stehen, verdoppeln oder teilen?" : "Deine Entscheidung: Ziehen, stehen oder verdoppeln.");
    setBusy(false);
  };

  const hit = async () => {
    if (phase !== "player" || busy) return;
    const h = updateActive((x) => ({ ...x, cards: [...x.cards, draw()] }));
    setBusy(true);
    if (blindRef.current) {
      say(`Eine verdeckte Karte für dich – du hast jetzt ${h.cards.length} Karten.`);
      await sleep(380);
      setBusy(false);
      return;
    }
    say(`${label(activeRef.current)}Eine Karte für dich …`);
    await sleep(420);
    const total = handScore(h.cards).total;
    if (total >= 21) {
      updateActive((x) => ({ ...x, done: true }));
      if (total > 21) say(`${label(activeRef.current)}${total} – über 21.`, handsRef.current.length > 1 ? "neutral" : "loss");
      if (handsRef.current.length > 1) await sleep(600);
      await advance();
      return;
    }
    say(`${label(activeRef.current)}Du hast ${total}. Ziehen oder stehen?`);
    setBusy(false);
  };

  const stand = async () => {
    if (phase !== "player" || busy) return;
    updateActive((x) => ({ ...x, done: true }));
    setBusy(true);
    await advance();
  };

  const doubleDown = async () => {
    const h = handsRef.current[activeRef.current];
    if (phase !== "player" || busy || blindRef.current || !h || !canDouble(h) || balance < h.stake) return;
    if (!placeBet(h.stake)) return;
    const next = updateActive((x) => ({ ...x, stake: x.stake * 2, doubled: true, done: true, cards: [...x.cards, draw()] }));
    setBusy(true);
    say(`${label(activeRef.current)}Einsatz verdoppelt. Eine letzte Karte …`);
    await sleep(500);
    const total = handScore(next.cards).total;
    if (handsRef.current.length > 1) {
      say(`${label(activeRef.current)}${total > 21 ? `${total} – über 21.` : `${total} nach dem Verdoppeln.`}`);
      await sleep(600);
    }
    await advance();
  };

  const split = async () => {
    const i = activeRef.current;
    const h = handsRef.current[i];
    if (phase !== "player" || busy || blindRef.current || !h || !canSplit(h, handsRef.current.length) || balance < h.stake) return;
    if (!placeBet(h.stake)) return;
    setBusy(true);
    setHands(splitHands(handsRef.current, i, draw));
    say(h.cards[0]!.rank === "A" ? "Asse geteilt: Jede Hand bekommt genau eine Karte." : `Geteilt! Jetzt spielst du ${handsRef.current.length} Hände nacheinander.`);
    await sleep(650);
    await advance();
  };

  const current = hands[active];
  const playing = phase === "player";
  return {
    balance, bet, setBet, mode, setMode, dealerBlind, setDealerBlind,
    hands, active, dealer, phase, busy, results, round, history, message, resultKind,
    roundRunning,
    /** own cards face down */
    playerHidden: playing && blindRound.blind,
    /** dealer's second card face down */
    holeHidden: playing,
    /** dealer's first card face down too (blind round with hidden dealer) */
    upHidden: playing && blindRound.blind && blindRound.dealer,
    blindRound: blindRound.blind && phase !== "idle",
    canHit: playing && !busy && !!current && !current.done && current.cards.length < MAX_CARDS,
    canDouble: playing && !busy && !blindRound.blind && !!current && canDouble(current) && balance >= current.stake,
    canSplit: playing && !busy && !blindRound.blind && !!current && canSplit(current, hands.length) && balance >= current.stake,
    deal, hit, stand, doubleDown, split,
  };
}

export type BlackjackState = ReturnType<typeof useBlackjack>;

/** dealer total as shown: "10 + ?", "?" or the full total */
export function dealerScoreText(bj: BlackjackState): string {
  if (!bj.dealer.length) return "–";
  if (bj.upHidden) return "?";
  if (bj.holeHidden) return `${handScore(bj.dealer.slice(0, 1)).total} + ?`;
  return String(handScore(bj.dealer).total);
}

export const handTotalText = (bj: BlackjackState, hand: Hand) => (bj.playerHidden ? "?" : String(handScore(hand.cards).total));
