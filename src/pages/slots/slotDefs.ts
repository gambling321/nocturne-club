// The video slots: rules, payouts and texts. Looks (colours, mascots) live in catalog.tsx.
import { scaled, type SlotLogic, type SymDef } from "./machine";

export type SlotDef = {
  id: string;
  name: string;
  /** one line for the slot overview */
  tagline: string;
  tags: string[];
  eyebrow: string;
  description: string;
  rules: string[];
  /** shown when the free spins start */
  bonusText?: string;
  renderer: "reels" | "drop";
  logic: SlotLogic;
};

export const LINES_5X3 = [
  [1, 1, 1, 1, 1], [0, 0, 0, 0, 0], [2, 2, 2, 2, 2], [0, 1, 2, 1, 0], [2, 1, 0, 1, 2],
  [0, 0, 1, 2, 2], [2, 2, 1, 0, 0], [1, 0, 0, 0, 1], [1, 2, 2, 2, 1], [0, 1, 1, 1, 0],
];
export const LINES_5X4 = [
  [0, 0, 0, 0, 0], [1, 1, 1, 1, 1], [2, 2, 2, 2, 2], [3, 3, 3, 3, 3],
  [0, 1, 2, 1, 0], [1, 2, 3, 2, 1], [3, 2, 1, 2, 3], [2, 1, 0, 1, 2],
  [0, 1, 1, 1, 0], [1, 2, 2, 2, 1], [2, 3, 3, 3, 2], [3, 2, 2, 2, 3],
  [2, 1, 1, 1, 2], [1, 0, 0, 0, 1], [0, 0, 1, 0, 0], [3, 3, 2, 3, 3],
  [1, 1, 0, 1, 1], [2, 2, 3, 2, 2], [0, 1, 2, 3, 3], [3, 2, 1, 0, 0],
];

/** card symbols A K Q J 10 with pays for 3/4/5 on a line */
export function ranks(k: number, low: [number, number, number], high: [number, number, number]): SymDef[] {
  const p = (x: [number, number, number], f: number) => scaled(k, { 3: x[0] * f, 4: x[1] * f, 5: x[2] * f });
  return [
    { id: "r10", name: "Zehn", pays: p(low, 1) },
    { id: "rj", name: "Bube", pays: p(low, 1) },
    { id: "rq", name: "Dame", pays: p(low, 1.25) },
    { id: "rk", name: "König", pays: p(high, 1) },
    { id: "ra", name: "Ass", pays: p(high, 1.25) },
  ];
}
export const rankWeights = (w: number) => ({ r10: w, rj: w, rq: w, rk: w, ra: w });

/* -------------------------------------------------------------- */

const FRUIT: SlotDef = {
  id: "fruit-noir",
  name: "Fruit Noir",
  tagline: "Der Früchte-Klassiker mit der roten Sieben.",
  tags: ["3 Walzen", "5 Linien", "Klassisch"],
  eyebrow: "KLASSIK-SLOT · 5 LINIEN",
  description: "Kirschen, Glocken, BAR und die rote Sieben auf drei Walzen. Ohne Schnickschnack.",
  rules: [
    "Fünf feste Linien: oben, Mitte, unten und die zwei Schrägen.",
    "Drei gleiche Symbole auf einer Linie zahlen das Vielfache deines Einsatzes aus der Tabelle.",
    "Zwei Kirschen ganz links auf einer Linie zahlen 0,5×.",
    "Auf lange Sicht zahlt der Slot etwa 95 % zurück.",
  ],
  renderer: "reels",
  logic: {
    cols: 3,
    rows: 3,
    mode: "lines",
    lines: [[0, 0, 0], [1, 1, 1], [2, 2, 2], [0, 1, 2], [2, 1, 0]],
    symbols: [
      { id: "cherry", name: "Kirsche", pays: { 2: 0.5, 3: 2 } },
      { id: "lemon", name: "Zitrone", pays: { 3: 2.5 } },
      { id: "plum", name: "Traube", pays: { 3: 3 } },
      { id: "bell", name: "Glocke", pays: { 3: 10 } },
      { id: "bar", name: "Bar", pays: { 3: 25 } },
      { id: "seven", name: "Sieben", pays: { 3: 100 } },
    ],
    weights: { cherry: 30, lemon: 26, plum: 22, bell: 12, bar: 7, seven: 3 },
  },
};

