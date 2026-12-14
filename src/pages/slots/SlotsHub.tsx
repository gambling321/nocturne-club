// "Slots" in the menu leads here: every slot as a card.
import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { GROUP_LABELS, SLOT_ENTRIES, type SlotGroup } from "./catalog";
import { MASCOTS } from "./mascots";
import { SymbolArt } from "./symbols";
import "./slots.css";

const GROUPS = Object.keys(GROUP_LABELS) as SlotGroup[];

export function SlotsHub() {
  const [group, setGroup] = useState<SlotGroup | "all">("all");
  const shown = group === "all" ? SLOT_ENTRIES : SLOT_ENTRIES.filter((slot) => slot.group === group);
  return (
    <main className="game-page">
      <div className="content-width">
        <Link className="back-link" to="/"><ArrowLeft size={16} /> Zurück zur Lobby</Link>
        <header className="hub-head">
          <span className="eyebrow">{SLOT_ENTRIES.length} SLOTS</span>
          <h1>Slots</h1>
          <p>Klassiker, Video-Slots mit Freispielen, Cluster-Felder, Respins und Glücksrad. Gespielt wird nur mit virtuellen Tokens.</p>
        </header>
        <div className="hub-filter" role="group" aria-label="Slots filtern">
          <button type="button" className={group === "all" ? "is-on" : ""} aria-pressed={group === "all"} onClick={() => setGroup("all")}>
            Alle <small>{SLOT_ENTRIES.length}</small>
          </button>
          {GROUPS.map((g) => (
            <button key={g} type="button" className={group === g ? "is-on" : ""} aria-pressed={group === g} onClick={() => setGroup(g)}>
              {GROUP_LABELS[g]} <small>{SLOT_ENTRIES.filter((slot) => slot.group === g).length}</small>
            </button>
          ))}
        </div>
        <ul className="hub-grid">
          {shown.map((slot) => {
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
