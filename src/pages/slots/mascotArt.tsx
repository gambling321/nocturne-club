// Shared frame for the hand-drawn slot mascots.
import type { ReactNode } from "react";

export const O = "#22152b";

export function Art({ full, head, isHead, label, children }: { full: string; head: string; isHead?: boolean; label: string; children: ReactNode }) {
  return (
    <svg viewBox={isHead ? head : full} className="sm-mascot-svg" role="img" aria-label={label} preserveAspectRatio="xMidYMid meet">
      <g stroke={O} strokeWidth={5} strokeLinejoin="round" strokeLinecap="round">
        {children}
      </g>
    </svg>
  );
}

export type MascotProps = { head?: boolean };