const K_DEEP = 0.82;
const DEEP: SlotDef = {
  id: "perlentaucher",
  name: "Perlentaucher",
  tagline: "Fünf Walzen unter Wasser, Freispiele mit dreifachem Gewinn.",
  tags: ["10 Linien", "Joker", "Freispiele ×3"],
  eyebrow: "VIDEO-SLOT · 10 LINIEN",
  description: "Die Perle hilft bei Linien, drei Kompasse öffnen die Freispiele. Dort zählt jeder Gewinn dreifach.",
  rules: [
    "Zehn feste Linien. Gewinne zählen von der linken Walze aus, ab drei gleichen Symbolen.",
    "Die Perle ist ein Joker und ersetzt jedes Symbol außer dem Kompass. Sie landet auf den Walzen 2 bis 4.",
    "Drei oder mehr Kompasse irgendwo zahlen sofort und starten 8, 10 oder 12 Freispiele.",
    "In den Freispielen wird jeder Gewinn mit 3 multipliziert. Neue Kompasse bringen weitere Freispiele.",
    "Auf lange Sicht zahlt der Slot etwa 95 % zurück.",
  ],
  bonusText: "Jeder Gewinn zählt dreifach.",
  renderer: "reels",
  logic: {
    cols: 5,
    rows: 3,
    mode: "lines",
    lines: LINES_5X3,
    symbols: [
      { id: "fish", name: "Fisch", pays: scaled(K_DEEP, { 3: 0.5, 4: 1.5, 5: 5 }) },
      { id: "shell", name: "Muschel", pays: scaled(K_DEEP, { 3: 0.5, 4: 1.5, 5: 5 }) },
      { id: "anchor", name: "Anker", pays: scaled(K_DEEP, { 3: 0.8, 4: 2.5, 5: 8 }) },
      { id: "turtle", name: "Schildkröte", pays: scaled(K_DEEP, { 3: 1.5, 4: 5, 5: 20 }) },
      { id: "ship", name: "Segelschiff", pays: scaled(K_DEEP, { 3: 2.5, 4: 10, 5: 50 }) },
      { id: "pearl", name: "Perle", role: "wild", pays: scaled(K_DEEP, { 3: 5, 4: 20, 5: 100 }) },
      { id: "compass", name: "Kompass", role: "scatter" },
    ],
    weights: { fish: 30, shell: 30, anchor: 22, turtle: 12, ship: 7, pearl: [0, 4, 4, 4, 0], compass: 4 },
    scatterPays: { 3: 1, 4: 5, 5: 25 },
    scatterTrigger: { 3: 8, 4: 10, 5: 12 },
    fs: { multiplier: 3 },
  },
};

