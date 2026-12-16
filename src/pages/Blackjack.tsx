import { BetControls } from "../components/BetControls";
import { GameLayout } from "../components/GameLayout";
import { ResultBanner } from "../components/ResultBanner";
import { SessionHistory } from "../components/SessionHistory";
import { formatTokens } from "../lib/format";
import { CARD_SCALE, CHIP_SCALE, mySeat, tables, type Pt } from "../tables/layout";
import { Badge, ChipStack, SeatTag, TableCard, TableStage } from "../tables/TableStage";
import { BlackjackActions, BlackjackModeBar, blackjackRules } from "./blackjack/parts";
import { dealerScoreText, handTotalText, useBlackjack } from "./blackjack/useBlackjack";

const L = tables.blackjack;
const seat = mySeat(L.seats);
const cardW = L.card[0] * CARD_SCALE;
const cardHy = L.card[1] * CARD_SCALE * (L.w / L.h);
const chipW = L.chip * CHIP_SCALE;
// dealer cards just in front of the chip rack
const dealerAt: Pt = [L.dealer[0], L.rack[1] + (L.dealer[1] - L.rack[1]) * 0.8];
// the player's cards sit between the bet circle and the dealer
const handAt: Pt = [seat.bet[0] + (seat.cards[0] - seat.bet[0]) * 1.65, seat.bet[1] + (seat.cards[1] - seat.bet[1]) * 1.65];
/** horizontal offset of hand `i` of `n` after splitting */
const handOffset = (i: number, n: number) => (i - (n - 1) / 2) * cardW * 2.5;

export function Blackjack() {
  const bj = useBlackjack({ dealMs: 1300 });
  const n = bj.hands.length;
  const split = n > 1;

  return (
    <GameLayout
      wide
      eyebrow="KLASSISCHER TISCH"
      title="Blackjack"
      description="Ein klarer Tisch gegen den Dealer – ohne Echtgeld, nur mit virtuellen Tokens."
      rules={blackjackRules}
    >
      <div className="tbl-game">
        <BlackjackModeBar bj={bj} />
        <TableStage image={L.image} w={L.w} h={L.h} label="Blackjack-Tisch von oben" focusX={seat.bet[0]} crop={[0, 9, 100, 77]}>
          {!split && L.seats.map((s, index) => s === seat ? null : <SeatTag key={index} p={s.bet} />)}
          <SeatTag p={seat.bet} mine dy={7.5} />

          {bj.dealer.map((card, index) => (
            <TableCard
              key={`d${bj.round}-${card.rank}${card.suit}`}
              card={card}
              p={[dealerAt[0] + (index - (bj.dealer.length - 1) / 2) * cardW * 1.08, dealerAt[1]]}
              from={L.shoe}
              width={cardW}
              faceDown={(bj.holeHidden && index === 1) || (bj.upHidden && index === 0)}
              delay={index < 2 ? 0.25 + index * 0.5 : 0}
            />
          ))}
          {bj.dealer.length > 0 && (
            <Badge p={[dealerAt[0] + ((bj.dealer.length + 1) / 2) * cardW * 1.08 + 1.5, dealerAt[1]]}>
              {dealerScoreText(bj)}
            </Badge>
          )}

          {bj.hands.flatMap((hand, h) => {
            const x = handAt[0] + handOffset(h, n);
            const activeHand = split && bj.phase === "player" && h === bj.active;
            const result = bj.results[h];
            const tone = result ? (result.outcome === "loss" ? "loss" : result.outcome === "push" ? "neutral" : "win") : "neutral";
            const betAt: Pt = [seat.bet[0] + handOffset(h, n), seat.bet[1]];
            const lost = result?.outcome === "loss";
            const won = result && (result.outcome === "win" || result.outcome === "blackjack");
            return [
              ...hand.cards.map((card, index) => (
                <TableCard
                  key={`p${bj.round}-${card.rank}${card.suit}`}
                  card={card}
                  p={[x + (index - (hand.cards.length - 1) / 2) * cardW * 0.42, handAt[1] - index * cardHy * 0.1]}
                  from={L.shoe}
                  width={cardW}
                  rotate={seat.angle * 0.9}
                  faceDown={bj.playerHidden}
                  highlight={activeHand}
                  delay={!split && bj.hands[0]!.cards.length <= 2 && index < 2 ? index * 0.5 : 0}
                />
              )),
              <Badge
                key={`b${h}`}
                p={split ? [x, handAt[1] + cardHy * 0.62] : [x + cardW * (0.95 + hand.cards.length * 0.21), handAt[1]]}
                tone={tone}
              >
                {split ? `${h + 1}: ` : ""}{handTotalText(bj, hand)}
              </Badge>,
              <ChipStack
                key={`stake-${bj.round}-${h}-${lost ? "lost" : "in"}`}
                p={lost ? L.rack : betAt}
                from={lost ? betAt : [betAt[0], 100]}
                amount={hand.stake}
                size={chipW}
                leave={lost}
                label={!lost}
              />,
              won ? <ChipStack key={`win-${bj.round}-${h}`} p={[betAt[0] + chipW * 1.25, betAt[1]]} from={L.rack} amount={result.payout - hand.stake} size={chipW} win /> : null,
            ];
          })}
        </TableStage>

        <ResultBanner kind={bj.resultKind}>{bj.message}</ResultBanner>

        {bj.phase === "player" ? (
          <BlackjackActions bj={bj} className="tbl-actions" />
        ) : (
          <div className="game-action-area blackjack-deal-area">
            <BetControls bet={bj.bet} onBetChange={bj.setBet} balance={bj.balance} disabled={bj.busy} />
            <button className="primary-action" type="button" onClick={bj.deal} disabled={bj.busy || bj.balance < 1 || bj.bet > bj.balance}>
              {bj.busy ? "Der Dealer spielt …" : `${formatTokens(bj.bet)} TOKEN · Karten geben${bj.mode === "blind" ? " (blind)" : ""}`}
            </button>
          </div>
        )}

        <SessionHistory items={bj.history} />
      </div>
    </GameLayout>
  );
}

export default Blackjack;
