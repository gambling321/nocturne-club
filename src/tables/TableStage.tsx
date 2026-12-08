// A rendered table (bird's-eye still from the lobby scene) with cards, chips and bet fields laid on top.
// All positions are percentages of the full image, so everything scales with the picture.
import { motion, MotionConfig } from "framer-motion";
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { imageUrl, type Box, type Pt } from "./layout";
import "./tables.css";

type StageProps = {
  image: string;
  /** image size in px (for the aspect ratio) */
  w: number;
  h: number;
  /** show only this part of the image (x, y, w, h in %) */
  crop?: Box;
  /** narrow screens: the table keeps at least this width and can be scrolled sideways */
  minWidth?: number;
  /** horizontal point (in % of the image) to centre on narrow screens */
  focusX?: number;
  label: string;
  className?: string;
  children?: ReactNode;
};

export function TableStage({ image, w, h, crop, minWidth = 640, focusX = 50, label, className = "", children }: StageProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [cx, cy, cw, ch] = crop ?? [0, 0, 100, 100];

  useEffect(() => {
    const el = scrollRef.current;
    if (!el || el.scrollWidth <= el.clientWidth) return;
    const x = ((focusX - cx) / cw) * el.scrollWidth - el.clientWidth / 2;
    el.scrollLeft = Math.max(0, Math.min(el.scrollWidth - el.clientWidth, x));
  }, [focusX, cx, cw]);

  const outer: CSSProperties = { aspectRatio: `${(w * cw) / 100} / ${(h * ch) / 100}`, minWidth };
  const plane: CSSProperties = {
    width: `${(100 / cw) * 100}%`,
    height: `${(100 / ch) * 100}%`,
    left: `${(-cx / cw) * 100}%`,
    top: `${(-cy / ch) * 100}%`,
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className={`tbl-scroll ${className}`} ref={scrollRef} style={{ "--ar": String((w * cw) / (h * ch)) } as CSSProperties}>
        <div className="tbl-stage" style={outer} role="group" aria-label={label}>
          <div className="tbl-plane" style={plane}>
            <img
              className="tbl-image"
              src={imageUrl(image)}
              srcSet={`${imageUrl(image, true)} ${Math.round(w / 2)}w, ${imageUrl(image)} ${w}w`}
              sizes={`${Math.round(100 / (cw / 100))}vw`}
              alt=""
              decoding="async"
              draggable={false}
            />
            {children}
          </div>
        </div>
      </div>
    </MotionConfig>
  );
}

export const at = (p: Pt, dx = 0, dy = 0): CSSProperties => ({ left: `${p[0] + dx}%`, top: `${p[1] + dy}%` });

/** A label or button placed centred on a point of the table. */
export function Spot({ p, className = "", style, children }: { p: Pt; className?: string; style?: CSSProperties; children?: ReactNode }) {
  return <div className={`tbl-spot ${className}`} style={{ ...at(p), ...style }}>{children}</div>;
}

export type TableCardData = { rank: string; suit: "♥" | "♦" | "♣" | "♠" };

type CardProps = {
  card?: TableCardData;
  /** where it lands (% of the image) */
  p: Pt;
  /** where it comes from: usually the shoe */
  from?: Pt;
  /** card width in % of the image width */
  width: number;
  faceDown?: boolean;
  rotate?: number;
  delay?: number;
  highlight?: boolean;
};

export function TableCard({ card, p, from, width, faceDown = false, rotate = 0, delay = 0, highlight = false }: CardProps) {
  const red = card?.suit === "♥" || card?.suit === "♦";
  const start = from ?? p;
  return (
    <motion.div
      className={`tbl-card ${highlight ? "is-highlight" : ""}`}
      style={{ width: `${width}%`, "--cw": `${width}cqw` } as CSSProperties}
      initial={{ left: `${start[0]}%`, top: `${start[1]}%`, rotate: rotate - 70, opacity: from ? 0 : 1, scale: 0.92 }}
      animate={{ left: `${p[0]}%`, top: `${p[1]}%`, rotate, opacity: 1, scale: 1 }}
      transition={{ duration: 0.5, delay, ease: [0.2, 0.75, 0.25, 1] }}
      aria-label={faceDown || !card ? "Verdeckte Karte" : `${card.rank} ${card.suit}`}
      role="img"
    >
      <motion.div
        className="tbl-card-inner"
        initial={false}
        animate={{ rotateY: faceDown || !card ? 180 : 0 }}
        transition={{ duration: 0.45 }}
      >
        <div className={`tbl-card-face ${red ? "red" : ""}`}>
          {card && (
            <>
              <span className="tbl-card-corner">{card.rank}<i>{card.suit}</i></span>
              <strong>{card.suit}</strong>
              <span className="tbl-card-corner is-flipped">{card.rank}<i>{card.suit}</i></span>
            </>
          )}
        </div>
        <div className="tbl-card-back" aria-hidden="true" />
      </motion.div>
    </motion.div>
  );
}

