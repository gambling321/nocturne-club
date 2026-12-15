// Single source of truth for the lobby: every game that exists in src/App.tsx.
// Order = order in the editorial overview and in the menu.
export type LobbyGame = {
  id: string;
  name: string;
  route: string;
  line: string; // short German one-liner, calm tone, no pressure words
};

export const lobbyGames: LobbyGame[] = [
  { id: "blackjack", name: "Blackjack", route: "/blackjack", line: "Eine stille Partie am grünen Filz." },
  { id: "roulette", name: "Roulette", route: "/roulette", line: "Messing, dunkles Holz und der Moment vor dem Fall der Kugel." },
  { id: "slots", name: "Slots", route: "/slots", line: "30 Slots – mit Freispielen, Multiplikatoren und Auto-Spin." },
  { id: "dice", name: "Dice", route: "/dice", line: "Elfenbein auf Filz. Ein Wurf, eine klare Chance." },
  { id: "plinko", name: "Plinko", route: "/plinko", line: "Eine Kugel, eine Wand aus Messingstiften." },
  { id: "baccarat", name: "Baccarat", route: "/baccarat", line: "Die klassische Partie in ruhigem Tempo." },
  { id: "hilo", name: "Hi-Lo", route: "/hilo", line: "Höher oder tiefer – Karte für Karte." },
  { id: "wheel", name: "Glücksrad", route: "/wheel", line: "Zwanzig gleich große Felder, drei Risiko-Stufen." },
  { id: "mines", name: "Mines", route: "/mines", line: "Edelsteine in der Schatzkammer – zahle aus, bevor die Mine kommt." },
  { id: "crash", name: "Crash", route: "/crash", line: "Eine Leuchtrakete steigt – steig aus, bevor sie platzt." },
  { id: "limbo", name: "Limbo", route: "/limbo", line: "Ein Ziel, eine Neon-Zahl: drüber gewinnt." },
  { id: "keno", name: "Keno", route: "/keno", line: "Zahlen ankreuzen, zehn Kugeln rollen." },
  { id: "video-poker", name: "Video Poker", route: "/video-poker", line: "Fünf Karten halten oder tauschen." },
  { id: "dragon-tiger", name: "Dragon Tiger", route: "/dragon-tiger", line: "Ein kurzes Kartenduell zwischen Drache und Tiger." },
  { id: "coinflip", name: "Coin Flip", route: "/coinflip", line: "Kopf oder Zahl." },
];
