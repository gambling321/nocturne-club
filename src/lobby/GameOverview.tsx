// Editorial game overview at the bottom of the lobby (also used by the static fallback).
// Every game from games.ts appears exactly once: the first ones as large image panels,
// the rest as a calm typographic index. Unknown/new games fall into the index automatically.
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { lobbyGames, type LobbyGame } from "./games";
import "./tokens.css";
import "./overview.css";

// Panel size per game id (12-column grid). Order follows games.ts.
//   Row 1: xl 7 + l 5 (tall) · Row 2: m 5 + s 3 (staggered) + side 4 · Row 3: wide 8 + side 4
const PANEL_SIZE: Record<string, "xl" | "l" | "m" | "s" | "wide" | "side"> = {
  blackjack: "xl",
  roulette: "l",
  slots: "m",
  dice: "s",
  plinko: "side",
  baccarat: "wide",
  hilo: "side",
};

export function GameOverview({ posters }: { posters?: Record<string, string> }) {
  const featured = lobbyGames.filter((g) => g.id in PANEL_SIZE);
  const index = lobbyGames.filter((g) => !(g.id in PANEL_SIZE));

  return (
    <section id="spiele" className="ov" aria-labelledby="ov-title">
      <header className="ov-intro">
        <h2 id="ov-title">
          Wähle deinen <em>Tisch.</em>
        </h2>
        <p>
          Karten, Kugel, Würfel und Walzen – jedes Spiel mit eigenem Tempo. Gespielt wird nur mit virtuellen Tokens.
          Nimm dir Zeit und hör auf, wann du möchtest.
        </p>
      </header>

      <ul className="ov-grid">
        {featured.map((game) => (
          <Panel key={game.id} game={game} size={PANEL_SIZE[game.id]} poster={posters?.[game.id]} />
        ))}
      </ul>

      {index.length > 0 && (
        <div className="ov-index">
          <h3>Weitere Spiele</h3>
          <ul>
            {index.map((game) => (
              <li key={game.id}>
                <Link to={game.route} className="ov-row">
                  <span className="ov-row-name">{game.name}</span>
                  <span className="ov-row-line">{game.line}</span>
                  <ArrowRight className="ov-row-arrow" size={18} aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

function Panel({ game, size, poster }: { game: LobbyGame; size: string; poster?: string }) {
  const hasPoster = typeof poster === "string" && poster.length > 0;
  return (
    <li className={`ov-cell ov-${size}`}>
      <Link to={game.route} className={`ov-panel${hasPoster ? " has-poster" : ""}`} data-game={game.id}>
        <span className="ov-media" aria-hidden="true">
          {hasPoster ? (
            <img src={poster} alt="" loading="lazy" decoding="async" />
          ) : (
            <span className="ov-initial">{game.name.charAt(0)}</span>
          )}
        </span>
        <span className="ov-copy">
          <span className="ov-name">{game.name}</span>
          <span className="ov-line">{game.line}</span>
          <span className="ov-cta" aria-hidden="true">
            Spiel entdecken <ArrowRight size={16} aria-hidden="true" />
          </span>
        </span>
      </Link>
    </li>
  );
}
