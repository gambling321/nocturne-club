// Big notice in the middle of the screen the first time in a visit someone scrolls faster than the film can load.
// Closes only with "Verstanden"; after that only the small hint in the corner appears.
import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { Gauge } from "lucide-react";
import { readSession, writeSession } from "./engine/device";

// Once per visit: sessionStorage is emptied when the tab / browser is closed,
// so after closing and reopening the site the notice can come again.
const KEY = "nc-speed-notice-visit";

export function speedNoticeSeen() {
  return readSession(KEY) === "1";
}

function markSeen() {
  writeSession(KEY, "1");
}

export function SpeedNotice({ onClose }: { onClose: () => void }) {
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const html = document.documentElement;
    html.classList.add("nc-fs-lock"); // stop scrolling while the notice is open – the film catches up meanwhile
    const previous = document.activeElement as HTMLElement | null;
    buttonRef.current?.focus();
    // keep the keyboard inside the notice (it has only one button)
    const trap = (event: KeyboardEvent) => {
      if (event.key === "Tab") {
        event.preventDefault();
        buttonRef.current?.focus();
      }
    };
    window.addEventListener("keydown", trap);
    return () => {
      html.classList.remove("nc-fs-lock");
      window.removeEventListener("keydown", trap);
      previous?.focus?.({ preventScroll: true });
    };
  }, []);

  const close = () => {
    markSeen();
    onClose();
  };

  return createPortal(
    <div className="nc-speed-notice" role="presentation">
      <div className="nc-speed-notice-card" role="alertdialog" aria-modal="true" aria-labelledby="nc-speed-title" aria-describedby="nc-speed-text">
        <span className="nc-speed-notice-icon" aria-hidden="true"><Gauge size={30} /></span>
        <h2 id="nc-speed-title">Bitte langsamer scrollen</h2>
        <div id="nc-speed-text">
          <p>Du scrollst gerade schneller, als der Film nachladen kann.</p>
          <p>Die Lobby besteht aus vielen einzelnen Bildern, die erst aus dem Internet geladen werden. Scrollst du zu schnell, bleibt das Bild kurz stehen, bis die nächsten Bilder da sind.</p>
          <p><strong>Scroll einfach etwas ruhiger – dann läuft der Film flüssig.</strong></p>
        </div>
        <button ref={buttonRef} type="button" className="nc-speed-notice-button" onClick={close}>Verstanden</button>
      </div>
    </div>,
    document.body,
  );
}
