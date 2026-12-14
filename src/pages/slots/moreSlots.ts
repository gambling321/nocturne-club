// 20 more video slots with different mechanics. Every slot is built from a factor `k` that scales
// ALL pays (lines, scatters, coins, wheel, book), so the payout rate grows in a straight line with k
// and can be tuned with one simulation (see machine.test.ts).
import { scaled, type Weighted } from "./machine";
import { LINES_5X3, LINES_5X4, ranks, rankWeights, SLOT_DEFS, type SlotDef } from "./slotDefs";

type Pays = Record<number, number>;
const LONG_RUN = "Auf lange Sicht zahlt der Slot etwa 95 % zurück.";
const LINES_3X3 = [[0, 0, 0], [1, 1, 1], [2, 2, 2], [0, 1, 2], [2, 1, 0]];

/** values (coins, wheel) scaled by k */
const valuesK = (k: number, list: readonly (readonly [number, number])[]): Weighted<number> =>
  list.map(([value, weight]) => ({ value: Math.round(value * k * 100) / 100, weight }));
/** pay table built from one curve and a factor per symbol */
const curve = (k: number, keys: number[], base: number[], f: number): Pays =>
  scaled(k, Object.fromEntries(keys.map((key, i) => [key, base[i]! * f])));

/* ------------------------------------------------------------------ */
/* cluster slots                                                       */
/* ------------------------------------------------------------------ */

const CL7 = [5, 7, 9, 11, 13, 15];
const CL7_BASE = [0.1, 0.2, 0.4, 0.8, 2, 5];
const zucker = (k: number): SlotDef => ({
  id: "zuckerwatte",
  name: "Zuckerwatte",
  tagline: "7×7 Süßigkeiten – wo etwas platzt, entstehen Multiplikator-Felder.",
  tags: ["7×7 Feld", "Cluster", "Felder bis ×128"],
  eyebrow: "CLUSTER-SLOT · 7×7",
  description: "Fünf oder mehr gleiche Süßigkeiten, die sich berühren, gewinnen. Wo zweimal etwas platzt, entsteht ein Multiplikator-Feld.",
  rules: [
    "Gewinne gibt es für Gruppen ab 5 gleichen Symbolen, die sich waagerecht oder senkrecht berühren.",
    "Gewinner platzen, neue Süßigkeiten fallen nach. Ein Dreh kann mehrmals gewinnen.",
    "Wo ein Symbol platzt, wird das Feld markiert. Platzt dort noch eins, wird es zum ×2-Feld, danach verdoppelt es sich bis ×128.",
    "Liegt eine Gewinngruppe auf Multiplikator-Feldern, werden deren Werte zusammengezählt und der Gewinn damit multipliziert.",
    "3 oder mehr Lollis starten 10, 12 oder 15 Freispiele. Dort gibt es keine Gummiherzen, und die Felder bleiben bis zum Schluss.",
    LONG_RUN,
  ],
  bonusText: "Keine Gummiherzen mehr – und die Multiplikator-Felder bleiben bis zum Schluss.",
  renderer: "drop",
  logic: {
    cols: 7,
    rows: 7,
    mode: "cluster",
    cascade: true,
    spots: { max: 128 },
    symbols: [
      { id: "zheart", name: "Gummiherz", pays: curve(k, CL7, CL7_BASE, 1) },
      { id: "zbonbon", name: "Bonbon", pays: curve(k, CL7, CL7_BASE, 1.2) },
      { id: "zcane", name: "Zuckerstange", pays: curve(k, CL7, CL7_BASE, 1.5) },
      { id: "zcookie", name: "Keks", pays: curve(k, CL7, CL7_BASE, 2) },
      { id: "zdonut", name: "Donut", pays: curve(k, CL7, CL7_BASE, 2.5) },
      { id: "zcake", name: "Törtchen", pays: curve(k, CL7, CL7_BASE, 4) },
      { id: "zgem", name: "Zuckerkristall", pays: curve(k, CL7, CL7_BASE, 8) },
      { id: "zlolli", name: "Lolli", role: "scatter" },
    ],
    weights: { zheart: 200, zbonbon: 190, zcane: 175, zcookie: 160, zdonut: 140, zcake: 110, zgem: 70, zlolli: 7 },
    fsWeights: { zheart: 0, zbonbon: 190, zcane: 175, zcookie: 160, zdonut: 140, zcake: 110, zgem: 70, zlolli: 5 },
    scatterPays: scaled(k, { 3: 1, 4: 3, 5: 10 }),
    scatterTrigger: { 3: 10, 4: 12, 5: 15 },
    fs: { keepSpots: true },
  },
});

const CL6 = [5, 7, 9, 11, 13, 15];
const CL6_BASE = [0.15, 0.3, 0.6, 1.2, 3, 8];
const krake = (k: number): SlotDef => ({
  id: "krakenriff",
  name: "Krakenriff",
  tagline: "Cluster auf 6×6, Perlen-Multiplikatoren bis ×50.",
  tags: ["6×6 Feld", "Cluster", "Perlen bis ×50"],
  eyebrow: "CLUSTER-SLOT · 6×6",
  description: "Gruppen aus gleichen Meeresschätzen gewinnen. Die Krake hilft als Joker, Perlen multiplizieren den Gewinn.",
  rules: [
    "Gewinne gibt es für Gruppen ab 5 gleichen Symbolen, die sich waagerecht oder senkrecht berühren.",
    "Die Krake ist ein Joker und kann zu jeder Gruppe gehören.",
    "Gewinner verschwinden, neue Symbole fallen nach.",
    "Perlen tragen ×2 bis ×50. Hat der Dreh gewonnen, werden alle Perlen zusammengezählt und der Gewinn damit multipliziert.",
    "3 oder mehr Schatzkisten starten 10, 12 oder 15 Freispiele. Dort kommen mehr Perlen und Kraken – die Perlen sammeln sich und gelten für jeden weiteren Gewinn.",
    LONG_RUN,
  ],
  bonusText: "Perlen werden gesammelt und gelten für alle weiteren Gewinne.",
  renderer: "drop",
  logic: {
    cols: 6,
    rows: 6,
    mode: "cluster",
    cascade: true,
    symbols: [
      { id: "kshell", name: "Muschel", pays: curve(k, CL6, CL6_BASE, 1) },
      { id: "kfish", name: "Fisch", pays: curve(k, CL6, CL6_BASE, 1.2) },
      { id: "kanchor", name: "Anker", pays: curve(k, CL6, CL6_BASE, 1.5) },
      { id: "kwave", name: "Welle", pays: curve(k, CL6, CL6_BASE, 2) },
      { id: "kship", name: "Schiff", pays: curve(k, CL6, CL6_BASE, 3) },
      { id: "kgem", name: "Smaragd", pays: curve(k, CL6, CL6_BASE, 5) },
      { id: "kcrown", name: "Krone", pays: curve(k, CL6, CL6_BASE, 10) },
      { id: "krake", name: "Krake", role: "wild" },
      { id: "kpearl", name: "Perle", role: "multi" },
      { id: "kchest", name: "Schatzkiste", role: "scatter" },
    ],
    weights: { kshell: 200, kfish: 185, kanchor: 170, kwave: 150, kship: 120, kgem: 85, kcrown: 50, krake: 12, kpearl: 6, kchest: 8 },
    fsWeights: { kshell: 200, kfish: 185, kanchor: 170, kwave: 150, kship: 120, kgem: 85, kcrown: 50, krake: 20, kpearl: 30, kchest: 6 },
    multiValues: [
      { value: 2, weight: 500 }, { value: 3, weight: 250 }, { value: 5, weight: 120 }, { value: 10, weight: 40 },
      { value: 25, weight: 6 }, { value: 50, weight: 2 },
    ],
    scatterPays: scaled(k, { 3: 1, 4: 3, 5: 10 }),
    scatterTrigger: { 3: 10, 4: 12, 5: 15 },
    fs: { multiAdd: true },
  },
});

