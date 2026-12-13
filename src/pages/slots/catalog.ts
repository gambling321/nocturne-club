// Every slot in the slot overview: the video slots from slotDefs plus Nocturne Reels.
import type { MascotId } from "./mascots";
import { SLOT_DEFS, type SlotDef } from "./slotDefs";

export type SlotTheme = "fruit" | "deep" | "stars" | "pirate" | "honey" | "ice" | "dragon" | "magic" | "pond" | "reels";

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
  def?: SlotDef;
};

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
};

export const SLOT_ENTRIES: SlotEntry[] = [
  ...SLOT_DEFS.map((def) => ({
    id: def.id,
    route: `/slots/${def.id}`,
    name: def.name,
    tagline: def.tagline,
    tags: def.tags,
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
  },
];

export const slotEntry = (id: string) => SLOT_ENTRIES.find((e) => e.id === id);
