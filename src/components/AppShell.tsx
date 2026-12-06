import { Outlet } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { Header } from "./Header";

export function AppShell() {
  return (
    <div className="app-shell">
      <Header />
      <Outlet />
      <footer className="nc-footer site-footer">
        <div className="nc-footer-inner">
          <div className="nc-footer-statement">
            <p className="nc-footer-mark" aria-hidden="true">
              Nocturne <span>Club</span>
            </p>
            <p className="nc-footer-lede">
              Der Nocturne Club ist ein Spielabend mit ausschließlich virtuellen Tokens – kein echtes Geld, keine Käufe,
              keine Auszahlungen.
            </p>
            <p>Auf lange Sicht liegt der Vorteil immer beim Haus. Hier kostet dich das nichts.</p>
          </div>

          <section className="nc-footer-help" aria-labelledby="nc-footer-help-title">
            <h2 id="nc-footer-help-title">Hilfe und Beratung</h2>
            <p>
              Glücksspiel belastet dich oder jemanden, den du kennst? Die BIÖG-Beratung (ehemals BZgA) hilft kostenlos
              und anonym:
            </p>
            <a className="nc-footer-phone" href="tel:+498001372700">
              0800 1 37 27 00
            </a>
            <p className="nc-footer-hours">Mo–Do 10–22 Uhr, Fr–So 10–18 Uhr</p>
            <a className="nc-footer-ext" href="https://www.check-dein-spiel.de" target="_blank" rel="noopener noreferrer">
              check-dein-spiel.de
              <ArrowUpRight size={16} aria-hidden="true" />
              <span className="nc-sr"> (öffnet in einem neuen Tab)</span>
            </a>
          </section>
        </div>

        <div className="nc-footer-base">
          <span>Nocturne Club – ein privater Spielabend</span>
          <span>Nur virtuelle Tokens, ohne Echtgeldwert.</span>
        </div>
      </footer>
    </div>
  );
}