const CL5 = [4, 5, 6, 8, 10, 12];
const CL5_BASE = [0.1, 0.2, 0.4, 1, 2.5, 6];
const kuerbis = (k: number): SlotDef => ({
  id: "kuerbisnacht",
  name: "Kürbisnacht",
  tagline: "Gruselige Cluster auf 5×5 – in den Freispielen wächst der Multiplikator.",
  tags: ["5×5 Feld", "Cluster", "Wachsender Multiplikator"],
  eyebrow: "CLUSTER-SLOT · 5×5",
  description: "Schon 4 gleiche Symbole, die sich berühren, gewinnen. In den Freispielen steigt der Multiplikator mit jedem Treffer.",
  rules: [
    "Gewinne gibt es für Gruppen ab 4 gleichen Symbolen, die sich waagerecht oder senkrecht berühren.",
    "Gewinner verschwinden, neue Symbole fallen nach.",
    "3 oder mehr Kürbisse starten 10, 12 oder 15 Freispiele.",
    "In den Freispielen startet der Multiplikator bei ×1 und steigt nach jedem Treffer um 1 – bis die Freispiele vorbei sind.",
    LONG_RUN,
  ],
  bonusText: "Der Multiplikator steigt mit jedem Treffer.",
  renderer: "drop",
  logic: {
    cols: 5,
    rows: 5,
    mode: "cluster",
    cascade: true,
    symbols: [
      { id: "hbone", name: "Knochen", pays: curve(k, CL5, CL5_BASE, 1) },
      { id: "hcandle", name: "Kerze", pays: curve(k, CL5, CL5_BASE, 1.3) },
      { id: "hmoon", name: "Mond", pays: curve(k, CL5, CL5_BASE, 1.7) },
      { id: "hcat", name: "Schwarze Katze", pays: curve(k, CL5, CL5_BASE, 2.5) },
      { id: "hskull", name: "Totenkopf", pays: curve(k, CL5, CL5_BASE, 4) },
      { id: "hpot", name: "Hexentrank", pays: curve(k, CL5, CL5_BASE, 8) },
      { id: "pumpkin", name: "Kürbis", role: "scatter" },
    ],
    weights: { hbone: 200, hcandle: 185, hmoon: 165, hcat: 140, hskull: 105, hpot: 60, pumpkin: 12 },
    scatterPays: scaled(k, { 3: 1, 4: 3, 5: 10 }),
    scatterTrigger: { 3: 10, 4: 12, 5: 15 },
    fs: { progressive: 1 },
  },
});

/* ------------------------------------------------------------------ */
/* hold & win                                                          */
/* ------------------------------------------------------------------ */

const gold = (k: number): SlotDef => ({
  id: "goldgraeber",
  name: "Goldgräber Gustav",
  tagline: "6 Goldnuggets starten die Respins – Nuggets bleiben liegen.",
  tags: ["10 Linien", "Hold & Win", "Volles Feld: Extra-Preis"],
  eyebrow: "HOLD & WIN · 10 LINIEN",
  description: "Maulwurf Gustav gräbt nach Gold. Sechs Nuggets auf einmal starten den Goldrausch mit Respins.",
  rules: [
    "Zehn feste Linien, Gewinne von links ab drei gleichen Symbolen. Gustav ist ein Joker auf den Walzen 2 bis 5.",
    "Nuggets tragen einen Wert. Landen 6 oder mehr Nuggets auf einmal, startet der Goldrausch.",
    "Goldrausch: Die Nuggets bleiben liegen, nur die leeren Felder drehen sich. Du hast 3 Respins – jedes neue Nugget setzt sie wieder auf 3.",
    "Am Ende werden alle Nugget-Werte zusammengezählt. Ist das ganze Feld voll, gibt es einen Extra-Preis.",
    LONG_RUN,
  ],
  bonusText: "Nuggets bleiben liegen – jedes neue Nugget gibt wieder 3 Respins.",
  renderer: "reels",
  logic: {
    cols: 5,
    rows: 3,
    mode: "lines",
    lines: LINES_5X3,
    symbols: [
      ...ranks(k, [0.2, 0.5, 1.5], [0.3, 0.75, 2]),
      { id: "gshovel", name: "Schaufel", pays: scaled(k, { 3: 0.6, 4: 2, 5: 6 }) },
      { id: "glamp", name: "Grubenlampe", pays: scaled(k, { 3: 0.8, 4: 2.5, 5: 8 }) },
      { id: "gpick", name: "Spitzhacke", pays: scaled(k, { 3: 1, 4: 4, 5: 12 }) },
      { id: "ggem", name: "Diamant", pays: scaled(k, { 3: 2, 4: 6, 5: 20 }) },
      { id: "maulwurf", name: "Gustav", role: "wild", pays: scaled(k, { 3: 2, 4: 6, 5: 25 }) },
      { id: "nugget", name: "Nugget", role: "coin" },
      { id: "blank", name: "Leer", role: "blank" },
    ],
    weights: { ...rankWeights(30), gshovel: 10, glamp: 9, gpick: 7, ggem: 5, maulwurf: [0, 4, 4, 4, 4], nugget: 23 },
    coinValues: valuesK(k, [[0.5, 40], [1, 25], [2, 15], [3, 10], [5, 6], [10, 3], [25, 1]]),
    hold: { trigger: 6, respins: 3, weights: { blank: 92, nugget: 8 }, fullBonus: Math.round(100 * k * 100) / 100 },
  },
});

const schwein = (k: number): SlotDef => ({
  id: "sparschwein",
  name: "Sparschwein Sepp",
  tagline: "Hold & Win auf 5×4 – goldene Hämmer verdoppeln alles.",
  tags: ["20 Linien", "Hold & Win", "Hammer ×2"],
  eyebrow: "HOLD & WIN · 20 LINIEN",
  description: "Sepp spart Münzen. Sechs Münzen auf einmal starten die Respins – ein goldener Hammer verdoppelt am Ende alles.",
  rules: [
    "20 feste Linien auf 5 Walzen mit je 4 Reihen. Sepp ist ein Joker auf den Walzen 2 bis 5.",
    "Münzen tragen einen Wert. Landen 6 oder mehr Münzen auf einmal, starten die Respins.",
    "Respins: Münzen bleiben liegen, nur leere Felder drehen sich. 3 Respins – jede neue Münze setzt sie wieder auf 3.",
    "Nur in den Respins kann ein goldener Hammer landen: Er verdoppelt am Ende die Summe aller Münzen (zwei Hämmer = ×4).",
    "Ist das ganze Feld voll, gibt es einen Extra-Preis.",
    LONG_RUN,
  ],
  bonusText: "Münzen bleiben liegen. Ein goldener Hammer verdoppelt am Ende alles.",
  renderer: "reels",
  logic: {
    cols: 5,
    rows: 4,
    mode: "lines",
    lines: LINES_5X4,
    symbols: [
      ...ranks(k, [0.1, 0.25, 0.75], [0.15, 0.4, 1]),
      { id: "pnote", name: "Geldschein", pays: scaled(k, { 3: 0.3, 4: 1, 5: 3 }) },
      { id: "pwallet", name: "Geldbörse", pays: scaled(k, { 3: 0.4, 4: 1.25, 5: 4 }) },
      { id: "pbag", name: "Münzbeutel", pays: scaled(k, { 3: 0.5, 4: 2, 5: 6 }) },
      { id: "pcrown", name: "Krone", pays: scaled(k, { 3: 1, 4: 3, 5: 10 }) },
      { id: "schwein", name: "Sepp", role: "wild", pays: scaled(k, { 3: 1, 4: 4, 5: 15 }) },
      { id: "pcoin", name: "Münze", role: "coin" },
      { id: "phammer", name: "Goldener Hammer", role: "multi" },
      { id: "blank", name: "Leer", role: "blank" },
    ],
    weights: { ...rankWeights(30), pnote: 10, pwallet: 9, pbag: 7, pcrown: 5, schwein: [0, 3, 3, 3, 3], pcoin: 16 },
    coinValues: valuesK(k, [[0.5, 40], [1, 25], [2, 15], [3, 10], [5, 6], [10, 3], [25, 1]]),
    multiValues: [{ value: 2, weight: 1 }],
    hold: { trigger: 6, respins: 3, weights: { blank: 480, pcoin: 20, phammer: 2 }, fullBonus: Math.round(250 * k * 100) / 100 },
  },
});

