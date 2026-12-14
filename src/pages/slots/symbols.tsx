// How each slot symbol looks: an icon, text or small drawing on a coloured tile.
import {
  Anchor,
  Apple,
  Atom,
  Axe,
  Banana,
  Banknote,
  BatteryFull,
  Bell,
  BellRing,
  Binoculars,
  Bird,
  Bone,
  BookOpen,
  Bug,
  CakeSlice,
  Candy,
  CandyCane,
  Castle,
  Cat,
  Cherry,
  Citrus,
  CloudMoon,
  CloudSnow,
  Clover,
  Coffee,
  Cog,
  Coins,
  Compass,
  Cookie,
  Cpu,
  Crown,
  Diamond,
  Disc3,
  Donut,
  Drum,
  Egg,
  Fan,
  Feather,
  Fish,
  Flame,
  FlaskConical,
  Flower,
  Flower2,
  Gem,
  Ghost,
  Gift,
  Grape,
  Hammer,
  HandCoins,
  Headphones,
  Heart,
  Hourglass,
  IceCreamCone,
  Key,
  Lamp,
  Leaf,
  Lollipop,
  Map as MapIcon,
  Mic,
  Moon,
  MountainSnow,
  Music,
  Nut,
  Orbit,
  PawPrint,
  Pickaxe,
  Popcorn,
  Rocket,
  Sailboat,
  Satellite,
  Scroll,
  Shell,
  Shield,
  Ship,
  Shovel,
  Skull,
  Snail,
  Snowflake,
  Sparkle,
  Sparkles,
  Sprout,
  Star,
  Sun,
  Sunset,
  Sword,
  Swords,
  Target,
  Telescope,
  Tent,
  Ticket,
  TrainFront,
  TreePalm,
  TreePine,
  Trees,
  Trophy,
  Turtle,
  Umbrella,
  Wallet,
  Waves,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { MASCOTS, type MascotId } from "./mascots";

type Look = { icon?: LucideIcon; text?: string; color: string; glow: string; fill?: boolean; draw?: string; mascot?: MascotId; tag?: string; badge?: boolean };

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
  // shared
  blank: { draw: "blank", color: "#fff", glow: "transparent" },
  // Zuckerwatte
  zheart: { icon: Heart, color: "#ff7fb0", glow: "#ff3d8a", fill: true },
  zbonbon: { icon: Candy, color: "#ffb15c", glow: "#ff8a1f", fill: true },
  zcane: { icon: CandyCane, color: "#ff6b7d", glow: "#ff2f4b" },
  zcookie: { icon: Cookie, color: "#e0a46a", glow: "#c06a1f", fill: true },
  zdonut: { icon: Donut, color: "#ff9fe0", glow: "#ff4fc8", fill: true },
  zcake: { icon: CakeSlice, color: "#fff0a0", glow: "#ffd23f", fill: true },
  zgem: { icon: Gem, color: "#7ff6ff", glow: "#00d5ff", fill: true },
  zlolli: { icon: Lollipop, color: "#ff8ff0", glow: "#d42cff", fill: true, tag: "BONUS" },
  // Krakenriff
  kshell: { icon: Shell, color: "#ffc3d9", glow: "#ff6fa5" },
  kfish: { icon: Fish, color: "#ffb35c", glow: "#ff7a1a", fill: true },
  kanchor: { icon: Anchor, color: "#cfe3ee", glow: "#7fb4cc" },
  kwave: { icon: Waves, color: "#7fe0ff", glow: "#1fb4ff" },
  kship: { icon: Ship, color: "#e9f6ff", glow: "#5cb8ff", fill: true },
  kgem: { icon: Gem, color: "#6ff0a0", glow: "#1fc760", fill: true },
  kcrown: { icon: Crown, color: "#ffd66b", glow: "#ffb300", fill: true },
  krake: { mascot: "krake", color: "#b46bff", glow: "#d9a6ff", tag: "WILD" },
  kpearl: { draw: "pearlmult", color: "#fff", glow: "#e0d0ff" },
  kchest: { draw: "chest", color: "#ffd66b", glow: "#ffb300", tag: "BONUS" },
  // Kürbisnacht
  hbone: { icon: Bone, color: "#f4ead8", glow: "#c9b48a", fill: true },
  hcandle: { icon: Flame, color: "#ffb35c", glow: "#ff7a1a", fill: true },
  hmoon: { icon: Moon, color: "#fff1b8", glow: "#ffd84d", fill: true },
  hcat: { icon: Cat, color: "#c9b6ff", glow: "#8a6dff", fill: true },
  hskull: { icon: Skull, color: "#e8f0ff", glow: "#9fc4ff", fill: true },
  hpot: { icon: FlaskConical, color: "#8ff58f", glow: "#2fd12f", fill: true },
  pumpkin: { draw: "pumpkin", color: "#ff9d2e", glow: "#ff7a00", tag: "BONUS" },
  // Goldgräber
  gshovel: { icon: Shovel, color: "#cfd8e0", glow: "#8fa4b8" },
  glamp: { icon: Lamp, color: "#ffe08a", glow: "#ffc400", fill: true },
  gpick: { icon: Pickaxe, color: "#e4ecf5", glow: "#8fb8ff" },
  ggem: { icon: Gem, color: "#9fe8ff", glow: "#2fc4ff", fill: true },
  maulwurf: { mascot: "maulwurf", color: "#a89aa9", glow: "#ffd23f", tag: "WILD" },
  nugget: { draw: "nugget", color: "#ffd25c", glow: "#ffae00" },
  // Sparschwein
  pnote: { icon: Banknote, color: "#8ff5a8", glow: "#2fd160", fill: true },
  pwallet: { icon: Wallet, color: "#e0a46a", glow: "#c06a1f", fill: true },
  pbag: { icon: HandCoins, color: "#ffd66b", glow: "#ffb300", fill: true },
  pcrown: { icon: Crown, color: "#ffd66b", glow: "#ffb300", fill: true },
  schwein: { mascot: "schwein", color: "#ff9fbf", glow: "#ffc7da", tag: "WILD" },
  pcoin: { draw: "coin", color: "#ffd25c", glow: "#ffae00" },
  phammer: { icon: Hammer, color: "#ffd66b", glow: "#ffb300", fill: true, badge: true },
  // Fuchs Ferdinand
  fscroll: { icon: Scroll, color: "#f3dca5", glow: "#e0a94a", fill: true },
  fbino: { icon: Binoculars, color: "#cfe3ee", glow: "#7fb4cc", fill: true },
  fkey: { icon: Key, color: "#ffd66b", glow: "#ffb300", fill: true },
  ffox: { mascot: "fuchs", color: "#f07a2a", glow: "#ffb35c" },
  sunbook: { icon: BookOpen, color: "#ffd66b", glow: "#ff9d00", fill: true, tag: "WILD" },
  // Fledermaus Frieda
  nlamp: { icon: Lamp, color: "#ffe08a", glow: "#ffc400", fill: true },
  ncloud: { icon: CloudMoon, color: "#c9d8ff", glow: "#6f8dff", fill: true },
  ncastle: { icon: Castle, color: "#d8c9ff", glow: "#8a6dff", fill: true },
  nbat: { mascot: "fledermaus", color: "#6b5a9a", glow: "#c9b6ff" },
  moonbook: { icon: BookOpen, color: "#d8c9ff", glow: "#a45cff", fill: true, tag: "WILD" },
  // Spukschloss
  skey: { icon: Key, color: "#cfe3ee", glow: "#7fb4cc", fill: true },
  sbell: { icon: BellRing, color: "#ffd479", glow: "#e7a521", fill: true },
  sskull: { icon: Skull, color: "#e8f0ff", glow: "#9fc4ff", fill: true },
  scastle: { icon: Castle, color: "#b9a6ff", glow: "#7a5cff", fill: true },
  geist: { mascot: "geist", color: "#f4f2ff", glow: "#b597ff", tag: "WILD" },
  slamp: { icon: Lamp, color: "#ffe08a", glow: "#ffc400", fill: true, tag: "BONUS" },
  // Zirkus
  cticket: { icon: Ticket, color: "#ff8fa3", glow: "#ff3d64", fill: true },
  cpopcorn: { icon: Popcorn, color: "#fff0a0", glow: "#ffd23f", fill: true },
  cdrum: { icon: Drum, color: "#ff6b5c", glow: "#ff2f1f", fill: true },
  ctrophy: { icon: Trophy, color: "#ffd66b", glow: "#ffb300", fill: true },
  affe: { mascot: "affe", color: "#8a5a3c", glow: "#f2cfa0", tag: "WILD" },
  mbox: { draw: "mystery", color: "#c79bff", glow: "#9a4dff" },
  ctent: { icon: Tent, color: "#ff6b7d", glow: "#ff2f4b", fill: true, tag: "BONUS" },
  // Robo Rolf
  rcog: { icon: Cog, color: "#cfd8e0", glow: "#8fa4b8" },
  rbattery: { icon: BatteryFull, color: "#8ff58f", glow: "#2fd12f", fill: true },
  rchip: { icon: Cpu, color: "#7fe0ff", glow: "#1fb4ff", fill: true },
  rbolt: { icon: Zap, color: "#ffe066", glow: "#f5c400", fill: true },
  roboter: { mascot: "roboter", color: "#a9c8e8", glow: "#6ff0ff", tag: "WILD" },
  ratom: { icon: Atom, color: "#ff8ff0", glow: "#d42cff", tag: "BONUS" },
  // Hamster Harald
  vaxe: { icon: Axe, color: "#e4ecf5", glow: "#8fb8ff" },
  vshield: { icon: Shield, color: "#ff8a7a", glow: "#e2332b", fill: true },
  vhammer: { icon: Hammer, color: "#cfd8e0", glow: "#8fa4b8", fill: true },
  vship: { icon: Ship, color: "#e0a46a", glow: "#c06a1f", fill: true },
  hamster: { mascot: "hamster", color: "#e8a860", glow: "#ffd9a0", tag: "WILD" },
  vrune: { draw: "rune", color: "#7ff6ff", glow: "#00d5ff", tag: "BONUS" },
  // Astro Axolotl
  asat: { icon: Satellite, color: "#cfe3ee", glow: "#7fb4cc" },
  atele: { icon: Telescope, color: "#c9d8ff", glow: "#6f8dff" },
  aplanet: { icon: Orbit, color: "#ffb27a", glow: "#ff7b2e" },
  arocket: { icon: Rocket, color: "#ff8fa3", glow: "#ff3d64", fill: true },
  axolotl: { mascot: "axolotl", color: "#ffa3c4", glow: "#ff6fa5", tag: "WILD" },
  astar: { icon: Star, color: "#ffe27a", glow: "#ffc400", fill: true, tag: "BONUS" },
  // Sheriff Kojote
  wtarget: { icon: Target, color: "#ff6b5c", glow: "#ff2f1f" },
  wtrain: { icon: TrainFront, color: "#cfd8e0", glow: "#8fa4b8", fill: true },
  wbird: { icon: Bird, color: "#e0a46a", glow: "#c06a1f", fill: true },
  kojote: { mascot: "kojote", color: "#c9a26b", glow: "#ffd23f", tag: "WILD" },
  wbag: { draw: "moneybag", color: "#e0c08a", glow: "#ffb300" },
  wwanted: { icon: Scroll, color: "#f3dca5", glow: "#e0a94a", fill: true, tag: "BONUS" },
  // Panda Pao
  pbamboo: { icon: Sprout, color: "#8ff58f", glow: "#2fd12f", fill: true },
  pfan: { icon: Fan, color: "#ff8fa3", glow: "#ff3d64" },
  ptea: { icon: Coffee, color: "#e0c08a", glow: "#c08a3a", fill: true },
  plantern: { icon: Lamp, color: "#ff6b5c", glow: "#ff2f1f", fill: true },
  panda: { mascot: "panda", color: "#f8f8f8", glow: "#6fd36f", tag: "WILD" },
  pcookie: { icon: Cookie, color: "#ffd66b", glow: "#ffb300", fill: true, tag: "BONUS" },
  // Disco Lama
  dnote: { icon: Music, color: "#7fe0ff", glow: "#1fb4ff" },
  ddisc: { icon: Disc3, color: "#c79bff", glow: "#9a4dff" },
  dmic: { icon: Mic, color: "#ff8ff0", glow: "#d42cff" },
  dphones: { icon: Headphones, color: "#ffe066", glow: "#f5c400" },
  lama: { mascot: "lama", color: "#f4e6cc", glow: "#ff4fd8", tag: "WILD" },
  dball: { draw: "discoball", color: "#e8f0ff", glow: "#ff4fd8", tag: "BONUS" },
  // Yeti Yuki
  yflake: { icon: Snowflake, color: "#bcd7ff", glow: "#6f9dff" },
  ytree: { icon: TreePine, color: "#8ff5a8", glow: "#1fc760", fill: true },
  ycloud: { icon: CloudSnow, color: "#e8f0ff", glow: "#9fc4ff", fill: true },
  ymount: { icon: MountainSnow, color: "#c9d8ff", glow: "#6f8dff", fill: true },
  yeti: { mascot: "yeti", color: "#f2f6ff", glow: "#8fc4ff", tag: "WILD" },
  ycrystal: { icon: Gem, color: "#7ff6ff", glow: "#00d5ff", fill: true, tag: "BONUS" },
  // Neon 7
  ncherry: { icon: Cherry, color: "#ff5ad0", glow: "#ff00b4" },
  nlemon: { icon: Citrus, color: "#f5ff5a", glow: "#d4ff00" },
  nbell: { icon: Bell, color: "#5affe0", glow: "#00ffc8" },
  nstar: { icon: Star, color: "#ffd25a", glow: "#ffae00" },
  ndiamond: { icon: Diamond, color: "#5ad0ff", glow: "#00a8ff" },
  n7: { text: "7", color: "#ff3df0", glow: "#ff00e0" },
  // Diamant-Express
  gruby: { icon: Gem, color: "#ff6b7d", glow: "#ff2847", fill: true },
  gemerald: { icon: Gem, color: "#6ff0a0", glow: "#1fc760", fill: true },
  gsapphire: { icon: Gem, color: "#6fb4ff", glow: "#1f6fff", fill: true },
  gdiamond: { icon: Diamond, color: "#ffffff", glow: "#b9f3ff", fill: true, tag: "WILD", badge: true },
  // Papagei Paula
  tbanana: { icon: Banana, color: "#ffe066", glow: "#f5c400", fill: true },
  tumbrella: { icon: Umbrella, color: "#ff8fa3", glow: "#ff3d64", fill: true },
  tpalm: { icon: TreePalm, color: "#8ff58f", glow: "#2fd12f", fill: true },
  tsun: { icon: Sun, color: "#ffc35c", glow: "#ff8f00", fill: true },
  papagei: { mascot: "papagei", color: "#e8423a", glow: "#ffd23f", tag: "WILD" },
  twheel: { draw: "wheel", color: "#ffd66b", glow: "#ffb300", tag: "BONUS" },
  // Löwe Leo
  lprint: { icon: PawPrint, color: "#e0a46a", glow: "#c06a1f", fill: true },
  lbird: { icon: Bird, color: "#7fe0ff", glow: "#1fb4ff", fill: true },
  ldrum: { icon: Drum, color: "#ff8a5c", glow: "#ff5a1f", fill: true },
  ltree: { icon: Trees, color: "#a6f56f", glow: "#5cc81f", fill: true },
  loewe: { mascot: "loewe", color: "#f2b33d", glow: "#ffd23f", tag: "WILD" },
  lsun: { icon: Sunset, color: "#ffb35c", glow: "#ff7a1a", tag: "BONUS" },
};

