// Blackjack rules shared by the table view and the classic view.
// One fresh 52-card deck per round, dealer stands on all 17, blackjack pays 3:2,
// split up to 4 hands, split aces get one card each, 21 after a split is not a blackjack.
import type { CardData } from "../../components/PlayingCard";
import { shuffled } from "../../lib/random";

export type Card = CardData;
export type Outcome = "win" | "loss" | "push" | "blackjack";

export interface Hand {
  cards: Card[];
  stake: number;
  /** came from a split: 21 with two cards is then not a blackjack */
  fromSplit: boolean;
  /** split aces: exactly one more card, then the hand is finished */
  splitAces: boolean;
  doubled: boolean;
  done: boolean;
}

export const MAX_HANDS = 4;
/** with more cards than this every hand is over 21 */
export const MAX_CARDS = 11;

const suits: Card["suit"][] = ["♥", "♦", "♣", "♠"];
const ranks = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];

export function newDeck(): Card[] {
  return shuffled(suits.flatMap((suit) => ranks.map((rank) => ({ rank, suit }))));
}

export function handScore(cards: Card[]) {
  let aces = 0;
  let total = 0;
  for (const card of cards) {
    if (card.rank === "A") {
      aces += 1;
      total += 11;
    } else if (["K", "Q", "J"].includes(card.rank)) {
      total += 10;
    } else {
      total += Number(card.rank);
    }
  }
  while (total > 21 && aces > 0) {
    total -= 10;
    aces -= 1;
  }
  return { total, soft: aces > 0 };
}

/** points of one card for the split check: 10, J, Q and K are all worth 10 */
export const splitValue = (card: Card) => (["10", "J", "Q", "K"].includes(card.rank) ? "10" : card.rank);

export const newHand = (cards: Card[], stake: number, fromSplit = false): Hand => ({
  cards, stake, fromSplit, splitAces: false, doubled: false, done: false,
});

export const isNatural = (hand: Hand) => !hand.fromSplit && hand.cards.length === 2 && handScore(hand.cards).total === 21;
export const isDealerNatural = (cards: Card[]) => cards.length === 2 && handScore(cards).total === 21;
export const isBust = (cards: Card[]) => handScore(cards).total > 21;

export function canSplit(hand: Hand, handCount: number): boolean {
  return !hand.done && hand.cards.length === 2 && handCount < MAX_HANDS && !hand.splitAces
    && splitValue(hand.cards[0]!) === splitValue(hand.cards[1]!);
}

export const canDouble = (hand: Hand) => !hand.done && hand.cards.length === 2 && !hand.splitAces;

/** splits hand `index` into two hands; each new hand gets one fresh card */
export function splitHands(hands: Hand[], index: number, draw: () => Card): Hand[] {
  const hand = hands[index]!;
  const aces = hand.cards[0]!.rank === "A";
  const make = (card: Card): Hand => {
    const next = newHand([card, draw()], hand.stake, true);
    if (aces) return { ...next, splitAces: true, done: true };
    return next;
  };
  return [...hands.slice(0, index), make(hand.cards[0]!), make(hand.cards[1]!), ...hands.slice(index + 1)];
}

export const dealerMustDraw = (cards: Card[]) => handScore(cards).total < 17;

/** result of one hand against the finished dealer hand */
export function settleHand(hand: Hand, dealer: Card[]): { outcome: Outcome; payout: number } {
  const player = handScore(hand.cards).total;
  const dealerTotal = handScore(dealer).total;
  const natural = isNatural(hand);
  const dealerNatural = isDealerNatural(dealer);
  let outcome: Outcome;
  if (player > 21) outcome = "loss";
  else if (natural && dealerNatural) outcome = "push";
  else if (natural) outcome = "blackjack";
  else if (dealerNatural) outcome = "loss";
  else if (dealerTotal > 21 || player > dealerTotal) outcome = "win";
  else if (player === dealerTotal) outcome = "push";
  else outcome = "loss";
  const payout = outcome === "win" ? hand.stake * 2
    : outcome === "blackjack" ? Math.floor(hand.stake * 2.5)
      : outcome === "push" ? hand.stake : 0;
  return { outcome, payout };
}
