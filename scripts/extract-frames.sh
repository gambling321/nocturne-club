#!/usr/bin/env bash
# Zerlegt ein Video in WebP-Einzelbilder (Desktop + Mobil).
# Aufruf: scripts/extract-frames.sh <video> <kapitel-id> [prefix]
# Beispiel: scripts/extract-frames.sh blackjack.mp4 blackjack bj
set -euo pipefail

if [ $# -lt 2 ]; then
  echo "Aufruf: scripts/extract-frames.sh <video> <kapitel-id> [prefix]" >&2
  echo "Beispiel: scripts/extract-frames.sh blackjack.mp4 blackjack bj" >&2
  exit 1
fi

VIDEO="$1"
ID="$2"
PREFIX="${3:-$ID}"

if ! command -v ffmpeg >/dev/null 2>&1; then
  echo "FEHLER: ffmpeg wurde nicht gefunden." >&2
  echo "Windows: winget install Gyan.FFmpeg  (danach das Terminal neu öffnen)" >&2
  echo "macOS:   brew install ffmpeg" >&2
  exit 1
fi
if [ ! -f "$VIDEO" ]; then
  echo "FEHLER: Videodatei nicht gefunden: $VIDEO" >&2
  exit 1
fi

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DESKTOP_DIR="$ROOT/public/frames/$ID/desktop"
MOBILE_DIR="$ROOT/public/frames/$ID/mobile"
mkdir -p "$DESKTOP_DIR" "$MOBILE_DIR"

echo "Desktop-Bilder (1600 px breit) ..."
ffmpeg -hide_banner -loglevel warning -stats -y -i "$VIDEO" \
  -vf "fps=24,scale=1600:-2" -c:v libwebp -quality 78 \
  "$DESKTOP_DIR/${PREFIX}_%04d.webp"

echo "Mobil-Bilder (800 px breit) ..."
ffmpeg -hide_banner -loglevel warning -stats -y -i "$VIDEO" \
  -vf "fps=24,scale=800:-2" -c:v libwebp -quality 72 \
  "$MOBILE_DIR/${PREFIX}_%04d.webp"

echo "Fertig: public/frames/$ID"
echo "Nächster Schritt: pnpm frames:manifest"