const K_STAR = 0.75;
const STAR: SlotDef = {
  id: "sternenfall",
  name: "Sternenfall",
  tagline: "Acht Gleiche irgendwo, Sterne fallen nach – der Multiplikator wächst.",
  tags: ["6×5 Feld", "Kaskaden", "Wachsender Multiplikator"],
  eyebrow: "6×5 FELD · NACHFALLENDE STERNE",
  description: "Keine Linien: acht gleiche Symbole irgendwo reichen. In den Freispielen wächst der Multiplikator mit jedem Treffer.",
  rules: [
    "Liegen 8 oder mehr gleiche Symbole irgendwo auf dem Feld, gewinnst du nach der Tabelle.",
    "Gewinnsymbole verschwinden, neue fallen von oben nach. Ein Dreh kann mehrmals gewinnen.",
    "4 oder mehr Sternschnuppen starten 10, 12 oder 15 Freispiele.",
    "In den Freispielen startet der Multiplikator bei ×1 und steigt nach jedem Treffer um 1. Er bleibt bis zum Ende der Freispiele.",
    "Auf lange Sicht zahlt der Slot etwa 95 % zurück.",
  ],
  bonusText: "Der Multiplikator steigt mit jedem Treffer und bleibt bis zum Schluss.",
  renderer: "drop",
  logic: {
    cols: 6,
    rows: 5,
    mode: "anywhere",
    cascade: true,
    symbols: [
      { id: "spark", name: "Funke", pays: scaled(K_STAR, { 8: 0.35, 10: 1, 12: 2.5 }) },
      { id: "flake", name: "Eisstern", pays: scaled(K_STAR, { 8: 0.5, 10: 1.1, 12: 5 }) },
      { id: "moon", name: "Mond", pays: scaled(K_STAR, { 8: 0.6, 10: 1.25, 12: 6 }) },
      { id: "planet", name: "Planet", pays: scaled(K_STAR, { 8: 1, 10: 1.5, 12: 10 }) },
      { id: "star", name: "Stern", pays: scaled(K_STAR, { 8: 1.25, 10: 2, 12: 12.5 }) },
      { id: "sun", name: "Sonne", pays: scaled(K_STAR, { 8: 2, 10: 3, 12: 15 }) },
      { id: "comet", name: "Rakete", pays: scaled(K_STAR, { 8: 2.5, 10: 6, 12: 20 }) },
      { id: "crystal", name: "Kristall", pays: scaled(K_STAR, { 8: 12.5, 10: 30, 12: 60 }) },
      { id: "shoot", name: "Sternschnuppe", role: "scatter" },
    ],
    weights: { spark: 40, flake: 36, moon: 32, planet: 28, star: 24, sun: 18, comet: 14, crystal: 8, shoot: 4 },
    scatterPays: { 4: 2, 5: 5, 6: 20 },
    scatterTrigger: { 4: 10, 5: 12, 6: 15 },
    fs: { progressive: 1 },
  },
};

const K_CAT = 5;
const CAT: SlotDef = {
  id: "kapitaen-kater",
  name: "Kapitän Kater",
  tagline: "Der Kater ist Joker – mit ×2 bis ×10 Multiplikator.",
  tags: ["10 Linien", "Multiplikator-Joker", "Freispiele"],
  eyebrow: "PIRATEN-SLOT · 10 LINIEN",
  description: "Kapitän Kater springt als Joker auf die Walzen und bringt jedes Mal einen Multiplikator mit.",
  rules: [
    "Zehn feste Linien, Gewinne von links ab drei gleichen Symbolen.",
    "Der Kater ist ein Joker (Walzen 2 bis 5) und trägt einen Multiplikator von ×2 bis ×10. Mehrere Kater auf einer Linie werden zusammengezählt.",
    "Drei oder mehr Schatzkarten starten 10, 12 oder 15 Freispiele. Dort kommt der Kater viel öfter.",
    "Auf lange Sicht zahlt der Slot etwa 95 % zurück.",
  ],
  bonusText: "Der Kater kommt jetzt viel öfter – mit Multiplikator.",
  renderer: "reels",
  logic: {
    cols: 5,
    rows: 3,
    mode: "lines",
    lines: LINES_5X3,
    symbols: [
      ...ranks(K_CAT, [0.2, 0.5, 1.5], [0.3, 0.75, 2]),
      { id: "fish", name: "Fisch", pays: scaled(K_CAT, { 3: 0.6, 4: 2, 5: 6 }) },
      { id: "anchor", name: "Anker", pays: scaled(K_CAT, { 3: 0.8, 4: 2.5, 5: 8 }) },
      { id: "swords", name: "Säbel", pays: scaled(K_CAT, { 3: 1, 4: 4, 5: 12 }) },
      { id: "coins", name: "Dublonen", pays: scaled(K_CAT, { 3: 2, 4: 6, 5: 20 }) },
      { id: "cat", name: "Kapitän Kater", role: "wild", pays: scaled(K_CAT, { 3: 2, 4: 6, 5: 25 }) },
      { id: "map", name: "Schatzkarte", role: "scatter" },
    ],
    weights: { ...rankWeights(30), fish: 10, anchor: 9, swords: 7, coins: 5, cat: [0, 4, 4, 4, 4], map: 5 },
    fsWeights: { ...rankWeights(30), fish: 10, anchor: 9, swords: 7, coins: 5, cat: [0, 9, 9, 9, 9], map: 5 },
    wildValues: [{ value: 2, weight: 60 }, { value: 3, weight: 25 }, { value: 5, weight: 12 }, { value: 10, weight: 3 }],
    scatterPays: { 3: 1, 4: 3, 5: 10 },
    scatterTrigger: { 3: 10, 4: 12, 5: 15 },
  },
};

