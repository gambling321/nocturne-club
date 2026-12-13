import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { AppShell } from "./components/AppShell";
import { Switchable } from "./components/ViewMode";
import { BlackjackClassic } from "./pages/classic/BlackjackClassic";
import { BaccaratClassic } from "./pages/classic/BaccaratClassic";
import { DragonTigerClassic } from "./pages/classic/DragonTigerClassic";
import { HiLoClassic } from "./pages/classic/HiLoClassic";
import { RouletteClassic } from "./pages/classic/RouletteClassic";
import { SlotsClassic } from "./pages/classic/SlotsClassic";
import { DiceClassic } from "./pages/classic/DiceClassic";
import { VideoPokerClassic } from "./pages/classic/VideoPokerClassic";
import { CoinFlipClassic } from "./pages/classic/CoinFlipClassic";
import { Lobby } from "./pages/Lobby";
import { Roulette } from "./pages/Roulette";
import { Blackjack } from "./pages/Blackjack";
import { Slots } from "./pages/Slots";
import { Dice } from "./pages/Dice";
import { HiLo } from "./pages/HiLo";
import { Plinko } from "./pages/Plinko";
import { Baccarat } from "./pages/Baccarat";
import { Wheel } from "./pages/Wheel";
import { Mines } from "./pages/Mines";
import { Crash } from "./pages/Crash";
import { Limbo } from "./pages/Limbo";
import { Keno } from "./pages/Keno";
import { VideoPoker } from "./pages/VideoPoker";
import { DragonTiger } from "./pages/DragonTiger";
import { CoinFlip } from "./pages/CoinFlip";

// the slot pages are only loaded when someone opens them
const SlotsHub = lazy(() => import("./pages/slots/SlotsHub"));
const SlotGamePage = lazy(() => import("./pages/slots/SlotGame"));
const slotPage = (page: React.ReactNode) => <Suspense fallback={<main className="game-page" />}>{page}</Suspense>;

export default function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route path="/" element={<Lobby />} />
        <Route path="/roulette" element={<Switchable table={<Roulette />} classic={<RouletteClassic />} />} />
        <Route path="/blackjack" element={<Switchable table={<Blackjack />} classic={<BlackjackClassic />} />} />
        <Route path="/slots" element={slotPage(<SlotsHub />)} />
        <Route path="/slots/nocturne-reels" element={<Switchable table={<Slots />} classic={<SlotsClassic />} />} />
        <Route path="/slots/:id" element={slotPage(<SlotGamePage />)} />
        <Route path="/dice" element={<Switchable table={<Dice />} classic={<DiceClassic />} />} />
        <Route path="/hilo" element={<Switchable table={<HiLo />} classic={<HiLoClassic />} />} />
        <Route path="/plinko" element={<Plinko />} />
        <Route path="/baccarat" element={<Switchable table={<Baccarat />} classic={<BaccaratClassic />} />} />
        <Route path="/wheel" element={<Wheel />} />
        <Route path="/mines" element={<Mines />} />
        <Route path="/crash" element={<Crash />} />
        <Route path="/limbo" element={<Limbo />} />
        <Route path="/keno" element={<Keno />} />
        <Route path="/video-poker" element={<Switchable table={<VideoPoker />} classic={<VideoPokerClassic />} />} />
        <Route path="/dragon-tiger" element={<Switchable table={<DragonTiger />} classic={<DragonTigerClassic />} />} />
        <Route path="/coinflip" element={<Switchable table={<CoinFlip />} classic={<CoinFlipClassic />} />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
