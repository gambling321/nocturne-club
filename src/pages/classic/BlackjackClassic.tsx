import { BetControls } from "../../components/BetControls";
import { GameLayout } from "../../components/GameLayout";
import { PlayingCard } from "../../components/PlayingCard";
import { ResultBanner } from "../../components/ResultBanner";
import { SessionHistory } from "../../components/SessionHistory";
import { formatTokens } from "../../lib/format";
import { BlackjackActions, BlackjackModeBar, blackjackRules } from "../blackjack/parts";
import { dealerScoreText, handTotalText, useBlackjack } from "../blackjack/useBlackjack";

const RESULT_WORD = { win: "gewonnen", blackjack: "Blackjack", push: "unentschieden", loss: "verloren" } as const;

export function BlackjackClassic() {
  const bj = useBlackjack({ dealMs: 650 });
  const split = bj.hands.length > 1;

  return (
    <GameLayout
      eyebrow="KLASSISCHER TISCH"
      title="Blackjack"
      description="Ein klarer Tisch gegen den Dealer – ohne Echtgeld, nur mit virtuellen Tokens."
      rules={blackjackRules}
    >
      <div className="blackjack-table">
        <BlackjackModeBar bj={bj} />
        <div className="blackjack-hands">
          <section className="card-hand dealer-hand" aria-label="Hand des Dealers">
            <div className="hand-label"><span>DEALER</span><strong>{dealerScoreText(bj)}</strong></div>
            <div className="playing-card-row">
              {bj.dealer.length === 0 ? <span className="card-placeholder">Wartet auf Karten</span> : bj.dealer.map((card, index) => (
                <PlayingCard key={`${card.rank}${card.suit}`} {...card} hidden={(bj.holeHidden && index === 1) || (bj.upHidden && index === 0)} />
              ))}
            </div>
          </section>
          <div className="blackjack-divider" aria-hidden="true"><span>VS</span></div>
          <section className="card-hand player-hand" aria-label="Deine Hand">
            <div className="hand-label">
              <span>{split ? `DU · ${bj.hands.length} HÄNDE` : bj.blindRound ? "DU · BLIND" : "DU"}</span>
              <strong>{split ? "" : bj.hands[0] ? handTotalText(bj, bj.hands[0]) : "–"}</strong>
            </div>
            {bj.hands.length === 0 ? (
              <div className="playing-card-row"><span className="card-placeholder">Deine Karten erscheinen hier</span></div>
            ) : (
              <div className="bj-hands">
                {bj.hands.map((hand, h) => {
                  const result = bj.results[h];
                  return (
                    <div key={h} className={`bj-hand ${split ? "is-split" : ""} ${split && bj.phase === "player" && h === bj.active ? "is-active" : ""}`}>
                      {split && (
                        <div className="bj-hand-head">
                          HAND {h + 1} <b>{handTotalText(bj, hand)}</b> <i>{formatTokens(hand.stake)} TOKEN</i>
                          {result && <span className={result.outcome === "loss" ? "loss" : result.outcome === "push" ? "" : "win"}>{RESULT_WORD[result.outcome]}</span>}
                        </div>
                      )}
                      <div className="playing-card-row">
                        {hand.cards.map((card) => <PlayingCard key={`${card.rank}${card.suit}`} {...card} hidden={bj.playerHidden} />)}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        <ResultBanner kind={bj.resultKind}>{bj.message}</ResultBanner>

        {bj.phase === "player" ? (
          <BlackjackActions bj={bj} />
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

export default BlackjackClassic;