const K_BEAR = 1.38;
const BEAR: SlotDef = {
  id: "honigbaer",
  name: "Honigbär",
  tagline: "Honigtöpfe mit bis zu ×100, in den Freispielen zählen sie zusammen.",
  tags: ["6×5 Feld", "Kaskaden", "Multiplikator bis ×100"],
  eyebrow: "6×5 FELD · HONIGTÖPFE",
  description: "Acht Gleiche irgendwo gewinnen. Honigtöpfe multiplizieren den Gewinn – in den Freispielen sammeln sie sich an.",
  rules: [
    "Liegen 8 oder mehr gleiche Symbole irgendwo, gewinnst du. Gewinner verschwinden, neue fallen nach.",
    "Ein Honigtopf trägt ×2 bis ×100. Hat der Dreh gewonnen, werden alle Töpfe zusammengezählt und der Gewinn damit multipliziert.",
    "4 oder mehr Bienenkörbe starten 10, 12 oder 15 Freispiele.",
    "In den Freispielen werden die Honigtöpfe aufgehoben: Ihr Wert zählt zusammen und gilt für jeden weiteren Gewinn.",
    "Auf lange Sicht zahlt der Slot etwa 95 % zurück.",
  ],
  bonusText: "Honigtöpfe werden gesammelt und gelten für alle weiteren Gewinne.",
  renderer: "drop",
  logic: {
    cols: 6,
    rows: 5,
    mode: "anywhere",
    cascade: true,
    symbols: [
      { id: "berry", name: "Beeren", pays: scaled(K_BEAR, { 8: 0.2, 10: 0.6, 12: 1.5 }) },
      { id: "flower", name: "Blume", pays: scaled(K_BEAR, { 8: 0.25, 10: 0.75, 12: 2 }) },
      { id: "clover", name: "Klee", pays: scaled(K_BEAR, { 8: 0.4, 10: 0.9, 12: 4 }) },
      { id: "leaf", name: "Blatt", pays: scaled(K_BEAR, { 8: 0.5, 10: 1, 12: 5 }) },
      { id: "apple", name: "Apfel", pays: scaled(K_BEAR, { 8: 0.8, 10: 1.25, 12: 8 }) },
      { id: "nut", name: "Nuss", pays: scaled(K_BEAR, { 8: 1, 10: 1.5, 12: 10 }) },
      { id: "salmon", name: "Lachs", pays: scaled(K_BEAR, { 8: 1.5, 10: 2.5, 12: 12 }) },
      { id: "amber", name: "Bernstein", pays: scaled(K_BEAR, { 8: 8, 10: 20, 12: 50 }) },
      { id: "honey", name: "Honigtopf", role: "multi" },
      { id: "hive", name: "Bienenkorb", role: "scatter" },
    ],
    weights: { berry: 46, flower: 44, clover: 40, leaf: 36, apple: 30, nut: 26, salmon: 18, amber: 8, honey: 1, hive: 5 },
    fsWeights: { berry: 46, flower: 44, clover: 40, leaf: 36, apple: 30, nut: 26, salmon: 18, amber: 8, honey: 1, hive: 5 },
    multiValues: [
      { value: 2, weight: 600 }, { value: 3, weight: 250 }, { value: 5, weight: 100 }, { value: 10, weight: 40 },
      { value: 25, weight: 8 }, { value: 50, weight: 2 }, { value: 100, weight: 1 },
    ],
    scatterPays: { 4: 2, 5: 5, 6: 20 },
    scatterTrigger: { 4: 10, 5: 12, 6: 15 },
    fs: { multiAdd: true },
  },
};