/** German number without trailing zeros: 0.5 -> "0,5" */
export const num = (v: number) => new Intl.NumberFormat("de-DE", { maximumFractionDigits: 2 }).format(v);

/** value on a coin: tokens for the current bet when `unit` is given, else a multiple of the bet */
function coinText(v: number, unit?: number) {
  if (!unit) return `${num(v)}×`;
  const t = v * unit;
  return t >= 10000 ? `${num(Math.round(t / 1000))}k` : num(t >= 10 ? Math.round(t) : Math.round(t * 10) / 10);
}

function Drawing({ kind, v, unit }: { kind: string; v?: number; unit?: number }) {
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
            <text x="50" y="59" textAnchor="middle" className="xs-draw-val is-coin">{coinText(v, unit)}</text>
          ) : (
            <text x="50" y="62" textAnchor="middle" className="xs-draw-val is-coin">★</text>
          )}
        </svg>
      );
    case "blank":
      return <span className="xs-blank" />;
    case "pearlmult":
      return (
        <svg viewBox="0 0 100 100" className="xs-draw">
          <circle cx="50" cy="50" r="36" fill="#efe8ff" stroke="#22152b" strokeWidth="5" />
          <circle cx="50" cy="50" r="26" fill="#ffffff" opacity="0.6" />
          <circle cx="37" cy="36" r="9" fill="#fff" />
          {v !== undefined && <text x="50" y="62" textAnchor="middle" className="xs-draw-val">×{num(v)}</text>}
        </svg>
      );
    case "chest":
      return (
        <svg viewBox="0 0 100 100" className="xs-draw">
          <rect x="12" y="44" width="76" height="44" rx="6" fill="#a0622d" stroke="#22152b" strokeWidth="5" />
          <path d="M12 46 Q12 18 50 16 Q88 18 88 46 Z" fill="#c07a3a" stroke="#22152b" strokeWidth="5" strokeLinejoin="round" />
          <path d="M30 20 V88 M70 20 V88" stroke="#f2c14e" strokeWidth="6" />
          <rect x="42" y="40" width="16" height="20" rx="3" fill="#f2c14e" stroke="#22152b" strokeWidth="4" />
          <path d="M18 44 Q50 34 82 44" stroke="#ffe7a0" strokeWidth="4" fill="none" />
        </svg>
      );
    case "pumpkin":
      return (
        <svg viewBox="0 0 100 100" className="xs-draw">
          <path d="M50 14 Q52 6 60 6" stroke="#3a8a2a" strokeWidth="7" fill="none" strokeLinecap="round" />
          <ellipse cx="32" cy="56" rx="22" ry="32" fill="#e8761a" stroke="#22152b" strokeWidth="5" />
          <ellipse cx="68" cy="56" rx="22" ry="32" fill="#e8761a" stroke="#22152b" strokeWidth="5" />
          <ellipse cx="50" cy="56" rx="22" ry="34" fill="#ff9d2e" stroke="#22152b" strokeWidth="5" />
          <path d="M30 46 L40 40 L42 52 Z M70 46 L60 40 L58 52 Z" fill="#22152b" />
          <path d="M30 66 Q50 82 70 66 L64 70 L58 64 L52 72 L46 64 L40 72 L36 66 Z" fill="#22152b" />
        </svg>
      );
    case "nugget":
      return (
        <svg viewBox="0 0 100 100" className="xs-draw">
          <path d="M14 58 L22 30 L46 16 L74 22 L90 46 L84 76 L56 88 L26 82 Z" fill="#f2b33d" stroke="#22152b" strokeWidth="5" strokeLinejoin="round" />
          <path d="M28 36 L44 26 M66 30 L78 44" stroke="#fff3c0" strokeWidth="5" strokeLinecap="round" />
          {v !== undefined && <text x="52" y="64" textAnchor="middle" className="xs-draw-val is-coin">{coinText(v, unit)}</text>}
        </svg>
      );
    case "mystery":
      return (
        <svg viewBox="0 0 100 100" className="xs-draw">
          <rect x="14" y="20" width="72" height="68" rx="10" fill="#8a4dff" stroke="#22152b" strokeWidth="5" />
          <path d="M14 40 H86 M50 20 V88" stroke="#ffd23f" strokeWidth="7" />
          <circle cx="50" cy="56" r="20" fill="#fff6c2" stroke="#22152b" strokeWidth="4" />
          <text x="50" y="66" textAnchor="middle" className="xs-draw-val" style={{ fill: "#8a4dff", stroke: "none", fontSize: 30 }}>?</text>
        </svg>
      );
    case "discoball":
      return (
        <svg viewBox="0 0 100 100" className="xs-draw">
          <path d="M50 4 V14" stroke="#22152b" strokeWidth="4" />
          <circle cx="50" cy="54" r="38" fill="#c9d3e8" stroke="#22152b" strokeWidth="5" />
          <path d="M14 44 H86 M12 58 H88 M18 72 H82 M24 30 H76 M50 16 V92 M32 20 Q24 54 32 88 M68 20 Q76 54 68 88" stroke="#8a96b8" strokeWidth="3" fill="none" />
          <rect x="30" y="32" width="12" height="10" fill="#ff4fd8" />
          <rect x="56" y="58" width="12" height="10" fill="#6ff0ff" />
          <rect x="44" y="72" width="10" height="8" fill="#ffd23f" />
        </svg>
      );
    case "wheel":
      return (
        <svg viewBox="0 0 100 100" className="xs-draw">
          <circle cx="50" cy="50" r="40" fill="#fff" stroke="#22152b" strokeWidth="5" />
          {["#ff5a6e", "#ffd23f", "#3a9bff", "#2fb36b", "#b46bff", "#ff9d2e"].map((c, i) => {
            const a1 = (i / 6) * Math.PI * 2;
            const a2 = ((i + 1) / 6) * Math.PI * 2;
            return <path key={c} d={`M50 50 L${50 + Math.cos(a1) * 36} ${50 + Math.sin(a1) * 36} A36 36 0 0 1 ${50 + Math.cos(a2) * 36} ${50 + Math.sin(a2) * 36} Z`} fill={c} />;
          })}
          <circle cx="50" cy="50" r="9" fill="#ffd23f" stroke="#22152b" strokeWidth="4" />
          <path d="M42 4 L58 4 L50 18 Z" fill="#22152b" />
        </svg>
      );
    case "moneybag":
      return (
        <svg viewBox="0 0 100 100" className="xs-draw">
          <path d="M36 26 Q50 34 64 26 L58 14 Q50 18 42 14 Z" fill="#c9a26b" stroke="#22152b" strokeWidth="4" strokeLinejoin="round" />
          <path d="M38 28 Q12 50 16 74 Q20 92 50 92 Q80 92 84 74 Q88 50 62 28 Z" fill="#d9b77a" stroke="#22152b" strokeWidth="5" strokeLinejoin="round" />
          <path d="M38 30 H62" stroke="#8a5a3c" strokeWidth="5" />
          {v !== undefined ? (
            <text x="50" y="72" textAnchor="middle" className="xs-draw-val is-coin">{coinText(v, unit)}</text>
          ) : (
            <text x="50" y="74" textAnchor="middle" className="xs-draw-val is-coin">$</text>
          )}
        </svg>
      );
    case "rune":
      return (
        <svg viewBox="0 0 100 100" className="xs-draw">
          <path d="M26 88 Q14 50 30 16 Q50 8 70 16 Q86 50 74 88 Z" fill="#7a8a9a" stroke="#22152b" strokeWidth="5" strokeLinejoin="round" />
          <path d="M50 26 V76 M50 40 L64 30 M50 52 L36 42 M50 60 L64 70" stroke="#7ff6ff" strokeWidth="6" strokeLinecap="round" fill="none" />
        </svg>
      );
    default:
      return null;
  }
}

