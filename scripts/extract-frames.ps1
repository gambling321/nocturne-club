# Zerlegt ein Video in WebP-Einzelbilder (Desktop + Mobil) - Windows PowerShell.
# Aufruf: .\scripts\extract-frames.ps1 <video> <kapitel-id> [prefix]
# Beispiel: .\scripts\extract-frames.ps1 blackjack.mp4 blackjack bj
param(
  [Parameter(Mandatory = $true, Position = 0)][string]$Video,
  [Parameter(Mandatory = $true, Position = 1)][string]$Id,
  [Parameter(Position = 2)][string]$Prefix = ""
)
$ErrorActionPreference = "Stop"
if (-not $Prefix) { $Prefix = $Id }

if (-not (Get-Command ffmpeg -ErrorAction SilentlyContinue)) {
  Write-Host "FEHLER: ffmpeg wurde nicht gefunden." -ForegroundColor Red
  Write-Host "Installieren: winget install Gyan.FFmpeg  (danach PowerShell neu oeffnen)"
  exit 1
}
if (-not (Test-Path -LiteralPath $Video -PathType Leaf)) {
  Write-Host "FEHLER: Videodatei nicht gefunden: $Video" -ForegroundColor Red
  exit 1
}
$VideoPath = (Resolve-Path -LiteralPath $Video).Path
$Root = Split-Path -Parent $PSScriptRoot
$DesktopDir = Join-Path $Root "public\frames\$Id\desktop"
$MobileDir = Join-Path $Root "public\frames\$Id\mobile"
New-Item -ItemType Directory -Force -Path $DesktopDir, $MobileDir | Out-Null

Write-Host "Desktop-Bilder (1600 px breit) ..."
& ffmpeg -hide_banner -loglevel warning -stats -y -i $VideoPath -vf "fps=24,scale=1600:-2" -c:v libwebp -quality 78 (Join-Path $DesktopDir "${Prefix}_%04d.webp")
if ($LASTEXITCODE -ne 0) { Write-Host "FEHLER bei ffmpeg (Desktop)." -ForegroundColor Red; exit 1 }

Write-Host "Mobil-Bilder (800 px breit) ..."
& ffmpeg -hide_banner -loglevel warning -stats -y -i $VideoPath -vf "fps=24,scale=800:-2" -c:v libwebp -quality 72 (Join-Path $MobileDir "${Prefix}_%04d.webp")
if ($LASTEXITCODE -ne 0) { Write-Host "FEHLER bei ffmpeg (Mobil)." -ForegroundColor Red; exit 1 }

Write-Host "Fertig: public\frames\$Id"
Write-Host "Naechster Schritt: pnpm frames:manifest"