const K_PENGUIN = 4.05;
const PENGUIN: SlotDef = {
  id: "pinguin-polo",
  name: "Pinguin Polo",
  tagline: "243 Wege, Lawinen und ein Multiplikator bis ×15.",
  tags: ["243 Wege", "Lawinen", "Multiplikator bis ×15"],
  eyebrow: "243 WEGE · LAWINEN",
  description: "Keine Linien: gleiche Symbole auf nebeneinander liegenden Walzen gewinnen. Jede Lawine erhöht den Multiplikator.",
  rules: [
    "Gleiche Symbole auf mindestens drei Walzen nebeneinander (ab links) gewinnen – egal in welcher Reihe.",
    "Gewinner zerspringen, neue Symbole rutschen nach. Der Multiplikator steigt pro Lawine: ×1, ×2, ×3, ×5.",
    "Polo ist ein Joker auf den Walzen 2 bis 4.",
    "Drei oder mehr Iglus starten 10, 12 oder 15 Freispiele. Dort steigt der Multiplikator: ×3, ×6, ×9, ×15.",
    "Auf lange Sicht zahlt der Slot etwa 95 % zurück.",
  ],
  bonusText: "Lawinen-Multiplikator jetzt ×3, ×6, ×9 und ×15.",
  renderer: "drop",
  logic: {
    cols: 5,
    rows: 3,
    mode: "ways",
    cascade: true,
    ladder: [1, 2, 3, 5],
    symbols: [
      { id: "r10", name: "Zehn", pays: scaled(K_PENGUIN, { 3: 0.05, 4: 0.1, 5: 0.25 }) },
      { id: "rj", name: "Bube", pays: scaled(K_PENGUIN, { 3: 0.05, 4: 0.1, 5: 0.25 }) },
      { id: "rq", name: "Dame", pays: scaled(K_PENGUIN, { 3: 0.05, 4: 0.12, 5: 0.3 }) },
      { id: "rk", name: "König", pays: scaled(K_PENGUIN, { 3: 0.08, 4: 0.15, 5: 0.4 }) },
      { id: "ra", name: "Ass", pays: scaled(K_PENGUIN, { 3: 0.08, 4: 0.2, 5: 0.5 }) },
      { id: "pfish", name: "Fisch", pays: scaled(K_PENGUIN, { 3: 0.15, 4: 0.4, 5: 1 }) },
      { id: "flake", name: "Schneeflocke", pays: scaled(K_PENGUIN, { 3: 0.2, 4: 0.5, 5: 1.5 }) },
      { id: "icecream", name: "Eis", pays: scaled(K_PENGUIN, { 3: 0.25, 4: 0.75, 5: 2 }) },
      { id: "gift", name: "Geschenk", pays: scaled(K_PENGUIN, { 3: 0.4, 4: 1, 5: 3 }) },
      { id: "penguin", name: "Polo", role: "wild" },
      { id: "igloo", name: "Iglu", role: "scatter" },
    ],
    weights: { ...rankWeights(36), pfish: 20, flake: 16, icecream: 12, gift: 8, penguin: [0, 6, 6, 6, 0], igloo: 8 },
    scatterPays: { 3: 1, 4: 3, 5: 10 },
    scatterTrigger: { 3: 10, 4: 12, 5: 15 },
    fs: { ladder: [3, 6, 9, 15] },
  },
};

