#!/usr/bin/env node
// Erzeugt public/frames/frames.json aus den Ordnern in public/frames/<id>/{desktop,mobile}.
// Handgepflegte Felder einer bestehenden frames.json bleiben erhalten.
// Aufruf: pnpm frames:manifest   (keine Abhängigkeiten, nur Node)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
// FRAMES_ROOT erlaubt Tests in einem anderen Ordner; normal = Projektordner.
const ROOT = process.env.FRAMES_ROOT ? path.resolve(process.env.FRAMES_ROOT) : path.resolve(here, "..");
const FRAMES_DIR = path.join(ROOT, "public", "frames");
const OUT = path.join(FRAMES_DIR, "frames.json");
const APP_TSX = path.join(ROOT, "src", "App.tsx");

const DEFAULT_ORDER = ["intro", "blackjack", "roulette", "slots", "dice", "plinko", "arrival"];
const KEEP_FIELDS = ["title", "caption", "route", "game", "scrollVh", "holds", "speed", "captionIn", "captionOut"];
const DEFAULTS = { scrollVh: 600, captionIn: 0.2, captionOut: 0.78 };
const WIDTHS = { desktop: 1600, mobile: 800 };

const warnings = [];
const warn = (msg) => warnings.push(msg);

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return null;
  }
}

function listDirs(dir) {
  try {
    return fs.readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
  } catch {
    return [];
  }
}

