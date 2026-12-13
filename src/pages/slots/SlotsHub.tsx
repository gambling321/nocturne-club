// "Slots" in the menu leads here: every slot as a card.
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { SLOT_ENTRIES } from "./catalog";
import { MASCOTS } from "./mascots";
import { SymbolArt } from "./symbols";
import "./slots.css";

export function SlotsHub() {
  return (
    <main className="game-page">
      <div className="content-width">
        <Link className="back-link" to="/"><ArrowLeft size={16} /> Zurück zur Lobby</Link>
        <header className="hub-head">
          <span className="eyebrow">{SLOT_ENTRIES.length} SLOTS</span>
          <h1>Slots</h1>
          <p>Klassiker, Video-Slots mit Freispielen und Felder mit nachfallenden Symbolen. Gespielt wird nur mit virtuellen Tokens.</p>
        </header>
        <ul className="hub-grid">
          {SLOT_ENTRIES.map((slot) => {
            const Mascot = slot.mascot ? MASCOTS[slot.mascot] : null;
            return (
              <li key={slot.id}>
                <Link to={slot.route} className={`hub-card sm-theme-${slot.theme}`}>
                  <span className="hub-art" aria-hidden="true">
                    {Mascot ? <Mascot /> : <span className="hub-symbol"><SymbolArt id={slot.cardSymbol ?? "star"} /></span>}
                  </span>
                  <span className="hub-copy">
                    <strong>{slot.name}</strong>
                    <span>{slot.tagline}</span>
                    <span className="hub-tags">
                      {slot.tags.map((tag) => <em key={tag}>{tag}</em>)}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </main>
  );
}

export default SlotsHub;