/* ------------------------------------------------------------------ */
/* book slots                                                          */
/* ------------------------------------------------------------------ */

const bookPool = (premium: string[]): Weighted<string> => [
  { value: "r10", weight: 20 }, { value: "rj", weight: 20 }, { value: "rq", weight: 18 }, { value: "rk", weight: 16 }, { value: "ra", weight: 14 },
  ...premium.map((value, i) => ({ value, weight: [10, 8, 6, 4][i] ?? 3 })),
];

const fuchs = (k: number): SlotDef => ({
  id: "fuchs-ferdinand",
  name: "Fuchs Ferdinand",
  tagline: "Das Sonnenbuch wählt ein Symbol, das in den Freispielen ganze Walzen füllt.",
  tags: ["10 Linien", "Buch-Symbol", "Wachsendes Symbol"],
  eyebrow: "ABENTEUER-SLOT · 10 LINIEN",
  description: "Ferdinand erforscht die Wüste. Das Sonnenbuch ist Joker und Bonus zugleich – in den Freispielen wächst ein Sondersymbol.",
  rules: [
    "Zehn feste Linien, Gewinne von links ab drei gleichen Symbolen. Ferdinand und die Fundstücke zahlen schon ab zwei.",
    "Das Sonnenbuch ist Joker und Bonus zugleich: 3 oder mehr Bücher irgendwo zahlen und starten 10 Freispiele.",
    "Vor den Freispielen wird ein Sondersymbol gezogen. Liegt es auf genug Walzen, füllt es diese Walzen ganz aus und zahlt auf allen 10 Linien – auch wenn die Walzen nicht nebeneinander liegen.",
    "Neue Bücher in den Freispielen bringen 10 weitere Freispiele.",
    LONG_RUN,
  ],
  bonusText: "Dieses Symbol füllt ganze Walzen und zahlt auf allen Linien.",
  renderer: "reels",
  logic: {
    cols: 5,
    rows: 3,
    mode: "lines",
    lines: LINES_5X3,
    wildScatter: true,
    symbols: [
      ...ranks(k, [0.5, 1.25, 5], [0.75, 2.5, 7.5]),
      { id: "fscroll", name: "Schriftrolle", pays: scaled(k, { 2: 0.25, 3: 1.5, 4: 5, 5: 37.5 }) },
      { id: "fbino", name: "Fernglas", pays: scaled(k, { 2: 0.25, 3: 1.5, 4: 5, 5: 37.5 }) },
      { id: "fkey", name: "Goldschlüssel", pays: scaled(k, { 2: 0.5, 3: 4, 4: 20, 5: 100 }) },
      { id: "ffox", name: "Ferdinand", pays: scaled(k, { 2: 1, 3: 10, 4: 100, 5: 500 }) },
      { id: "sunbook", name: "Sonnenbuch", role: "wild" },
    ],
    weights: { ...rankWeights(30), fscroll: 10, fbino: 10, fkey: 6, ffox: 3, sunbook: 5 },
    scatterPays: scaled(k, { 3: 2, 4: 20, 5: 200 }),
    scatterTrigger: { 3: 10, 4: 10, 5: 10 },
    fs: { book: bookPool(["fscroll", "fbino", "fkey", "ffox"]) },
  },
});

const fledermaus = (k: number): SlotDef => ({
  id: "fledermaus-frieda",
  name: "Fledermaus Frieda",
  tagline: "Buch-Slot mit 4 Reihen und 20 Linien – das Mondbuch füllt ganze Walzen.",
  tags: ["5×4 Walzen", "20 Linien", "Buch-Symbol"],
  eyebrow: "NACHT-SLOT · 20 LINIEN",
  description: "Frieda fliegt um die Burg. Das Mondbuch ist Joker und Bonus – in den Freispielen wächst ein Sondersymbol über ganze Walzen.",
  rules: [
    "20 feste Linien auf 5 Walzen mit je 4 Reihen. Gewinne von links ab drei gleichen Symbolen, Frieda zahlt schon ab zwei.",
    "Das Mondbuch ist Joker und Bonus zugleich: 3 oder mehr Bücher irgendwo zahlen und starten 10 Freispiele.",
    "Vor den Freispielen wird ein Sondersymbol gezogen. Liegt es auf genug Walzen, füllt es diese ganz aus und zahlt auf allen 20 Linien.",
    "Neue Bücher in den Freispielen bringen 10 weitere Freispiele.",
    LONG_RUN,
  ],
  bonusText: "Dieses Symbol füllt ganze Walzen und zahlt auf allen 20 Linien.",
  renderer: "reels",
  logic: {
    cols: 5,
    rows: 4,
    mode: "lines",
    lines: LINES_5X4,
    wildScatter: true,
    symbols: [
      ...ranks(k, [0.25, 0.6, 2.5], [0.4, 1.25, 4]),
      { id: "nlamp", name: "Laterne", pays: scaled(k, { 3: 0.75, 4: 2.5, 5: 18 }) },
      { id: "ncloud", name: "Mondwolke", pays: scaled(k, { 3: 0.75, 4: 2.5, 5: 18 }) },
      { id: "ncastle", name: "Burg", pays: scaled(k, { 2: 0.25, 3: 2, 4: 10, 5: 50 }) },
      { id: "nbat", name: "Frieda", pays: scaled(k, { 2: 0.5, 3: 5, 4: 50, 5: 250 }) },
      { id: "moonbook", name: "Mondbuch", role: "wild" },
    ],
    weights: { ...rankWeights(30), nlamp: 10, ncloud: 10, ncastle: 6, nbat: 3, moonbook: 3 },
    scatterPays: scaled(k, { 3: 2, 4: 20, 5: 200 }),
    scatterTrigger: { 3: 10, 4: 10, 5: 10 },
    fs: { book: bookPool(["nlamp", "ncloud", "ncastle", "nbat"]) },
  },
});

/* ------------------------------------------------------------------ */
/* line slots with special jokers                                      */
/* ------------------------------------------------------------------ */