export function SymbolArt({ id, v, label, unit }: { id: string; v?: number; label?: string; unit?: number }) {
  const look = LOOKS[id] ?? { color: "#fff", glow: "#fff" };
  const style = { "--sym": look.color, "--glow": look.glow } as React.CSSProperties;
  let art: React.ReactNode;
  if (look.mascot) {
    const Mascot = MASCOTS[look.mascot];
    art = <span className="xs-mascot-head"><Mascot head /></span>;
  } else if (look.draw) art = <Drawing kind={look.draw} v={v} unit={unit} />;
  else if (look.icon) {
    const Icon = look.icon;
    art = <Icon className="xs-icon" strokeWidth={1.7} fill={look.fill ? "color-mix(in srgb, currentColor 32%, transparent)" : "none"} />;
  } else art = <span className={`xs-text xs-text-${id} ${/^r(10|[jqka])$/.test(id) ? "xs-rank" : ""}`}>{look.text}</span>;
  return (
    <span className={`xs-sym xs-sym-${id}`} style={style} title={label}>
      {art}
      {look.tag && <span className={`xs-tag is-${look.tag.toLowerCase()}`}>{look.tag}</span>}
      {(look.mascot || look.badge) && v !== undefined && v > 1 && <span className="xs-badge">×{num(v)}</span>}
    </span>
  );
}