const K_DRAGON = 8.2;
const DRAGON: SlotDef = {
  id: "drachenhort",
  name: "Drachenhort",
  tagline: "20 Linien, in den Freispielen bleiben Drachen kleben.",
  tags: ["5×4 Walzen", "20 Linien", "Klebende Joker"],
  eyebrow: "VIDEO-SLOT · 20 LINIEN",
  description: "Ein kleiner Drache bewacht seinen Schatz. In den Freispielen bleibt jeder Drache bis zum Schluss liegen.",
  rules: [
    "20 feste Linien auf 5 Walzen mit je 4 Reihen. Gewinne von links ab drei gleichen Symbolen.",
    "Der Drache ist ein Joker auf den Walzen 2 bis 5.",
    "Drei oder mehr Dracheneier starten 8, 10 oder 12 Freispiele.",
    "In den Freispielen bleibt jeder Drache an seinem Platz liegen, bis die Freispiele vorbei sind.",
    "Auf lange Sicht zahlt der Slot etwa 95 % zurück.",
  ],
  bonusText: "Jeder Drache bleibt liegen, bis die Freispiele vorbei sind.",
  renderer: "reels",
  logic: {
    cols: 5,
    rows: 4,
    mode: "lines",
    lines: LINES_5X4,
    symbols: [
      ...ranks(K_DRAGON, [0.1, 0.25, 0.75], [0.15, 0.4, 1]),
      { id: "flame", name: "Flamme", pays: scaled(K_DRAGON, { 3: 0.3, 4: 1, 5: 3 }) },
      { id: "shield", name: "Schild", pays: scaled(K_DRAGON, { 3: 0.4, 4: 1.25, 5: 4 }) },
      { id: "sword", name: "Schwert", pays: scaled(K_DRAGON, { 3: 0.5, 4: 2, 5: 6 }) },
      { id: "crown", name: "Krone", pays: scaled(K_DRAGON, { 3: 1, 4: 3, 5: 10 }) },
      { id: "dragon", name: "Drache", role: "wild", pays: scaled(K_DRAGON, { 3: 1, 4: 4, 5: 15 }) },
      { id: "egg", name: "Drachenei", role: "scatter" },
    ],
    weights: { ...rankWeights(30), flame: 10, shield: 9, sword: 7, crown: 5, dragon: [0, 3, 3, 3, 3], egg: 4 },
    fsWeights: { ...rankWeights(30), flame: 10, shield: 9, sword: 7, crown: 5, dragon: [0, 5, 5, 5, 5], egg: 4 },
    scatterPays: { 3: 1, 4: 3, 5: 10 },
    scatterTrigger: { 3: 8, 4: 10, 5: 12 },
    fs: { stickyWilds: true },
  },
};

const K_OWL = 8.4;
const OWL: SlotDef = {
  id: "eulenzauber",
  name: "Eulenzauber",
  tagline: "In den Freispielen wächst die Eule über die ganze Walze.",
  tags: ["10 Linien", "Wachsende Joker", "Freispiele"],
  eyebrow: "VIDEO-SLOT · 10 LINIEN",
  description: "Die Zauber-Eule hilft als Joker. In den Freispielen dehnt sie sich über die ganze Walze aus.",
  rules: [
    "Zehn feste Linien, Gewinne von links ab drei gleichen Symbolen.",
    "Die Eule ist ein Joker auf den Walzen 2 bis 4.",
    "Drei oder mehr Kristallkugeln starten 10, 12 oder 15 Freispiele.",
    "In den Freispielen füllt jede Eule ihre ganze Walze aus.",
    "Auf lange Sicht zahlt der Slot etwa 95 % zurück.",
  ],
  bonusText: "Jede Eule füllt ihre ganze Walze aus.",
  renderer: "reels",
  logic: {
    cols: 5,
    rows: 3,
    mode: "lines",
    lines: LINES_5X3,
    symbols: [
      ...ranks(K_OWL, [0.2, 0.5, 1.5], [0.3, 0.75, 2]),
      { id: "feather", name: "Feder", pays: scaled(K_OWL, { 3: 0.6, 4: 2, 5: 6 }) },
      { id: "hourglass", name: "Sanduhr", pays: scaled(K_OWL, { 3: 0.8, 4: 2.5, 5: 8 }) },
      { id: "potion", name: "Zaubertrank", pays: scaled(K_OWL, { 3: 1, 4: 4, 5: 12 }) },
      { id: "book", name: "Zauberbuch", pays: scaled(K_OWL, { 3: 2, 4: 6, 5: 20 }) },
      { id: "owl", name: "Eule", role: "wild", pays: scaled(K_OWL, { 3: 2, 4: 6, 5: 25 }) },
      { id: "orb", name: "Kristallkugel", role: "scatter" },
    ],
    weights: { ...rankWeights(30), feather: 10, hourglass: 9, potion: 7, book: 5, owl: [0, 4, 4, 4, 0], orb: 5 },
    fsWeights: { ...rankWeights(30), feather: 10, hourglass: 9, potion: 7, book: 5, owl: [0, 6, 6, 6, 0], orb: 5 },
    scatterPays: { 3: 1, 4: 3, 5: 10 },
    scatterTrigger: { 3: 10, 4: 12, 5: 15 },
    fs: { expandWilds: true },
  },
};

