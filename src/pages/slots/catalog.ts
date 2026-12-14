// Every slot in the slot overview: the video slots from slotDefs plus Nocturne Reels.
import type { MascotId } from "./mascots";
import { ALL_SLOT_DEFS } from "./moreSlots";
import type { SlotDef } from "./slotDefs";

export type SlotTheme =
  | "fruit" | "deep" | "stars" | "pirate" | "honey" | "ice" | "dragon" | "magic" | "pond" | "reels"
  | "candy" | "reef" | "halloween" | "mine" | "piggy" | "desert" | "night" | "haunted" | "circus" | "robot"
  | "viking" | "space" | "western" | "bamboo" | "disco" | "snow" | "neon" | "gems" | "tropic" | "savanna";

/** groups for the filter on the slot overview */
export type SlotGroup = "lines" | "field" | "bonus" | "classic";
export const GROUP_LABELS: Record<SlotGroup, string> = {
  lines: "Linien & Wege",
  field: "Cluster & Felder",
  bonus: "Respins, Rad & Buch",
  classic: "Klassiker",
};

export type SlotEntry = {
  id: string;
  route: string;
  name: string;
  tagline: string;
  tags: string[];
  theme: SlotTheme;
  mascot?: MascotId;
  /** symbol shown on the card when there is no mascot */
  cardSymbol?: string;
  group: SlotGroup;
  def?: SlotDef;
};

function groupOf(def: SlotDef): SlotGroup {
  const l = def.logic;
  if (l.cols === 3 && l.rows === 3) return "classic";
  if (l.hold || l.wheel || l.fs?.book) return "bonus";
  if (l.mode === "cluster" || l.mode === "anywhere") return "field";
  return "lines";
}

const LOOK: Record<string, { theme: SlotTheme; mascot?: MascotId; cardSymbol?: string }> = {
  "kapitaen-kater": { theme: "pirate", mascot: "kater" },
  honigbaer: { theme: "honey", mascot: "baer" },
  "pinguin-polo": { theme: "ice", mascot: "pinguin" },
  drachenhort: { theme: "dragon", mascot: "drache" },
  eulenzauber: { theme: "magic", mascot: "eule" },
  gluecksfrosch: { theme: "pond", mascot: "frosch" },
  sternenfall: { theme: "stars", cardSymbol: "star" },
  perlentaucher: { theme: "deep", cardSymbol: "turtle" },
  "fruit-noir": { theme: "fruit", cardSymbol: "seven" },
  zuckerwatte: { theme: "candy", cardSymbol: "zlolli" },
  krakenriff: { theme: "reef", mascot: "krake" },
  kuerbisnacht: { theme: "halloween", cardSymbol: "pumpkin" },
  goldgraeber: { theme: "mine", mascot: "maulwurf" },
  sparschwein: { theme: "piggy", mascot: "schwein" },
  "fuchs-ferdinand": { theme: "desert", mascot: "fuchs" },
  "fledermaus-frieda": { theme: "night", mascot: "fledermaus" },
  spukschloss: { theme: "haunted", mascot: "geist" },
  "zirkus-zappelino": { theme: "circus", mascot: "affe" },
  "robo-rolf": { theme: "robot", mascot: "roboter" },
  "hamster-harald": { theme: "viking", mascot: "hamster" },
  "astro-axolotl": { theme: "space", mascot: "axolotl" },
  "sheriff-kojote": { theme: "western", mascot: "kojote" },
  "panda-pao": { theme: "bamboo", mascot: "panda" },
  "disco-lama": { theme: "disco", mascot: "lama" },
  "yeti-yuki": { theme: "snow", mascot: "yeti" },
  "neon-sieben": { theme: "neon", cardSymbol: "n7" },
  "diamant-express": { theme: "gems", cardSymbol: "gdiamond" },
  "papagei-paula": { theme: "tropic", mascot: "papagei" },
  "loewe-leo": { theme: "savanna", mascot: "loewe" },
};

export const SLOT_ENTRIES: SlotEntry[] = [
  ...ALL_SLOT_DEFS.map((def) => ({
    id: def.id,
    route: `/slots/${def.id}`,
    name: def.name,
    tagline: def.tagline,
    tags: def.tags,
    group: groupOf(def),
    def,
    ...LOOK[def.id]!,
  })),
  {
    id: "nocturne-reels",
    route: "/slots/nocturne-reels",
    name: "Nocturne Reels",
    tagline: "Die goldene Standmaschine mit Hebel.",
    tags: ["3 Walzen", "1 Linie", "Klassisch"],
    theme: "reels",
    cardSymbol: "crown",
    group: "classic",
  },
];

export const slotEntry = (id: string) => SLOT_ENTRIES.find((e) => e.id === id);