const geist = (k: number): SlotDef => ({
  id: "spukschloss",
  name: "Spukschloss",
  tagline: "In den Freispielen wandern die Geister jede Runde eine Walze nach links.",
  tags: ["10 Linien", "Wandernde Joker", "Joker ×2 / ×3"],
  eyebrow: "GRUSEL-SLOT · 10 LINIEN",
  description: "Geist Gerda spukt als Joker mit ×2 oder ×3. In den Freispielen bleibt sie und wandert Walze für Walze nach links.",
  rules: [
    "Zehn feste Linien, Gewinne von links ab drei gleichen Symbolen.",
    "Gerda ist ein Joker (Walzen 2 bis 5) mit ×2 oder ×3. Mehrere Geister auf einer Linie werden zusammengezählt.",
    "3 oder mehr Laternen starten 10, 12 oder 15 Freispiele.",
    "In den Freispielen bleibt jeder Geist liegen und rückt nach jedem Dreh eine Walze nach links, bis er vom Feld wandert.",
    LONG_RUN,
  ],
  bonusText: "Geister bleiben und wandern jede Runde eine Walze nach links.",
  renderer: "reels",
  logic: {
    cols: 5,
    rows: 3,
    mode: "lines",
    lines: LINES_5X3,
    symbols: [
      ...ranks(k, [0.2, 0.5, 1.5], [0.3, 0.75, 2]),
      { id: "skey", name: "Schlüssel", pays: scaled(k, { 3: 0.6, 4: 2, 5: 6 }) },
      { id: "sbell", name: "Glocke", pays: scaled(k, { 3: 0.8, 4: 2.5, 5: 8 }) },
      { id: "sskull", name: "Totenkopf", pays: scaled(k, { 3: 1, 4: 4, 5: 12 }) },
      { id: "scastle", name: "Schloss", pays: scaled(k, { 3: 2, 4: 6, 5: 20 }) },
      { id: "geist", name: "Gerda", role: "wild", pays: scaled(k, { 3: 2, 4: 6, 5: 25 }) },
      { id: "slamp", name: "Laterne", role: "scatter" },
    ],
    weights: { ...rankWeights(30), skey: 10, sbell: 9, sskull: 7, scastle: 5, geist: [0, 3, 3, 3, 3], slamp: 5 },
    fsWeights: { ...rankWeights(30), skey: 10, sbell: 9, sskull: 7, scastle: 5, geist: [0, 4, 4, 4, 5], slamp: 5 },
    wildValues: [{ value: 2, weight: 3 }, { value: 3, weight: 1 }],
    scatterPays: scaled(k, { 3: 1, 4: 3, 5: 10 }),
    scatterTrigger: { 3: 10, 4: 12, 5: 15 },
    fs: { walkingWilds: true },
  },
});

const zirkus = (k: number): SlotDef => ({
  id: "zirkus-zappelino",
  name: "Zirkus Zappelino",
  tagline: "Überraschungs-Kisten verwandeln sich alle in dasselbe Symbol.",
  tags: ["10 Linien", "Mystery-Kisten", "Freispiele ×3"],
  eyebrow: "ZIRKUS-SLOT · 10 LINIEN",
  description: "Affe Zappelino führt durch die Manege. Die Überraschungs-Kisten öffnen sich alle zum gleichen Symbol.",
  rules: [
    "Zehn feste Linien, Gewinne von links ab drei gleichen Symbolen. Zappelino ist ein Joker auf den Walzen 2 bis 5.",
    "Überraschungs-Kisten öffnen sich nach dem Dreh – alle verwandeln sich in dasselbe Symbol (auch in den Joker).",
    "3 oder mehr Zirkuszelte starten 10, 12 oder 15 Freispiele.",
    "In den Freispielen kommen viel mehr Kisten, und jeder Gewinn zählt dreifach.",
    LONG_RUN,
  ],
  bonusText: "Viel mehr Überraschungs-Kisten – und jeder Gewinn zählt dreifach.",
  renderer: "reels",
  logic: {
    cols: 5,
    rows: 3,
    mode: "lines",
    lines: LINES_5X3,
    symbols: [
      ...ranks(k, [0.2, 0.5, 1.5], [0.3, 0.75, 2]),
      { id: "cticket", name: "Eintrittskarte", pays: scaled(k, { 3: 0.6, 4: 2, 5: 6 }) },
      { id: "cpopcorn", name: "Popcorn", pays: scaled(k, { 3: 0.8, 4: 2.5, 5: 8 }) },
      { id: "cdrum", name: "Trommel", pays: scaled(k, { 3: 1, 4: 4, 5: 12 }) },
      { id: "ctrophy", name: "Pokal", pays: scaled(k, { 3: 2, 4: 6, 5: 20 }) },
      { id: "affe", name: "Zappelino", role: "wild", pays: scaled(k, { 3: 2, 4: 6, 5: 25 }) },
      { id: "mbox", name: "Überraschungs-Kiste", role: "mystery" },
      { id: "ctent", name: "Zirkuszelt", role: "scatter" },
    ],
    weights: { ...rankWeights(30), cticket: 10, cpopcorn: 9, cdrum: 7, ctrophy: 5, affe: [0, 3, 3, 3, 3], mbox: 8, ctent: 5 },
    fsWeights: { ...rankWeights(30), cticket: 10, cpopcorn: 9, cdrum: 7, ctrophy: 5, affe: [0, 3, 3, 3, 3], mbox: 26, ctent: 5 },
    mysteryPool: [
      { value: "r10", weight: 14 }, { value: "rj", weight: 14 }, { value: "rq", weight: 12 }, { value: "rk", weight: 10 }, { value: "ra", weight: 9 },
      { value: "cticket", weight: 8 }, { value: "cpopcorn", weight: 7 }, { value: "cdrum", weight: 6 }, { value: "ctrophy", weight: 4 }, { value: "affe", weight: 2 },
    ],
    scatterPays: scaled(k, { 3: 1, 4: 3, 5: 10 }),
    scatterTrigger: { 3: 10, 4: 12, 5: 15 },
    fs: { multiplier: 3 },
  },
});

const robo = (k: number): SlotDef => ({
  id: "robo-rolf",
  name: "Robo Rolf",
  tagline: "In den Freispielen bleibt Rolf stehen – und lädt sich jede Runde weiter auf.",
  tags: ["20 Linien", "Klebende Joker", "Joker wächst bis ×10"],
  eyebrow: "ROBOTER-SLOT · 20 LINIEN",
  description: "Robo Rolf ist der Joker. In den Freispielen bleibt er stehen und sein Multiplikator steigt jede Runde um 1.",
  rules: [
    "20 feste Linien auf 5 Walzen mit je 4 Reihen. Gewinne von links ab drei gleichen Symbolen.",
    "Rolf ist ein Joker auf den Walzen 2 bis 5.",
    "3 oder mehr Atome starten 8, 10 oder 12 Freispiele.",
    "In den Freispielen bleibt jeder Rolf bis zum Ende liegen. Nach jedem Dreh steigt sein Multiplikator um 1 (bis ×10). Mehrere Rolfs auf einer Linie werden zusammengezählt.",
    LONG_RUN,
  ],
  bonusText: "Rolf bleibt stehen und lädt sich jede Runde auf: ×2, ×3 … bis ×10.",
  renderer: "reels",
  logic: {
    cols: 5,
    rows: 4,
    mode: "lines",
    lines: LINES_5X4,
    symbols: [
      ...ranks(k, [0.1, 0.25, 0.75], [0.15, 0.4, 1]),
      { id: "rcog", name: "Zahnrad", pays: scaled(k, { 3: 0.3, 4: 1, 5: 3 }) },
      { id: "rbattery", name: "Batterie", pays: scaled(k, { 3: 0.4, 4: 1.25, 5: 4 }) },
      { id: "rchip", name: "Chip", pays: scaled(k, { 3: 0.5, 4: 2, 5: 6 }) },
      { id: "rbolt", name: "Blitz", pays: scaled(k, { 3: 1, 4: 3, 5: 10 }) },
      { id: "roboter", name: "Rolf", role: "wild", pays: scaled(k, { 3: 1, 4: 4, 5: 15 }) },
      { id: "ratom", name: "Atom", role: "scatter" },
    ],
    weights: { ...rankWeights(30), rcog: 10, rbattery: 9, rchip: 7, rbolt: 5, roboter: [0, 3, 3, 3, 3], ratom: 4 },
    fsWeights: { ...rankWeights(30), rcog: 10, rbattery: 9, rchip: 7, rbolt: 5, roboter: [0, 3, 3, 3, 4], ratom: 4 },
    wildValues: [{ value: 1, weight: 1 }],
    scatterPays: scaled(k, { 3: 1, 4: 3, 5: 10 }),
    scatterTrigger: { 3: 8, 4: 10, 5: 12 },
    fs: { stickyWilds: true, growWilds: 10 },
  },
});

