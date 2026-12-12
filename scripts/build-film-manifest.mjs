// Adds the scroll videos (public/film/<version>/<id>_<desktop|mobile>.mp4) to public/frames/frames.json.
// The videos are made with D:/chatgpt_projekt/blender_casino/scripts/encode_film.py.
// Usage: node scripts/build-film-manifest.mjs [v1] [--fps 30]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const version = process.argv.slice(2).find((a) => /^v\d+$/.test(a)) ?? "v1";
const fpsArg = process.argv.indexOf("--fps");
const fps = fpsArg > 0 ? Number(process.argv[fpsArg + 1]) : 30;
const manifestPath = path.join(ROOT, "public/frames/frames.json");
const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));

let missing = 0;
for (const chapter of manifest.chapters) {
  const video = { fps };
  for (const kind of ["desktop", "mobile"]) {
    const src = `film/${version}/${chapter.id}_${kind}.mp4`;
    const file = path.join(ROOT, "public", src);
    if (!fs.existsSync(file)) { console.warn(`fehlt: ${src}`); missing++; continue; }
    video[kind] = { src, frames: chapter[kind].count, bytes: fs.statSync(file).size };
  }
  if (video.desktop || video.mobile) chapter.video = video;
  else delete chapter.video;
}
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n");
console.log(`frames.json: Videos ${version} eingetragen${missing ? `, ${missing} fehlen` : ""}.`);
