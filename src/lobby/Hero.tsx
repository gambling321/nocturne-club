import { ArrowDown } from "lucide-react";

type Props = {
  /** First frames are decoded. */
  ready: boolean;
  /** 0..1 loading progress for the brass line. */
  progress: number;
};

/**
 * Opening screen at the very top of the lobby (in the normal page flow, not an overlay):
 * word mark + loading line. The film with the door starts below it, so the door only appears
 * once the visitor scrolls down. Frames load in the background meanwhile.
 */
export function Hero({ ready, progress }: Props) {
  const scrollDown = () => {
    const smooth = !matchMedia("(prefers-reduced-motion: reduce)").matches;
    scrollBy({ top: innerHeight * 0.9, behavior: smooth ? "smooth" : "auto" });
  };

  return (
    <section className="nc-hero" aria-labelledby="nc-hero-title" data-ready={ready ? "" : undefined}>
      <div className="nc-hero-inner">
        <h1 id="nc-hero-title" className="nc-hero-mark">NOCTURNE CLUB</h1>
        <span className="nc-hero-line" aria-hidden="true">
          <i style={{ transform: `scaleX(${ready ? 1 : Math.max(0.04, Math.min(1, progress))})` }} />
        </span>
      </div>
      <button type="button" className="nc-hero-down" onClick={scrollDown}>
        Nach unten scrollen, um einzutreten
        <ArrowDown size={18} aria-hidden="true" />
      </button>
    </section>
  );
}
