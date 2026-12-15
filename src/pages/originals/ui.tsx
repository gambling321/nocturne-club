// Small shared pieces for the five originals.
import { useCallback, useRef, useState } from "react";
import type { HistoryItem } from "../../types";

const de2 = new Intl.NumberFormat("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** ×1,68 */
export const fmtMult = (value: number) => `×${de2.format(value)}`;

/** ×4 / ×1,5 / ×19,4 – short, for fixed table values */
export const fmtShort = (value: number) =>
  `×${new Intl.NumberFormat("de-DE", { maximumFractionDigits: 2 }).format(value)}`;

/** 48,5 % – more decimals for small chances */
export function fmtChance(chance: number): string {
  const pct = chance * 100;
  const digits = pct >= 10 ? 1 : pct >= 1 ? 2 : pct >= 0.01 ? 3 : 5;
  return `${new Intl.NumberFormat("de-DE", { maximumFractionDigits: digits }).format(pct)} %`;
}

/** parses "2,5", "×2.5", "48 %" */
export function parseNumber(text: string): number {
  const cleaned = text.replace(/[×x%\s]/gi, "").replace(",", ".");
  return Number.parseFloat(cleaned);
}

export function useSessionHistory() {
  const [items, setItems] = useState<HistoryItem[]>([]);
  const id = useRef(0);
  const push = useCallback((item: Omit<HistoryItem, "id">) => {
    id.current += 1;
    const next = { id: id.current, ...item };
    setItems((list) => [next, ...list].slice(0, 5));
  }, []);
  return { items, push };
}

export const reducedMotion = () =>
  typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

export function Segmented<T extends string | number>({ options, value, onChange, disabled, label }: {
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  disabled?: boolean;
  label: string;
}) {
  return (
    <div className="og-seg" role="group" aria-label={label}>
      {options.map((option) => (
        <button key={String(option.value)} type="button" aria-pressed={option.value === value} disabled={disabled} onClick={() => onChange(option.value)}>
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function FairNote({ percent = 97 }: { percent?: number }) {
  return <span className="og-foot">Zahlt auf lange Sicht etwa {percent} % zurück · nur virtuelle Tokens</span>;
}

export function GemIcon() {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <path d="M14 22 24 10h16l10 12-18 32z" fill="#2fd38a" />
      <path d="M14 22h36L32 54z" fill="#1aa86a" />
      <path d="M24 10l-4 12h24l-4-12z" fill="#7ff0bd" />
      <path d="M20 22l12 32 12-32" fill="none" stroke="#0e6e45" strokeWidth="1.5" />
      <path d="M27 14l-3 6" stroke="#e9fff4" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

export function BombIcon() {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="30" cy="38" r="18" fill="#2a2a30" />
      <circle cx="24" cy="32" r="5" fill="#5a5a66" />
      <rect x="36" y="14" width="10" height="10" rx="2" transform="rotate(40 41 19)" fill="#6b6b75" />
      <path d="M44 14c4-6 10-4 12-8" fill="none" stroke="#c9a35c" strokeWidth="3" strokeLinecap="round" />
      <circle cx="56" cy="6" r="4" fill="#ffb347" />
    </svg>
  );
}
