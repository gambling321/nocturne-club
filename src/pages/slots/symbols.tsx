// How each slot symbol looks: an icon, text or small drawing on a coloured tile.
import {
  Anchor,
  Apple,
  Bell,
  BookOpen,
  Bug,
  Cherry,
  Citrus,
  Clover,
  Coins,
  Compass,
  Crown,
  Egg,
  Feather,
  Fish,
  Flame,
  FlaskConical,
  Flower,
  Flower2,
  Gem,
  Gift,
  Grape,
  Hourglass,
  IceCreamCone,
  Leaf,
  Map as MapIcon,
  Moon,
  Nut,
  Orbit,
  Rocket,
  Sailboat,
  Shell,
  Shield,
  Snail,
  Snowflake,
  Sparkle,
  Sparkles,
  Star,
  Sun,
  Sword,
  Swords,
  Turtle,
  type LucideIcon,
} from "lucide-react";
import { MASCOTS, type MascotId } from "./mascots";

type Look = { icon?: LucideIcon; text?: string; color: string; glow: string; fill?: boolean; draw?: string; mascot?: MascotId; tag?: string };

const LOOKS: Record<string, Look> = {
  // card symbols
  r10: { text: "10", color: "#ff9d4d", glow: "#ff7a1a" },
  rj: { text: "J", color: "#6fe08f", glow: "#1fc760" },
  rq: { text: "Q", color: "#c79bff", glow: "#9a4dff" },
  rk: { text: "K", color: "#6fc4ff", glow: "#1f8fff" },
  ra: { text: "A", color: "#ff6b7d", glow: "#ff2847" },
  // Fruit Noir
  cherry: { icon: Cherry, color: "#ff5a6e", glow: "#ff2847", fill: true },
  lemon: { icon: Citrus, color: "#ffe066", glow: "#f5c400", fill: true },
  plum: { icon: Grape, color: "#c39bff", glow: "#8a4dff", fill: true },
  bell: { icon: Bell, color: "#ffd479", glow: "#e7a521", fill: true },
  bar: { text: "BAR", color: "#f6efe0", glow: "#c9a253" },
  seven: { text: "7", color: "#ff3d55", glow: "#ffcf5a" },
  // Perlentaucher
  fish: { icon: Fish, color: "#ffa25c", glow: "#ff7a1a", fill: true },
  shell: { icon: Shell, color: "#ffb3cf", glow: "#ff6fa5" },
  anchor: { icon: Anchor, color: "#cfe3ee", glow: "#7fb4cc" },
  turtle: { icon: Turtle, color: "#7ff0b0", glow: "#1fc77a", fill: true },
  ship: { icon: Sailboat, color: "#e9f6ff", glow: "#5cb8ff", fill: true },
  pearl: { draw: "pearl", color: "#ffffff", glow: "#b9f3ff", tag: "WILD" },
  compass: { icon: Compass, color: "#ffd66b", glow: "#ffb300", tag: "BONUS" },
  // Sternenfall
  spark: { icon: Sparkle, color: "#7df2ff", glow: "#00d5ff", fill: true },
  flake: { icon: Snowflake, color: "#bcd7ff", glow: "#6f9dff" },
  moon: { icon: Moon, color: "#fff1b8", glow: "#ffd84d", fill: true },
  planet: { icon: Orbit, color: "#ffb27a", glow: "#ff7b2e" },
  star: { icon: Star, color: "#ffe27a", glow: "#ffc400", fill: true },
  sun: { icon: Sun, color: "#ffc35c", glow: "#ff8f00", fill: true },
  comet: { icon: Rocket, color: "#ff8fa3", glow: "#ff3d64", fill: true },
  crystal: { icon: Gem, color: "#f59bff", glow: "#d42cff", fill: true },
  shoot: { icon: Sparkles, color: "#fff6c2", glow: "#ffd84d", fill: true, tag: "BONUS" },
  // Kapitän Kater
  swords: { icon: Swords, color: "#e4ecf5", glow: "#8fb8ff" },
  coins: { icon: Coins, color: "#ffd66b", glow: "#ffb300", fill: true },
  cat: { mascot: "kater", color: "#f08a2c", glow: "#ffb35c", tag: "WILD" },
  map: { icon: MapIcon, color: "#f3dca5", glow: "#e0a94a", fill: true, tag: "BONUS" },
  // Honigbär
  berry: { icon: Cherry, color: "#ff6f9a", glow: "#ff2f6e", fill: true },
  flower: { icon: Flower, color: "#ffb3e6", glow: "#ff5cc8", fill: true },
  clover: { icon: Clover, color: "#8ff58f", glow: "#2fd12f", fill: true },
  leaf: { icon: Leaf, color: "#c8f56f", glow: "#8fd11f", fill: true },
  apple: { icon: Apple, color: "#ff6b5c", glow: "#ff2f1f", fill: true },
  nut: { icon: Nut, color: "#e0a46a", glow: "#c06a1f", fill: true },
  salmon: { icon: Fish, color: "#ff9a7a", glow: "#ff5c3a", fill: true },
  amber: { icon: Gem, color: "#ffb347", glow: "#ff8a00", fill: true },
  honey: { draw: "honey", color: "#ffc93c", glow: "#ffae00" },
  hive: { draw: "hive", color: "#ffd66b", glow: "#ffb300", tag: "BONUS" },
  // Pinguin Polo
  pfish: { icon: Fish, color: "#8fd3ff", glow: "#2fa8ff", fill: true },
  icecream: { icon: IceCreamCone, color: "#ffb3d9", glow: "#ff6fb5", fill: true },
  gift: { icon: Gift, color: "#ff6b7d", glow: "#ff2f4b", fill: true },
  penguin: { mascot: "pinguin", color: "#fff", glow: "#7fd0ff", tag: "WILD" },
  igloo: { draw: "igloo", color: "#e8f6ff", glow: "#8fd3ff", tag: "BONUS" },
  // Drachenhort
  flame: { icon: Flame, color: "#ff8a4d", glow: "#ff4d00", fill: true },
  shield: { icon: Shield, color: "#9fc4ff", glow: "#3f7fff", fill: true },
  sword: { icon: Sword, color: "#e4ecf5", glow: "#8fb8ff" },
  crown: { icon: Crown, color: "#ffd66b", glow: "#ffb300", fill: true },
  dragon: { mascot: "drache", color: "#3fbf8a", glow: "#6fffbf", tag: "WILD" },
  egg: { icon: Egg, color: "#d8b4ff", glow: "#a45cff", fill: true, tag: "BONUS" },
  // Eulenzauber
  feather: { icon: Feather, color: "#9fe8ff", glow: "#2fc4ff", fill: true },
  hourglass: { icon: Hourglass, color: "#ffd88a", glow: "#e0a020", fill: true },
  potion: { icon: FlaskConical, color: "#b98cff", glow: "#8a3dff", fill: true },
  book: { icon: BookOpen, color: "#ff9f7a", glow: "#ff5c2f", fill: true },
  owl: { mascot: "eule", color: "#e6c9a0", glow: "#ffd84d", tag: "WILD" },
  orb: { draw: "orb", color: "#c9b6ff", glow: "#8a6dff", tag: "BONUS" },
  // Glücksfrosch
  snail: { icon: Snail, color: "#ffc27a", glow: "#ff8f1f", fill: true },
  bug: { icon: Bug, color: "#7fe0ff", glow: "#1fb4ff", fill: true },
  pondfish: { icon: Fish, color: "#ffd25c", glow: "#ffae00", fill: true },
  lily: { icon: Flower2, color: "#ffb3d9", glow: "#ff5cb5", fill: true, tag: "BONUS" },
  coin: { draw: "coin", color: "#ffd25c", glow: "#ffae00" },
  frog: { mascot: "frosch", color: "#5cc84a", glow: "#a6ff6f", tag: "WILD" },
};