const CHIP_COLORS: [number, string][] = [
  [500, "gold"],
  [100, "black"],
  [25, "green"],
  [5, "red"],
  [1, "cream"],
];

function chipsFor(amount: number) {
  const out: string[] = [];
  let rest = Math.max(0, Math.floor(amount));
  for (const [value, color] of CHIP_COLORS) {
    while (rest >= value && out.length < 9) {
      out.push(color);
      rest -= value;
    }
  }
  return out;
}

/** A stack of chips seen from above, with the amount next to it. */
export function ChipStack({ p, amount, size, label = true, from, win = false, leave = false, delay = 0 }: {
  p: Pt; amount: number; size: number; label?: boolean; from?: Pt; win?: boolean;
  /** fade out after arriving (chips collected by the dealer) */
  leave?: boolean;
  delay?: number;
}) {
  const chips = chipsFor(amount);
  if (!chips.length) return null;
  const start = from ?? p;
  return (
    <motion.div
      className={`tbl-chips ${win ? "is-win" : ""}`}
      style={{ width: `${size}%`, "--chip": `${size}cqw` } as CSSProperties}
      initial={{ left: `${start[0]}%`, top: `${start[1]}%`, opacity: from ? 0 : 1 }}
      animate={{ left: `${p[0]}%`, top: `${p[1]}%`, opacity: leave ? [1, 1, 0] : 1 }}
      transition={{ duration: leave ? 1.1 : 0.45, delay, ease: [0.2, 0.75, 0.25, 1] }}
      aria-label={`${amount} Token`}
      role="img"
    >
      {chips.map((color, index) => (
        <span key={index} className={`tbl-chip ${color}`} style={{ "--i": index } as CSSProperties} />
      ))}
      {label && <b className="tbl-chips-label">{amount}</b>}
    </motion.div>
  );
}

/** Small tag at a seat: "Du" or "Platz frei". */
export function SeatTag({ p, mine, dy = 0 }: { p: Pt; mine?: boolean; dy?: number }) {
  return (
    <div className={`tbl-seat-tag ${mine ? "is-mine" : ""}`} style={at(p, 0, dy)}>
      {mine ? "Dein Platz" : "Platz frei"}
    </div>
  );
}

/** A bet field on the felt that can be clicked. size = width in % of the image width. */
export function BetField({ p, size, aspect = 1, round = true, rotate = 0, selected, disabled, onClick, label, children }: {
  p: Pt; size: number; aspect?: number; round?: boolean; rotate?: number; selected?: boolean; disabled?: boolean;
  onClick?: () => void; label: string; children?: ReactNode;
}) {
  return (
    <button
      type="button"
      className={`tbl-field ${selected ? "is-selected" : ""}`}
      style={{ ...at(p), width: `${size}%`, aspectRatio: String(aspect), borderRadius: round ? "999px" : "10%", transform: `translate(-50%, -50%) rotate(${rotate}deg)` }}
      aria-pressed={selected}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
    >
      {children && <span className="tbl-field-label" style={{ transform: `rotate(${-rotate}deg)` }}>{children}</span>}
    </button>
  );
}

/** A small value badge (hand total etc.). */
export function Badge({ p, children, tone = "neutral" }: { p: Pt; children: ReactNode; tone?: "neutral" | "win" | "loss" }) {
  return <div className={`tbl-badge ${tone}`} style={at(p)}>{children}</div>;
}