const hamster = (k: number): SlotDef => ({
  id: "hamster-harald",
  name: "Hamster Harald",
  tagline: "Linien zahlen in beide Richtungen – von links und von rechts.",
  tags: ["10 Linien", "Beide Richtungen", "Freispiele ×3"],
  eyebrow: "WIKINGER-SLOT · BEIDE RICHTUNGEN",
  description: "Wikinger-Hamster Harald zieht in die Schlacht. Hier gewinnen Linien von links UND von rechts.",
  rules: [
    "Zehn feste Linien. Gewinne zählen ab drei gleichen Symbolen von der linken ODER der rechten Walze aus – beide Seiten zahlen.",
    "Harald ist ein Joker auf den Walzen 2 bis 4.",
    "3 oder mehr Runensteine starten 10, 12 oder 15 Freispiele. Dort kommt Harald öfter und jeder Gewinn zählt dreifach.",
    LONG_RUN,
  ],
  bonusText: "Harald kommt öfter und jeder Gewinn zählt dreifach.",
  renderer: "reels",
  logic: {
    cols: 5,
    rows: 3,
    mode: "lines",
    lines: LINES_5X3,
    bothWays: true,
    symbols: [
      ...ranks(k, [0.2, 0.5, 1.5], [0.3, 0.75, 2]),
      { id: "vaxe", name: "Axt", pays: scaled(k, { 3: 0.6, 4: 2, 5: 6 }) },
      { id: "vshield", name: "Schild", pays: scaled(k, { 3: 0.8, 4: 2.5, 5: 8 }) },
      { id: "vhammer", name: "Hammer", pays: scaled(k, { 3: 1, 4: 4, 5: 12 }) },
      { id: "vship", name: "Drachenboot", pays: scaled(k, { 3: 2, 4: 6, 5: 20 }) },
      { id: "hamster", name: "Harald", role: "wild", pays: scaled(k, { 3: 2, 4: 6, 5: 25 }) },
      { id: "vrune", name: "Runenstein", role: "scatter" },
    ],
    weights: { ...rankWeights(30), vaxe: 10, vshield: 9, vhammer: 7, vship: 5, hamster: [0, 4, 4, 4, 0], vrune: 5 },
    fsWeights: { ...rankWeights(30), vaxe: 10, vshield: 9, vhammer: 7, vship: 5, hamster: [0, 6, 6, 6, 0], vrune: 5 },
    scatterPays: scaled(k, { 3: 1, 4: 3, 5: 10 }),
    scatterTrigger: { 3: 10, 4: 12, 5: 15 },
    fs: { multiplier: 3 },
  },
});

const axolotl = (k: number): SlotDef => ({
  id: "astro-axolotl",
  name: "Astro Axolotl",
  tagline: "Ganze Walzen werden plötzlich zu Jokern – im Weltall öfter.",
  tags: ["20 Linien", "Joker-Walzen", "Freispiele"],
  eyebrow: "WELTRAUM-SLOT · 20 LINIEN",
  description: "Axolotl Axel fliegt durchs All. Ab und zu verwandelt er ganze Walzen in Joker – in den Freispielen fast jede Runde.",
  rules: [
    "20 feste Linien auf 5 Walzen mit je 4 Reihen. Gewinne von links ab drei gleichen Symbolen.",
    "Axel ist ein Joker auf den Walzen 2 bis 4.",
    "Manchmal werden eine oder zwei der Walzen 2 bis 4 komplett zu Jokern.",
    "3 oder mehr Sterne starten 10, 12 oder 15 Freispiele. Dort kommen die Joker-Walzen viel öfter.",
    LONG_RUN,
  ],
  bonusText: "Joker-Walzen kommen jetzt viel öfter.",
  renderer: "reels",
  logic: {
    cols: 5,
    rows: 4,
    mode: "lines",
    lines: LINES_5X4,
    symbols: [
      ...ranks(k, [0.1, 0.25, 0.75], [0.15, 0.4, 1]),
      { id: "asat", name: "Satellit", pays: scaled(k, { 3: 0.3, 4: 1, 5: 3 }) },
      { id: "atele", name: "Teleskop", pays: scaled(k, { 3: 0.4, 4: 1.25, 5: 4 }) },
      { id: "aplanet", name: "Planet", pays: scaled(k, { 3: 0.5, 4: 2, 5: 6 }) },
      { id: "arocket", name: "Rakete", pays: scaled(k, { 3: 1, 4: 3, 5: 10 }) },
      { id: "axolotl", name: "Axel", role: "wild", pays: scaled(k, { 3: 1, 4: 4, 5: 15 }) },
      { id: "astar", name: "Stern", role: "scatter" },
    ],
    weights: { ...rankWeights(30), asat: 10, atele: 9, aplanet: 7, arocket: 5, axolotl: [0, 2, 2, 2, 0], astar: 4 },
    wildReels: { chance: 40, fsChance: 650, reels: [1, 2, 3] },
    scatterPays: scaled(k, { 3: 1, 4: 3, 5: 10 }),
    scatterTrigger: { 3: 10, 4: 12, 5: 15 },
  },
});

const kojote = (k: number): SlotDef => ({
  id: "sheriff-kojote",
  name: "Sheriff Kojote",
  tagline: "Der Sheriff sammelt Geldsäcke ein – in den Freispielen bleibt er stehen.",
  tags: ["10 Linien", "Sammeln", "Klebender Sheriff"],
  eyebrow: "WESTERN-SLOT · 10 LINIEN",
  description: "Sheriff Kojote holt sich jede Beute. Landet er, sammelt er die Werte aller Geldsäcke ein – schon im normalen Spiel.",
  rules: [
    "Zehn feste Linien, Gewinne von links ab drei gleichen Symbolen.",
    "Der Sheriff ist ein Joker auf den Walzen 2 bis 5.",
    "Geldsäcke tragen einen Wert von 0,2× bis 25×. Landet ein Sheriff, sammelt er die Werte aller Geldsäcke ein (zwei Sheriffs = doppelt).",
    "3 oder mehr Steckbriefe starten 10, 12 oder 15 Freispiele. Dort bleibt jeder Sheriff liegen und sammelt in jeder Runde.",
    LONG_RUN,
  ],
  bonusText: "Jeder Sheriff bleibt liegen und sammelt jede Runde.",
  renderer: "reels",
  logic: {
    cols: 5,
    rows: 3,
    mode: "lines",
    lines: LINES_5X3,
    collectAlways: true,
    symbols: [
      ...ranks(k, [0.2, 0.5, 1.5], [0.3, 0.75, 2]),
      { id: "wtarget", name: "Zielscheibe", pays: scaled(k, { 3: 0.6, 4: 2, 5: 6 }) },
      { id: "wtrain", name: "Dampflok", pays: scaled(k, { 3: 0.8, 4: 2.5, 5: 8 }) },
      { id: "wbird", name: "Geier", pays: scaled(k, { 3: 1, 4: 4, 5: 12 }) },
      { id: "kojote", name: "Sheriff", role: "wild", pays: scaled(k, { 3: 2, 4: 6, 5: 25 }) },
      { id: "wbag", name: "Geldsack", role: "coin" },
      { id: "wwanted", name: "Steckbrief", role: "scatter" },
    ],
    weights: { ...rankWeights(30), wtarget: 10, wtrain: 8, wbird: 6, wbag: 8, kojote: [0, 2, 2, 2, 2], wwanted: 5 },
    fsWeights: { ...rankWeights(30), wtarget: 10, wtrain: 8, wbird: 6, wbag: 12, kojote: [0, 2, 2, 2, 2], wwanted: 5 },
    coinValues: valuesK(k, [[0.2, 30], [0.5, 30], [1, 20], [2, 10], [5, 6], [10, 3], [25, 1]]),
    scatterPays: scaled(k, { 3: 1, 4: 3, 5: 10 }),
    scatterTrigger: { 3: 10, 4: 12, 5: 15 },
    fs: { stickyWilds: true },
  },
});

