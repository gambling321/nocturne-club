// Static lobby: used for reduced motion, low-memory devices, missing frames in production,
// repeated frame failures and as the error-boundary fallback. Must look finished on its own.
import { ArrowDown, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { lobbyGames } from "./games";
import { jumpToGames } from "./engine/jump";
import "./lobby.css";

export function StaticLobby({ posterUrl }: { posterUrl?: string }) {
  return (
    <section className="nc-static" aria-labelledby="nc-static-title">
      {posterUrl && <img className="nc-static-poster" src={posterUrl} alt="" decoding="async" fetchPriority="high" />}
      <div className="nc-static-shade" aria-hidden="true" />
      <div className="nc-vignette" aria-hidden="true" />
      <div className="nc-static-copy">
        <h1 id="nc-static-title">Ein Abend im Club.</h1>
        <p>
          Warmes Licht, dunkles Holz und fünfzehn Spieltische. Nimm dir Zeit – gespielt wird nur mit virtuellen Tokens.
        </p>
        <a className="nc-static-cta" href="#spiele" onClick={jumpToGames}>
          Zu den Spielen <ArrowDown size={16} aria-hidden="true" />
        </a>
      </div>
    </section>
  );
}

/** Last-resort list if the editorial overview itself fails to render. */
export function StaticGameList() {
  return (
    <section id="spiele" className="nc-static-list" aria-labelledby="nc-static-list-title">
      <h2 id="nc-static-list-title">Alle Spiele</h2>
      <ul>
        {lobbyGames.map((game) => (
          <li key={game.id}>
            <Link to={game.route}>
              <strong>{game.name}</strong>
              <span>{game.line}</span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