const K_FROG = 8.6;
const FROG: SlotDef = {
  id: "gluecksfrosch",
  name: "Glücksfrosch",
  tagline: "In den Freispielen sammelt der Frosch alle Münzen ein.",
  tags: ["10 Linien", "Münzen sammeln", "Freispiele"],
  eyebrow: "VIDEO-SLOT · 10 LINIEN",
  description: "Goldmünzen mit Werten schwimmen auf dem Teich. In den Freispielen schnappt sich jeder Frosch alle Münzen.",
  rules: [
    "Zehn feste Linien, Gewinne von links ab drei gleichen Symbolen.",
    "Der Frosch ist ein Joker auf den Walzen 2 bis 5.",
    "Münzen tragen einen Wert von 0,2× bis 25× deines Einsatzes. Im normalen Spiel zählen sie nicht.",
    "Drei oder mehr Seerosen starten 10, 12 oder 15 Freispiele.",
    "In den Freispielen sammelt jeder Frosch die Werte aller Münzen auf dem Feld ein.",
    "Auf lange Sicht zahlt der Slot etwa 95 % zurück.",
  ],
  bonusText: "Jeder Frosch sammelt alle Münzen auf dem Feld ein.",
  renderer: "reels",
  logic: {
    cols: 5,
    rows: 3,
    mode: "lines",
    lines: LINES_5X3,
    symbols: [
      ...ranks(K_FROG, [0.2, 0.5, 1.5], [0.3, 0.75, 2]),
      { id: "snail", name: "Schnecke", pays: scaled(K_FROG, { 3: 0.6, 4: 2, 5: 6 }) },
      { id: "bug", name: "Käfer", pays: scaled(K_FROG, { 3: 0.8, 4: 2.5, 5: 8 }) },
      { id: "pondfish", name: "Goldfisch", pays: scaled(K_FROG, { 3: 1, 4: 4, 5: 12 }) },
      { id: "lily", name: "Seerose", role: "scatter" },
      { id: "coin", name: "Münze", role: "coin" },
      { id: "frog", name: "Glücksfrosch", role: "wild", pays: scaled(K_FROG, { 3: 2, 4: 6, 5: 25 }) },
    ],
    weights: { ...rankWeights(30), snail: 10, bug: 8, pondfish: 6, coin: 7, frog: [0, 4, 4, 4, 4], lily: 5 },
    fsWeights: { ...rankWeights(30), snail: 10, bug: 8, pondfish: 6, coin: 14, frog: [0, 6, 6, 6, 6], lily: 5 },
    coinValues: [
      { value: 0.2, weight: 30 }, { value: 0.5, weight: 30 }, { value: 1, weight: 20 }, { value: 2, weight: 10 },
      { value: 5, weight: 6 }, { value: 10, weight: 3 }, { value: 25, weight: 1 },
    ],
    scatterPays: { 3: 1, 4: 3, 5: 10 },
    scatterTrigger: { 3: 10, 4: 12, 5: 15 },
    fs: { collect: true },
  },
};

export const SLOT_DEFS: SlotDef[] = [CAT, BEAR, PENGUIN, DRAGON, OWL, FROG, STAR, DEEP, FRUIT];
export const slotDef = (id: string) => SLOT_DEFS.find((s) => s.id === id);