/* ------------------------------------------------------------------ */
/* ways slots                                                          */
/* ------------------------------------------------------------------ */

const panda = (k: number): SlotDef => ({
  id: "panda-pao",
  name: "Panda Pao",
  tagline: "4096 Wege – Panda-Joker mit ×2 bis ×5 multiplizieren sich gegenseitig.",
  tags: ["6×4 Walzen", "4096 Wege", "Joker multiplizieren"],
  eyebrow: "4096 WEGE · 6 WALZEN",
  description: "Sechs Walzen, vier Reihen, 4096 Wege. Pao trägt einen Multiplikator – mehrere Paos auf einem Weg werden miteinander malgenommen.",
  rules: [
    "Gleiche Symbole auf Walzen nebeneinander (ab links) gewinnen – egal in welcher Reihe. Bildsymbole ab drei Walzen, Kartensymbole ab vier.",
    "Pao ist ein Joker auf den Walzen 2 bis 5 und trägt ×2, ×3 oder ×5. Liegen mehrere Paos auf einem Weg, werden ihre Werte miteinander malgenommen.",
    "3 oder mehr Glückskekse starten 10, 12 oder 15 Freispiele. Dort kommt Pao öfter.",
    LONG_RUN,
  ],
  bonusText: "Pao kommt jetzt öfter – mit Multiplikator.",
  renderer: "reels",
  logic: {
    cols: 6,
    rows: 4,
    mode: "ways",
    symbols: [
      { id: "r10", name: "Zehn", pays: scaled(k, { 4: 0.05, 5: 0.1, 6: 0.25 }) },
      { id: "rj", name: "Bube", pays: scaled(k, { 4: 0.05, 5: 0.1, 6: 0.25 }) },
      { id: "rq", name: "Dame", pays: scaled(k, { 4: 0.05, 5: 0.12, 6: 0.3 }) },
      { id: "rk", name: "König", pays: scaled(k, { 4: 0.06, 5: 0.15, 6: 0.4 }) },
      { id: "ra", name: "Ass", pays: scaled(k, { 4: 0.08, 5: 0.2, 6: 0.5 }) },
      { id: "pbamboo", name: "Bambus", pays: scaled(k, { 3: 0.05, 4: 0.15, 5: 0.4, 6: 1 }) },
      { id: "pfan", name: "Fächer", pays: scaled(k, { 3: 0.08, 4: 0.2, 5: 0.5, 6: 1.5 }) },
      { id: "ptea", name: "Tee", pays: scaled(k, { 3: 0.1, 4: 0.3, 5: 0.75, 6: 2 }) },
      { id: "plantern", name: "Laterne", pays: scaled(k, { 3: 0.15, 4: 0.5, 5: 1, 6: 3 }) },
      { id: "panda", name: "Pao", role: "wild" },
      { id: "pcookie", name: "Glückskeks", role: "scatter" },
    ],
    weights: { ...rankWeights(36), pbamboo: 18, pfan: 14, ptea: 11, plantern: 8, panda: [0, 3, 3, 3, 3, 0], pcookie: 4 },
    fsWeights: { ...rankWeights(36), pbamboo: 18, pfan: 14, ptea: 11, plantern: 8, panda: [0, 9, 9, 9, 9, 0], pcookie: 4 },
    wildValues: [{ value: 2, weight: 6 }, { value: 3, weight: 3 }, { value: 5, weight: 1 }],
    scatterPays: scaled(k, { 3: 1, 4: 3, 5: 10 }),
    scatterTrigger: { 3: 10, 4: 12, 5: 15 },
  },
});

const lama = (k: number): SlotDef => ({
  id: "disco-lama",
  name: "Disco Lama",
  tagline: "3125 Wege auf 5×5 – in den Freispielen dreht die Disco-Kugel einen Multiplikator.",
  tags: ["5×5 Walzen", "3125 Wege", "Disco-Multiplikator"],
  eyebrow: "3125 WEGE · 5×5",
  description: "Lama Lotte tanzt. Fünf Reihen, 3125 Wege – in den Freispielen bekommt jeder Gewinn einen Zufalls-Multiplikator.",
  rules: [
    "Gleiche Symbole auf Walzen nebeneinander (ab links) gewinnen – egal in welcher Reihe. Bildsymbole ab drei Walzen, Kartensymbole ab vier.",
    "Lotte ist ein Joker auf den Walzen 2 bis 4.",
    "3 oder mehr Discokugeln starten 10, 12 oder 15 Freispiele.",
    "In den Freispielen bekommt jeder Gewinn-Dreh einen Disco-Multiplikator von ×2 bis ×10.",
    LONG_RUN,
  ],
  bonusText: "Jeder Gewinn bekommt einen Disco-Multiplikator von ×2 bis ×10.",
  renderer: "reels",
  logic: {
    cols: 5,
    rows: 5,
    mode: "ways",
    symbols: [
      { id: "r10", name: "Zehn", pays: scaled(k, { 4: 0.05, 5: 0.15 }) },
      { id: "rj", name: "Bube", pays: scaled(k, { 4: 0.05, 5: 0.15 }) },
      { id: "rq", name: "Dame", pays: scaled(k, { 4: 0.06, 5: 0.2 }) },
      { id: "rk", name: "König", pays: scaled(k, { 4: 0.08, 5: 0.25 }) },
      { id: "ra", name: "Ass", pays: scaled(k, { 4: 0.1, 5: 0.3 }) },
      { id: "dnote", name: "Musiknote", pays: scaled(k, { 3: 0.08, 4: 0.2, 5: 0.6 }) },
      { id: "ddisc", name: "Schallplatte", pays: scaled(k, { 3: 0.1, 4: 0.3, 5: 0.8 }) },
      { id: "dmic", name: "Mikrofon", pays: scaled(k, { 3: 0.15, 4: 0.4, 5: 1.2 }) },
      { id: "dphones", name: "Kopfhörer", pays: scaled(k, { 3: 0.25, 4: 0.75, 5: 2 }) },
      { id: "lama", name: "Lotte", role: "wild" },
      { id: "dball", name: "Discokugel", role: "scatter" },
    ],
    weights: { ...rankWeights(36), dnote: 18, ddisc: 14, dmic: 11, dphones: 8, lama: [0, 2, 2, 2, 0], dball: 4 },
    scatterPays: scaled(k, { 3: 1, 4: 3, 5: 10 }),
    scatterTrigger: { 3: 10, 4: 12, 5: 15 },
    fs: { luckyMult: [{ value: 2, weight: 50 }, { value: 3, weight: 28 }, { value: 5, weight: 15 }, { value: 10, weight: 7 }] },
  },
});

