# NOCTURNE CLUB

Eine ruhige Spielwebsite im Stil eines privaten Clubs. Es gibt **nur Spielgeld**: Die Token sind virtuell, haben keinen Echtgeldwert und man kann nichts ein- oder auszahlen.

Gebaut mit React, TypeScript, Vite und Tailwind. Paketmanager: pnpm.

## Lokal starten

```bash
pnpm install
pnpm dev
```

Danach die Adresse öffnen, die im Terminal steht (meist http://localhost:5173).

Weitere Befehle:

| Befehl | Was er macht |
| --- | --- |
| `pnpm build` | Prüft den Code und baut die Seite in den Ordner `dist` |
| `pnpm test` | Startet die Tests |
| `pnpm typecheck` | Prüft nur die Typen |
| `pnpm frames:extract` | Zerlegt ein Video in Einzelbilder (siehe unten) |
| `pnpm frames:manifest` | Erstellt `public/frames/frames.json` aus den Bildern |

## Die Lobby ist ein Film zum Scrollen

Die Startseite zeigt einen Flug durch den Club. Jedes Kapitel besteht aus vielen Einzelbildern, die beim Scrollen abgespielt werden. Die Bilder liegen in `public/frames/`.

- Gibt es noch keine Bilder, zeigt die Live-Seite eine ruhige statische Lobby.
- Zum Testen ohne echte Bilder: Im Entwicklungsmodus (`pnpm dev`) startet automatisch der **Platzhalter-Modus** mit einem künstlichen Film und einem Zähler. Auf einer veröffentlichten Seite schaltest du ihn mit `?placeholder=1` an, zum Beispiel `https://deine-seite.vercel.app/?placeholder=1`.

## So fügst du ein Kapitel hinzu

### 1. Video vorbereiten

- Auflösung: mindestens **1920x1080** (größer ist gut, wird später verkleinert).
- Ein **weicher, durchgehender Flug** (Drohne / FPV), ohne harte Schnitte im Kapitel.
- Das **erste Bild eines Kapitels** soll zum **letzten Bild des vorherigen Kapitels** passen. Dann sind die Übergänge unsichtbar.
- Kurz halten: etwa 5 bis 10 Sekunden pro Kapitel reichen (bei 24 Bildern pro Sekunde sind das 120 bis 240 Bilder).
- Kein Ton nötig, keine Schrift im Video.

### 2. ffmpeg installieren (einmalig, Windows)

Öffne PowerShell und tippe:

```powershell
winget install Gyan.FFmpeg
```

Danach PowerShell **einmal schließen und neu öffnen**. Test: `ffmpeg -version` zeigt eine Versionsnummer.

### 3. Bilder erzeugen

Lege dein Video zum Beispiel in den Projektordner und starte (PowerShell, im Projektordner):

```powershell
.\scripts\extract-frames.ps1 blackjack.mp4 blackjack bj
```

Die drei Angaben bedeuten: **Videodatei**, **Kapitel-Name** (wird zum Ordner und zur Adresse, nur kleine Buchstaben), **Kürzel** für die Dateinamen (optional).

Mit Git Bash oder macOS/Linux geht dasselbe so: `pnpm frames:extract blackjack.mp4 blackjack bj`

Ergebnis: `public/frames/blackjack/desktop/bj_0001.webp ...` (1600 px breit) und `public/frames/blackjack/mobile/...` (800 px breit).

### 4. Kapitelliste erstellen

```bash
pnpm frames:manifest
```

Das Skript zählt die Bilder und schreibt `public/frames/frames.json`. Es warnt, wenn Bilder fehlen oder Desktop und Mobil unterschiedlich viele haben. Ein Kapitel mit dem Namen eines Spiels (z. B. `roulette`) bekommt automatisch den Link `/roulette`. Eingang und Ankunft haben keinen Link.

Die Reihenfolge ist: intro, blackjack, roulette, slots, dice, plinko, arrival, danach alphabetisch. Eine eigene Reihenfolge legst du mit `"order": ["intro", "roulette", ...]` oben in `frames.json` fest.

Eine fertige Beispieldatei zum Abschauen liegt in `public/frames/frames.sample.json`. Die App liest nur `frames.json`, nicht die Beispieldatei.

### 5. Feinschliff in frames.json

Öffne `public/frames/frames.json`. Beim nächsten `pnpm frames:manifest` bleiben deine Änderungen erhalten. Alle Zahlen für `from`/`to`/`captionIn`/`captionOut` liegen zwischen 0 (Kapitelanfang) und 1 (Kapitelende).

| Feld | Bedeutung |
| --- | --- |
| `title`, `caption` | Überschrift und ein kurzer Satz (Deutsch, ruhiger Ton) |
| `route` | Link zum Spiel, leer lassen für Kapitel ohne Spiel |
| `scrollVh` | Wie lang man scrollen muss. 600 = sechs Bildschirmhöhen. Größer = langsamer |
| `holds` | Stellen, an denen das Bild kurz stehen bleibt, z. B. `{ "from": 0, "to": 0.1 }` |
| `speed` | Stellen mit anderem Tempo, z. B. `{ "from": 0.35, "to": 0.7, "factor": 0.4 }` (0.4 = Zeitlupe) |
| `captionIn`, `captionOut` | Wann der Text ein- und ausblendet |

### 6. Lokal testen

```bash
pnpm dev
```

Scrolle durch die Seite, prüfe Übergänge, Texte und den Link. Ändere Werte in `frames.json`, Seite neu laden. Zusätzlich ein Test auf dem Handy (gleiches WLAN) lohnt sich.

### 7. Veröffentlichen

```bash
pnpm build
```

Läuft der Build ohne Fehler, die Änderungen mit Git hochladen (`git add`, `git commit`, `git push`). Vercel baut die Seite danach automatisch. Die Bilder werden vom Browser lange zwischengespeichert, nur `frames.json` wird immer frisch geprüft (siehe `vercel.json`). Hast du Bilder eines Kapitels ersetzt, gib ihnen am besten neue Dateinamen (anderes Kürzel), damit niemand alte Bilder aus dem Zwischenspeicher sieht.

## Hinweis zu Direktaufrufen

`vercel.json` leitet Adressen wie `/roulette` beim direkten Aufruf oder Neuladen auf die App um, damit keine 404-Seite erscheint.
