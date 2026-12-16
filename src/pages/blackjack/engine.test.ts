import { describe, expect, it } from "vitest";
import { canDouble, canSplit, newHand, settleHand, splitHands, type Card } from "./engine";

const c = (rank: string, suit: Card["suit"] = "♠"): Card => ({ rank, suit });

describe("Blackjack split", () => {
  it("allows splitting cards of the same value", () => {
    expect(canSplit(newHand([c("8"), c("8", "♥")], 10), 1)).toBe(true);
    expect(canSplit(newHand([c("K"), c("10")], 10), 1)).toBe(true);
    expect(canSplit(newHand([c("8"), c("9")], 10), 1)).toBe(false);
    expect(canSplit(newHand([c("8"), c("8", "♥")], 10), 4)).toBe(false);
  });

  it("gives each new hand one card and the same stake", () => {
    const deck = [c("3"), c("10")];
    const hands = splitHands([newHand([c("8"), c("8", "♥")], 10)], 0, () => deck.shift()!);
    expect(hands).toHaveLength(2);
    expect(hands.map((h) => h.cards.map((x) => x.rank))).toEqual([["8", "3"], ["8", "10"]]);
    expect(hands.every((h) => h.stake === 10 && h.fromSplit && !h.done)).toBe(true);
  });

  it("split aces get exactly one card and cannot be played further", () => {
    const deck = [c("K"), c("5")];
    const hands = splitHands([newHand([c("A"), c("A", "♥")], 10)], 0, () => deck.shift()!);
    expect(hands.every((h) => h.done && h.splitAces)).toBe(true);
    expect(canSplit(hands[0]!, 2)).toBe(false);
    expect(canDouble(hands[0]!)).toBe(false);
  });

  it("21 after a split pays 2×, not 3:2", () => {
    const hand = { ...newHand([c("A"), c("K")], 10, true) };
    expect(settleHand(hand, [c("10"), c("8")])).toEqual({ outcome: "win", payout: 20 });
  });
});

describe("Blackjack settlement", () => {
  it("pays blackjack 3:2 and pushes against a dealer blackjack", () => {
    expect(settleHand(newHand([c("A"), c("K")], 10), [c("10"), c("7")])).toEqual({ outcome: "blackjack", payout: 25 });
    expect(settleHand(newHand([c("A"), c("K")], 10), [c("A", "♥"), c("Q")])).toEqual({ outcome: "push", payout: 10 });
  });
  it("dealer blackjack beats a three-card 21", () => {
    expect(settleHand(newHand([c("7"), c("7", "♥"), c("7", "♦")], 10), [c("A"), c("Q")]).outcome).toBe("loss");
  });
  it("a bust hand loses even if the dealer busts too", () => {
    expect(settleHand(newHand([c("K"), c("Q"), c("5")], 10), [c("K", "♥"), c("6"), c("9")]).outcome).toBe("loss");
  });
  it("compares totals", () => {
    expect(settleHand(newHand([c("K"), c("9")], 10), [c("K", "♥"), c("8")])).toEqual({ outcome: "win", payout: 20 });
    expect(settleHand(newHand([c("K"), c("8")], 10), [c("K", "♥"), c("8", "♥")])).toEqual({ outcome: "push", payout: 10 });
    expect(settleHand(newHand([c("K"), c("7")], 20), [c("K", "♥"), c("8")])).toEqual({ outcome: "loss", payout: 0 });
  });
});