const yeti = (k: number): SlotDef => ({
  id: "yeti-yuki",
  name: "Yeti Yuki",
  tagline: "Kleines 4×4 Feld, Lawinen verdoppeln den Multiplikator bis ×32.",
  tags: ["4×4 Walzen", "256 Wege", "Lawinen bis ×32"],
  eyebrow: "256 WEGE · LAWINEN",
  description: "Yuki lässt es schneien. Jede Lawine verdoppelt den Multiplikator – in den Freispielen startet er schon bei ×2.",
  rules: [
    "Gleiche Symbole auf mindestens drei Walzen nebeneinander (ab links) gewinnen – egal in welcher Reihe.",
    "Gewinner zerspringen, neue Symbole rutschen nach. Der Multiplikator verdoppelt sich pro Lawine: ×1, ×2, ×4, ×8.",
    "Yuki ist ein Joker auf den Walzen 2 und 3.",
    "3 oder mehr Eiskristalle starten 10, 12 oder 15 Freispiele. Dort kommt Yuki öfter, und die Lawinen zählen ×2, ×4, ×8, ×16 und ×32.",
    LONG_RUN,
  ],
  bonusText: "Lawinen-Multiplikator jetzt ×2, ×4, ×8, ×16 und ×32.",
  renderer: "drop",
  logic: {
    cols: 4,
    rows: 4,
    mode: "ways",
    cascade: true,
    ladder: [1, 2, 4, 8],
    symbols: [
      { id: "r10", name: "Zehn", pays: scaled(k, { 3: 0.1, 4: 0.3 }) },
      { id: "rj", name: "Bube", pays: scaled(k, { 3: 0.1, 4: 0.3 }) },
      { id: "rq", name: "Dame", pays: scaled(k, { 3: 0.12, 4: 0.4 }) },
      { id: "rk", name: "König", pays: scaled(k, { 3: 0.15, 4: 0.5 }) },
      { id: "ra", name: "Ass", pays: scaled(k, { 3: 0.2, 4: 0.6 }) },
      { id: "yflake", name: "Schneeflocke", pays: scaled(k, { 3: 0.3, 4: 1 }) },
      { id: "ytree", name: "Tanne", pays: scaled(k, { 3: 0.4, 4: 1.5 }) },
      { id: "ycloud", name: "Schneewolke", pays: scaled(k, { 3: 0.6, 4: 2 }) },
      { id: "ymount", name: "Gipfel", pays: scaled(k, { 3: 1, 4: 4 }) },
      { id: "yeti", name: "Yuki", role: "wild" },
      { id: "ycrystal", name: "Eiskristall", role: "scatter" },
    ],
    weights: { ...rankWeights(30), yflake: 18, ytree: 14, ycloud: 10, ymount: 6, yeti: [0, 5, 5, 0], ycrystal: 4 },
    fsWeights: { ...rankWeights(30), yflake: 18, ytree: 14, ycloud: 10, ymount: 6, yeti: [0, 9, 9, 0], ycrystal: 4 },
    scatterPays: scaled(k, { 3: 1, 4: 5 }),
    scatterTrigger: { 3: 10, 4: 15 },
    fs: { ladder: [2, 4, 8, 16, 32] },
  },
});

/* ------------------------------------------------------------------ */
/* classics                                                            */
/* ------------------------------------------------------------------ */

const neon = (k: number): SlotDef => ({
  id: "neon-sieben",
  name: "Neon 7",
  tagline: "Drei Walzen in Neon – jeder Gewinn kann vom Glücks-Multiplikator bis ×10 getroffen werden.",
  tags: ["3 Walzen", "5 Linien", "Glücks-Multiplikator"],
  eyebrow: "KLASSIK-SLOT · NEON",
  description: "Ein schneller Klassiker mit Leuchtreklame. Bei jedem Gewinn kann der Glücks-Multiplikator zuschlagen.",
  rules: [
    "Fünf feste Linien: oben, Mitte, unten und die zwei Schrägen. Drei Gleiche gewinnen.",
    "Zwei Kirschen ganz links auf einer Linie zahlen auch schon.",
    "Nach jedem Gewinn-Dreh kann der Glücks-Multiplikator ×2, ×3, ×5 oder ×10 dazukommen.",
    LONG_RUN,
  ],
  renderer: "reels",
  logic: {
    cols: 3,
    rows: 3,
    mode: "lines",
    lines: LINES_3X3,
    symbols: [
      { id: "ncherry", name: "Kirsche", pays: scaled(k, { 2: 0.4, 3: 1.5 }) },
      { id: "nlemon", name: "Zitrone", pays: scaled(k, { 3: 2 }) },
      { id: "nbell", name: "Glocke", pays: scaled(k, { 3: 4 }) },
      { id: "nstar", name: "Stern", pays: scaled(k, { 3: 8 }) },
      { id: "ndiamond", name: "Diamant", pays: scaled(k, { 3: 20 }) },
      { id: "n7", name: "Neon-Sieben", pays: scaled(k, { 3: 75 }) },
    ],
    weights: { ncherry: 30, nlemon: 26, nbell: 20, nstar: 13, ndiamond: 7, n7: 3 },
    luckyMult: [{ value: 1, weight: 760 }, { value: 2, weight: 140 }, { value: 3, weight: 60 }, { value: 5, weight: 30 }, { value: 10, weight: 10 }],
  },
});

const diamant = (k: number): SlotDef => ({
  id: "diamant-express",
  name: "Diamant-Express",
  tagline: "Klassiker mit Diamant-Joker: zwei Diamanten = ×4.",
  tags: ["3 Walzen", "5 Linien", "Joker ×2 multipliziert"],
  eyebrow: "KLASSIK-SLOT · DIAMANTEN",
  description: "Rubin, Smaragd, Saphir – und der Diamant als Joker. Jeder Diamant auf einer Gewinnlinie verdoppelt den Gewinn.",
  rules: [
    "Fünf feste Linien: oben, Mitte, unten und die zwei Schrägen. Drei Gleiche gewinnen.",
    "Der Diamant ist ein Joker und verdoppelt den Liniengewinn. Zwei Diamanten auf einer Linie = ×4.",
    "Drei Diamanten auf einer Linie zahlen den Höchstgewinn der Tabelle.",
    LONG_RUN,
  ],
  renderer: "reels",
  logic: {
    cols: 3,
    rows: 3,
    mode: "lines",
    lines: LINES_3X3,
    wildCombine: "multiply",
    symbols: [
      { id: "gruby", name: "Rubin", pays: scaled(k, { 3: 1 }) },
      { id: "gemerald", name: "Smaragd", pays: scaled(k, { 3: 2 }) },
      { id: "gsapphire", name: "Saphir", pays: scaled(k, { 3: 4 }) },
      { id: "bar", name: "Bar", pays: scaled(k, { 3: 10 }) },
      { id: "seven", name: "Sieben", pays: scaled(k, { 3: 25 }) },
      { id: "gdiamond", name: "Diamant", role: "wild", pays: scaled(k, { 3: 100 }) },
    ],
    weights: { gruby: 30, gemerald: 24, gsapphire: 18, bar: 10, seven: 5, gdiamond: 4 },
    wildValues: [{ value: 2, weight: 1 }],
  },
});