// Liest einen Bilderordner: erkennt Muster (z. B. bj_%04d.webp) und Anzahl.
function scanSet(id, kind) {
  const dir = path.join(FRAMES_DIR, id, kind);
  let files;
  try {
    files = fs.readdirSync(dir).filter((f) => f.toLowerCase().endsWith(".webp"));
  } catch {
    return null;
  }
  if (files.length === 0) return null;

  const groups = new Map(); // "prefix|digits" -> Nummern
  for (const f of files) {
    const m = /^(.*?)(\d+)\.webp$/i.exec(f);
    if (!m) {
      warn(`${id}/${kind}: Datei "${f}" passt nicht zum Muster name_0001.webp und wird ignoriert.`);
      continue;
    }
    const key = `${m[1]}|${m[2].length}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(Number(m[2]));
  }
  if (groups.size === 0) return null;

  // Größte Gruppe gewinnt
  const [bestKey, nums] = [...groups.entries()].sort((a, b) => b[1].length - a[1].length)[0];
  if (groups.size > 1) warn(`${id}/${kind}: mehrere Namensmuster gefunden, benutze "${bestKey.split("|")[0]}".`);
  const [prefix, digits] = bestKey.split("|");
  nums.sort((a, b) => a - b);
  const min = nums[0];
  const max = nums[nums.length - 1];
  if (min !== 1) warn(`${id}/${kind}: Nummerierung beginnt bei ${min}, erwartet 1.`);
  const missing = [];
  for (let n = min; n <= max; n++) if (!new Set(nums).has(n)) missing.push(n);
  if (missing.length) {
    const shown = missing.slice(0, 10).join(", ") + (missing.length > 10 ? ", ..." : "");
    warn(`${id}/${kind}: ${missing.length} Lücke(n) in der Nummerierung (fehlt: ${shown}).`);
  }
  return {
    pattern: `${prefix}%0${digits}d.webp`,
    count: max, // Bilder werden 1..count geladen
    first: `${prefix}${String(min).padStart(Number(digits), "0")}.webp`,
  };
}

function appRoutes() {
  try {
    const src = fs.readFileSync(APP_TSX, "utf8");
    const set = new Set();
    for (const m of src.matchAll(/<Route\s+path=["']([^"'*]+)["']/g)) set.add(m[1]);
    return set;
  } catch {
    return new Set();
  }
}

function gameName(id) {
  return id
    .split(/[-_]/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

function main() {
  const existing = readJson(OUT);
  const old = new Map();
  if (existing && Array.isArray(existing.chapters)) {
    for (const c of existing.chapters) if (c && typeof c.id === "string") old.set(c.id, c);
  }
  const routes = appRoutes();
  const ids = listDirs(FRAMES_DIR);

  const chapters = [];
  for (const id of ids) {
    const desktop = scanSet(id, "desktop");
    const mobile = scanSet(id, "mobile");
    if (!desktop && !mobile) {
      warn(`${id}: keine Bilder in desktop/ oder mobile/ gefunden, Kapitel übersprungen.`);
      continue;
    }
    if (!desktop) warn(`${id}: Ordner desktop/ fehlt oder ist leer, Kapitel übersprungen.`);
    if (!mobile) warn(`${id}: Ordner mobile/ fehlt oder ist leer, Kapitel übersprungen.`);
    if (!desktop || !mobile) continue;
    if (desktop.count !== mobile.count) {
      warn(`${id}: Desktop hat ${desktop.count} Bilder, Mobil ${mobile.count}. Bitte beide neu erzeugen.`);
    }

    const prev = old.get(id) ?? {};
    const game = prev.game ?? gameName(id);
    const chapter = {
      id,
      game,
      route: prev.route ?? (routes.has(`/${id}`) ? `/${id}` : ""),
      title: prev.title ?? game,
      caption: prev.caption ?? "",
      desktop: { path: `frames/${id}/desktop`, pattern: desktop.pattern, count: desktop.count, width: prev.desktop?.width ?? WIDTHS.desktop },
      mobile: { path: `frames/${id}/mobile`, pattern: mobile.pattern, count: mobile.count, width: prev.mobile?.width ?? WIDTHS.mobile },
      scrollVh: prev.scrollVh ?? DEFAULTS.scrollVh,
    };
    if (prev.holds) chapter.holds = prev.holds;
    if (prev.speed) chapter.speed = prev.speed;
    chapter.captionIn = prev.captionIn ?? DEFAULTS.captionIn;
    chapter.captionOut = prev.captionOut ?? DEFAULTS.captionOut;
    chapter.poster = `frames/${id}/desktop/${desktop.first}`;
    // unbekannte, handgeschriebene Zusatzfelder nicht verlieren
    for (const [k, v] of Object.entries(prev)) {
      if (!(k in chapter) && !KEEP_FIELDS.includes(k) && k !== "poster") chapter[k] = v;
    }
    chapters.push(chapter);
  }

  // Reihenfolge: "order" aus bestehender frames.json, sonst Standard; Rest alphabetisch.
  const order = Array.isArray(existing?.order) ? existing.order.filter((s) => typeof s === "string") : DEFAULT_ORDER;
  const rank = (id) => {
    const i = order.indexOf(id);
    return i === -1 ? Infinity : i;
  };
  chapters.sort((a, b) => rank(a.id) - rank(b.id) || a.id.localeCompare(b.id));

  const manifest = { version: 1 };
  if (Array.isArray(existing?.order)) manifest.order = existing.order;
  manifest.chapters = chapters;

  if (chapters.length === 0) {
    console.log("Keine Kapitel gefunden (public/frames ist leer oder fehlt). frames.json wurde nicht geschrieben.");
    console.log("Erst Bilder erzeugen: pnpm frames:extract <video> <kapitel-id> [prefix]");
  } else {
    fs.mkdirSync(FRAMES_DIR, { recursive: true });
    fs.writeFileSync(OUT, JSON.stringify(manifest, null, 2) + "\n", "utf8");
    console.log(`frames.json geschrieben: ${path.relative(ROOT, OUT)}`);
    for (const c of chapters) {
      const isNew = !old.has(c.id) ? " (neu)" : "";
      console.log(`  ${c.id.padEnd(14)} ${String(c.desktop.count).padStart(4)} Bilder  route: ${c.route || "-"}  scrollVh: ${c.scrollVh}${isNew}`);
    }
    const noCaption = chapters.filter((c) => !c.caption).map((c) => c.id);
    if (noCaption.length) console.log(`Hinweis: Untertitel (caption) noch leer bei: ${noCaption.join(", ")}`);
  }
  if (warnings.length) {
    console.log(`\n${warnings.length} Warnung(en):`);
    for (const w of warnings) console.log(`  ! ${w}`);
  }
}

try {
  main();
} catch (err) {
  console.error("Fehler:", err instanceof Error ? err.message : err);
  process.exit(1);
}
