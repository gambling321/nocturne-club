import { Link, NavLink, useLocation } from "react-router-dom";
import { useCallback, useEffect, useRef, useState } from "react";
import { useTokens } from "../context/TokenContext";
import { formatTokens } from "../lib/format";
import { lobbyGames, type LobbyGame } from "../lobby/games";
import "../lobby/tokens.css";
import "./shell.css";

// Menu groups. Anything in games.ts that is not listed here still shows up
// (in "Schnelle Spiele"), so a new game can never go missing from the menu.
const TABLE_IDS = ["blackjack", "roulette", "baccarat", "video-poker", "dragon-tiger", "hilo"];
const tableGames: LobbyGame[] = TABLE_IDS.map((id) => lobbyGames.find((g) => g.id === id)).filter(
  (g): g is LobbyGame => Boolean(g),
);
const quickGames: LobbyGame[] = lobbyGames.filter((g) => !TABLE_IDS.includes(g.id));

const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

function Brand({ tabIndex }: { tabIndex?: number }) {
  return (
    <Link className="nc-brand" to="/" aria-label="NOCTURNE CLUB – zur Lobby" tabIndex={tabIndex}>
      <span className="nc-brand-word">Nocturne</span>
      <span className="nc-brand-rule" aria-hidden="true" />
      <span className="nc-brand-club">Club</span>
    </Link>
  );
}

function TokenCounter({ balance }: { balance: number }) {
  return (
    <p className="nc-tokens" title="Virtuelle Tokens – kein echtes Geld">
      <span className="nc-tokens-ring" aria-hidden="true" />
      <strong>{formatTokens(balance)}</strong>
      <span className="nc-tokens-label">
        <span className="nc-sr">virtuelle </span>Tokens
      </span>
    </p>
  );
}

export function Header() {
  const { balance } = useTokens();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const wasOpen = useRef(false);
  const navigated = useRef(false);
  const lastPath = useRef(pathname);

  const close = useCallback(() => setOpen(false), []);
  // A menu link to another page: close and start the new page at the top.
  const go = (route: string) => () => {
    if (route !== pathname) navigated.current = true;
    setOpen(false);
  };

  // Close on route change (and land at the top of the new page).
  useEffect(() => {
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;
    if (wasOpen.current) navigated.current = true;
    setOpen(false);
  }, [pathname]);

  // iOS-safe scroll lock: pin the body and restore the exact position afterwards.
  useEffect(() => {
    if (!open) return;
    const body = document.body;
    const y = window.scrollY;
    const hadScrollbar = window.innerWidth > document.documentElement.clientWidth;
    const prev = {
      position: body.style.position,
      top: body.style.top,
      left: body.style.left,
      right: body.style.right,
      width: body.style.width,
      overflowY: body.style.overflowY,
    };
    body.style.position = "fixed";
    body.style.top = `-${y}px`;
    body.style.left = "0";
    body.style.right = "0";
    body.style.width = "100%";
    if (hadScrollbar) body.style.overflowY = "scroll";
    document.documentElement.classList.add("nc-menu-open");
    return () => {
      Object.assign(body.style, prev);
      document.documentElement.classList.remove("nc-menu-open");
      const top = navigated.current ? 0 : y;
      navigated.current = false;
      window.scrollTo({ top, left: 0, behavior: "instant" as ScrollBehavior });
    };
  }, [open]);

  // Focus management: first link on open, back to the toggle on close.
  useEffect(() => {
    if (open) {
      wasOpen.current = true;
      const first = dialogRef.current?.querySelector<HTMLElement>(".nc-menu-lobby");
      first?.focus({ preventScroll: true });
    } else if (wasOpen.current) {
      wasOpen.current = false;
      toggleRef.current?.focus({ preventScroll: true });
    }
  }, [open]);

  // Esc closes, Tab stays inside the open menu.
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        close();
        return;
      }
      if (event.key !== "Tab" || !dialogRef.current) return;
      const nodes = Array.from(dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (nodes.length === 0) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      const index = nodes.indexOf(document.activeElement as HTMLElement);
      if (event.shiftKey && index <= 0) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (index === -1 || index === nodes.length - 1)) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, close]);

  const linkClass = ({ isActive }: { isActive: boolean }) => (isActive ? "is-current" : undefined);
  let order = 0;
  const renderGroup = (games: LobbyGame[]) =>
    games.map((game) => (
      <li key={game.id} style={{ "--i": ++order } as React.CSSProperties}>
        <NavLink to={game.route} className={linkClass} onClick={go(game.route)}>
          {game.name}
        </NavLink>
      </li>
    ));

  return (
    <>
      <header className="nc-header site-header">
        <Brand />
        <div className="nc-header-actions">
          <TokenCounter balance={balance} />
          <button
            ref={toggleRef}
            className="nc-menu-toggle"
            type="button"
            aria-expanded={open}
            aria-controls="nc-menu"
            onClick={() => setOpen(true)}
          >
            <span className="nc-menu-toggle-text">Menü</span>
            <span className="nc-burger" aria-hidden="true">
              <i />
              <i />
            </span>
          </button>
        </div>
      </header>

      <div
        ref={dialogRef}
        id="nc-menu"
        className="nc-menu"
        data-open={open ? "true" : "false"}
        role="dialog"
        aria-modal="true"
        aria-label="Menü"
        inert={!open}
      >
        <div className="nc-menu-bar">
          <Brand />
          <div className="nc-header-actions">
            <TokenCounter balance={balance} />
            <button className="nc-menu-toggle is-close" type="button" aria-label="Menü schließen" onClick={close}>
              <span className="nc-menu-toggle-text" aria-hidden="true">Schließen</span>
              <span className="nc-burger is-x" aria-hidden="true">
                <i />
                <i />
              </span>
            </button>
          </div>
        </div>

        <nav className="nc-menu-body" aria-label="Lobby und Spiele">
          <div className="nc-menu-intro" style={{ "--i": 0 } as React.CSSProperties}>
            <NavLink to="/" end className={({ isActive }) => `nc-menu-lobby${isActive ? " is-current" : ""}`} onClick={go("/")}>
              Lobby
            </NavLink>
            <p>Ein Spielabend in deinem Tempo – nur mit virtuellen Tokens, ohne echtes Geld.</p>
            <p className="nc-menu-help">
              Hilfe, wenn Glücksspiel belastet:{" "}
              <a href="tel:+498001372700">0800 1 37 27 00</a>
            </p>
          </div>
          <div className="nc-menu-group">
            <h2>Tische &amp; Karten</h2>
            <ul>{renderGroup(tableGames)}</ul>
          </div>
          <div className="nc-menu-group is-quick">
            <h2>Schnelle Spiele</h2>
            <ul>{renderGroup(quickGames)}</ul>
          </div>
        </nav>
      </div>
    </>
  );
}