/** German number without trailing zeros: 0.5 -> "0,5" */
export const num = (v: number) => new Intl.NumberFormat("de-DE", { maximumFractionDigits: 2 }).format(v);

function Drawing({ kind, v }: { kind: string; v?: number }) {
  switch (kind) {
    case "pearl":
      return <span className="xs-pearl" />;
    case "honey":
      return (
        <svg viewBox="0 0 100 100" className="xs-draw">
          <path d="M22 38 Q18 90 50 92 Q82 90 78 38 Z" fill="#d9822b" stroke="#22152b" strokeWidth="5" strokeLinejoin="round" />
          <rect x="18" y="26" width="64" height="15" rx="7" fill="#b8651d" stroke="#22152b" strokeWidth="5" />
          <path d="M22 30 Q50 14 78 30 Q74 46 66 36 Q58 52 50 38 Q42 50 34 36 Q28 44 22 30 Z" fill="#ffc93c" stroke="#22152b" strokeWidth="4" strokeLinejoin="round" />
          {v !== undefined && <text x="50" y="76" textAnchor="middle" className="xs-draw-val">×{num(v)}</text>}
        </svg>
      );
    case "hive":
      return (
        <svg viewBox="0 0 100 100" className="xs-draw">
          <path d="M50 10 Q86 14 88 54 Q90 86 50 90 Q10 86 12 54 Q14 14 50 10 Z" fill="#f2b33d" stroke="#22152b" strokeWidth="5" />
          <path d="M16 36 H84 M12 56 H88 M16 76 H84" stroke="#b8651d" strokeWidth="5" fill="none" />
          <ellipse cx="50" cy="70" rx="10" ry="8" fill="#22152b" />
        </svg>
      );
    case "igloo":
      return (
        <svg viewBox="0 0 100 100" className="xs-draw">
          <path d="M8 82 Q8 22 50 20 Q92 22 92 82 Z" fill="#eef8ff" stroke="#22152b" strokeWidth="5" strokeLinejoin="round" />
          <path d="M14 62 H86 M10 44 H90 M30 22 V44 M70 22 V44 M50 44 V62 M28 62 V82 M72 62 V82" stroke="#9cc9e6" strokeWidth="4" fill="none" />
          <path d="M38 82 Q38 60 50 60 Q62 60 62 82 Z" fill="#2a4766" stroke="#22152b" strokeWidth="5" />
        </svg>
      );
    case "orb":
      return (
        <svg viewBox="0 0 100 100" className="xs-draw">
          <path d="M26 92 L32 78 H68 L74 92 Z" fill="#8a5a3c" stroke="#22152b" strokeWidth="5" strokeLinejoin="round" />
          <circle cx="50" cy="46" r="34" fill="#8a6dff" stroke="#22152b" strokeWidth="5" />
          <circle cx="50" cy="46" r="24" fill="#c9b6ff" opacity="0.55" />
          <circle cx="38" cy="34" r="8" fill="#fff" opacity="0.85" />
        </svg>
      );
    case "coin":
      return (
        <svg viewBox="0 0 100 100" className="xs-draw">
          <circle cx="50" cy="50" r="40" fill="#f2c14e" stroke="#22152b" strokeWidth="5" />
          <circle cx="50" cy="50" r="30" fill="#ffd866" stroke="#c9961f" strokeWidth="3" />
          {v !== undefined ? (
            <text x="50" y="59" textAnchor="middle" className="xs-draw-val is-coin">{num(v)}×</text>
          ) : (
            <text x="50" y="62" textAnchor="middle" className="xs-draw-val is-coin">★</text>
          )}
        </svg>
      );
    default:
      return null;
  }
}

export function SymbolArt({ id, v, label }: { id: string; v?: number; label?: string }) {
  const look = LOOKS[id] ?? { color: "#fff", glow: "#fff" };
  const style = { "--sym": look.color, "--glow": look.glow } as React.CSSProperties;
  let art: React.ReactNode;
  if (look.mascot) {
    const Mascot = MASCOTS[look.mascot];
    art = <span className="xs-mascot-head"><Mascot head /></span>;
  } else if (look.draw) art = <Drawing kind={look.draw} v={v} />;
  else if (look.icon) {
    const Icon = look.icon;
    art = <Icon className="xs-icon" strokeWidth={1.7} fill={look.fill ? "color-mix(in srgb, currentColor 32%, transparent)" : "none"} />;
  } else art = <span className={`xs-text xs-text-${id} ${id.startsWith("r") && id.length <= 3 ? "xs-rank" : ""}`}>{look.text}</span>;
  return (
    <span className={`xs-sym xs-sym-${id}`} style={style} title={label}>
      {art}
      {look.tag && <span className={`xs-tag is-${look.tag.toLowerCase()}`}>{look.tag}</span>}
      {look.mascot && v !== undefined && <span className="xs-badge">×{num(v)}</span>}
    </span>
  );
}