/* ------------------------------------------------------------------ */
/* wheel and stacks                                                    */
/* ------------------------------------------------------------------ */

const papagei = (k: number): SlotDef => ({
  id: "papagei-paula",
  name: "Papagei Paula",
  tagline: "Drei Glücksräder drehen das große Rad – mit mehr Rädern doppelt oder dreifach.",
  tags: ["10 Linien", "Glücksrad", "Preis bis ×3"],
  eyebrow: "TROPEN-SLOT · GLÜCKSRAD",
  description: "Paula liebt das Glücksrad. Drei Rad-Symbole drehen es – jedes Feld ist gleich groß und gleich wahrscheinlich.",
  rules: [
    "Zehn feste Linien, Gewinne von links ab drei gleichen Symbolen. Paula ist ein Joker auf den Walzen 2 bis 5.",
    "3 oder mehr Rad-Symbole irgendwo drehen das Glücksrad. Es hat 12 gleich große Felder, jedes ist gleich wahrscheinlich.",
    "Mit 4 Rad-Symbolen zählt der Preis doppelt, mit 5 dreifach.",
    LONG_RUN,
  ],
  renderer: "reels",
  logic: {
    cols: 5,
    rows: 3,
    mode: "lines",
    lines: LINES_5X3,
    symbols: [
      ...ranks(k, [0.2, 0.5, 1.5], [0.3, 0.75, 2]),
      { id: "tbanana", name: "Banane", pays: scaled(k, { 3: 0.6, 4: 2, 5: 6 }) },
      { id: "tumbrella", name: "Sonnenschirm", pays: scaled(k, { 3: 0.8, 4: 2.5, 5: 8 }) },
      { id: "tpalm", name: "Palme", pays: scaled(k, { 3: 1, 4: 4, 5: 12 }) },
      { id: "tsun", name: "Sonne", pays: scaled(k, { 3: 2, 4: 6, 5: 20 }) },
      { id: "papagei", name: "Paula", role: "wild", pays: scaled(k, { 3: 2, 4: 6, 5: 25 }) },
      { id: "twheel", name: "Glücksrad", role: "scatter" },
    ],
    weights: { ...rankWeights(30), tbanana: 10, tumbrella: 9, tpalm: 7, tsun: 5, papagei: [0, 4, 4, 4, 4], twheel: 5 },
    wheel: { trigger: 3, segments: [5, 2, 12, 3, 30, 4, 100, 6, 15, 8, 20, 10].map((v) => Math.round(v * k * 100) / 100), mult: { 3: 1, 4: 2, 5: 3 } },
  },
});

const loewe = (k: number): SlotDef => ({
  id: "loewe-leo",
  name: "Löwe Leo",
  tagline: "Mega-Stapel: ganze Walzen voller gleicher Symbole – in den Freispielen jede Runde.",
  tags: ["20 Linien", "Mega-Stapel", "Freispiele"],
  eyebrow: "SAVANNEN-SLOT · 20 LINIEN",
  description: "König Leo regiert die Savanne. Manchmal füllt ein Symbol mehrere Walzen von oben bis unten.",
  rules: [
    "20 feste Linien auf 5 Walzen mit je 4 Reihen. Gewinne von links ab drei gleichen Symbolen.",
    "Leo ist ein Joker auf den Walzen 2 bis 5.",
    "Mega-Stapel: Manchmal wird ein Symbol gezogen, das mehrere Walzen von oben bis unten füllt.",
    "3 oder mehr Sonnenuntergänge starten 8, 10 oder 12 Freispiele. Dort gibt es in jeder Runde einen Mega-Stapel.",
    LONG_RUN,
  ],
  bonusText: "In jeder Runde gibt es einen Mega-Stapel.",
  renderer: "reels",
  logic: {
    cols: 5,
    rows: 4,
    mode: "lines",
    lines: LINES_5X4,
    symbols: [
      ...ranks(k, [0.1, 0.25, 0.75], [0.15, 0.4, 1]),
      { id: "lprint", name: "Pfotenspur", pays: scaled(k, { 3: 0.3, 4: 1, 5: 3 }) },
      { id: "lbird", name: "Vogel", pays: scaled(k, { 3: 0.4, 4: 1.25, 5: 4 }) },
      { id: "ldrum", name: "Trommel", pays: scaled(k, { 3: 0.5, 4: 2, 5: 6 }) },
      { id: "ltree", name: "Affenbrotbaum", pays: scaled(k, { 3: 1, 4: 3, 5: 10 }) },
      { id: "loewe", name: "Leo", role: "wild", pays: scaled(k, { 3: 1, 4: 4, 5: 15 }) },
      { id: "lsun", name: "Sonnenuntergang", role: "scatter" },
    ],
    weights: { ...rankWeights(30), lprint: 10, lbird: 9, ldrum: 7, ltree: 5, loewe: [0, 3, 3, 3, 3], lsun: 4 },
    stacks: {
      chance: 120,
      fsChance: 1000,
      reelChance: 400,
      pool: [
        { value: "rk", weight: 8 }, { value: "ra", weight: 8 }, { value: "lprint", weight: 7 }, { value: "lbird", weight: 6 },
        { value: "ldrum", weight: 5 }, { value: "ltree", weight: 4 }, { value: "loewe", weight: 2 },
      ],
    },
    scatterPays: scaled(k, { 3: 1, 4: 3, 5: 10 }),
    scatterTrigger: { 3: 8, 4: 10, 5: 12 },
  },
});

/* ------------------------------------------------------------------ */

/** tuning factor per slot (all pays × k) */
export const K: Record<string, number> = {
  zuckerwatte: 6.010,
  krakenriff: 3.446,
  kuerbisnacht: 2.008,
  goldgraeber: 6.138,
  sparschwein: 4.856,
  "fuchs-ferdinand": 1.243,
  "fledermaus-frieda": 1.456,
  spukschloss: 5.612,
  "zirkus-zappelino": 7.762,
  "robo-rolf": 6.228,
  "hamster-harald": 4.208,
  "astro-axolotl": 5.566,
  "sheriff-kojote": 3.765,
  "panda-pao": 2.556,
  "disco-lama": 1.977,
  "yeti-yuki": 0.530,
  "neon-sieben": 0.788,
  "diamant-express": 0.430,
  "papagei-paula": 5.278,
  "loewe-leo": 1.954,
};

export const MAKERS: Record<string, (k: number) => SlotDef> = {
  zuckerwatte: zucker,
  krakenriff: krake,
  kuerbisnacht: kuerbis,
  goldgraeber: gold,
  sparschwein: schwein,
  "fuchs-ferdinand": fuchs,
  "fledermaus-frieda": fledermaus,
  spukschloss: geist,
  "zirkus-zappelino": zirkus,
  "robo-rolf": robo,
  "hamster-harald": hamster,
  "astro-axolotl": axolotl,
  "sheriff-kojote": kojote,
  "panda-pao": panda,
  "disco-lama": lama,
  "yeti-yuki": yeti,
  "neon-sieben": neon,
  "diamant-express": diamant,
  "papagei-paula": papagei,
  "loewe-leo": loewe,
};

export const MORE_SLOTS: SlotDef[] = Object.entries(MAKERS).map(([id, make]) => make(K[id] ?? 1));

/** every video slot: the first nine plus the new twenty */
export const ALL_SLOT_DEFS: SlotDef[] = [...SLOT_DEFS, ...MORE_SLOTS];

