// Pieces both Blackjack views share: the mode switch, the rules and the action buttons.
import { formatTokens } from "../../lib/format";
import type { BlackjackState } from "./useBlackjack";
import "./blackjack.css";

export function BlackjackModeBar({ bj }: { bj: BlackjackState }) {
  const locked = bj.roundRunning;
  return (
    <div className="bj-modes">
      <div className="bj-seg" role="group" aria-label="Spielart">
        <span>Spielart</span>
        <button type="button" aria-pressed={bj.mode === "normal"} disabled={locked} onClick={() => bj.setMode("normal")}>Normal</button>
        <button type="button" aria-pressed={bj.mode === "blind"} disabled={locked} onClick={() => bj.setMode("blind")}>Blind</button>
      </div>
      {bj.mode === "blind" && (
        <div className="bj-seg" role="group" aria-label="Karte des Dealers">
          <span>Dealer-Karte</span>
          <button type="button" aria-pressed={!bj.dealerBlind} disabled={locked} onClick={() => bj.setDealerBlind(false)}>offen</button>
          <button type="button" aria-pressed={bj.dealerBlind} disabled={locked} onClick={() => bj.setDealerBlind(true)}>auch verdeckt</button>
        </div>
      )}
      {locked && <small>Spielart wechseln geht nach der Runde.</small>}
    </div>
  );
}

export function BlackjackActions({ bj, className = "" }: { bj: BlackjackState; className?: string }) {
  const stake = bj.hands[bj.active]?.stake ?? 0;
  const cards = bj.hands[bj.active]?.cards.length ?? 0;
  if (bj.blindRound) {
    return (
      <div className={`blackjack-actions ${className}`} aria-label="Blackjack-Aktionen">
        <button className="secondary-action" type="button" onClick={bj.hit} disabled={!bj.canHit}>Karte ziehen</button>
        <button className="primary-action" type="button" onClick={bj.stand} disabled={bj.busy}>Stehen &amp; aufdecken</button>
        <span className="bj-blind-count">Karten auf der Hand: {cards}</span>
      </div>
    );
  }
  return (
    <div className={`blackjack-actions ${className}`} aria-label="Blackjack-Aktionen">
      <button className="secondary-action" type="button" onClick={bj.hit} disabled={!bj.canHit}>Karte ziehen</button>
      <button className="primary-action" type="button" onClick={bj.stand} disabled={bj.busy}>Stehen</button>
      <button className="secondary-action" type="button" onClick={bj.doubleDown} disabled={!bj.canDouble}>Verdoppeln ({formatTokens(stake)} TOKEN)</button>
      <button className="secondary-action" type="button" onClick={bj.split} disabled={!bj.canSplit} title="Möglich, wenn deine ersten zwei Karten gleich viel wert sind">Teilen ({formatTokens(stake)} TOKEN)</button>
    </div>
  );
}

export const blackjackRules = (
  <ul>
    <li>Du gewinnst mit einer höheren Hand bis 21; der Dealer zieht bis mindestens 17.</li>
    <li>Normale Gewinne zahlen 2× aus, Blackjack mit zwei Karten 3:2. Bei Gleichstand bekommst du deinen Einsatz zurück.</li>
    <li>Verdoppeln: doppelter Einsatz, genau eine Karte.</li>
    <li>Teilen: Sind deine ersten zwei Karten gleich viel wert (z. B. 8 + 8 oder König + Dame), machst du daraus zwei Hände – mit noch einmal demselben Einsatz. Bis zu 4 Hände. Geteilte Asse bekommen je eine Karte; 21 nach dem Teilen zählt nicht als Blackjack.</li>
    <li>Blind: Deine Karten bleiben verdeckt – auch bei 21 –, bis du stehen bleibst. Wahlweise ist auch die Karte des Dealers verdeckt. Ehrlich gesagt: Blind gewinnt der Dealer deutlich öfter als im normalen Spiel.</li>
  </ul>
);
