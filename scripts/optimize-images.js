// Läuft nach dem Eleventy-Build und arbeitet nur in _site/.
// - JPG/PNG werden zu WebP (max. 1600 px breit), die Verweise in den HTML-Dateien werden angepasst.
// - WebP-Bilder werden nur verkleinert, wenn sie breiter als 1600 px sind.
// Die Originale im Repo bleiben unverändert.
import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const SITE = "_site";
const IMG_DIR = path.join(SITE, "assets", "img");
const MAX_WIDTH = 1600;
const QUALITY = 80;

async function walk(dir) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const files = await Promise.all(
    entries.map((e) => {
      const p = path.join(dir, e.name);
      return e.isDirectory() ? walk(p) : [p];
    })
  );
  return files.flat();
}

const renames = new Map(); // "assets/img/x.png" -> "assets/img/x.webp"
let before = 0;
let after = 0;

for (const file of await walk(IMG_DIR)) {
  const ext = path.extname(file).toLowerCase();
  if (![".jpg", ".jpeg", ".png", ".webp"].includes(ext)) continue;

  const input = await fs.readFile(file);
  before += input.length;
  const meta = await sharp(input).metadata();
  const needsResize = meta.width > MAX_WIDTH;

  if (ext === ".webp" && !needsResize) {
    after += input.length;
    continue;
  }

  const output = await sharp(input)
    .rotate() // Handy-Fotos richtig herum drehen (EXIF)
    .resize({ width: MAX_WIDTH, withoutEnlargement: true })
    .webp({ quality: QUALITY })
    .toBuffer();

  const target = file.slice(0, -ext.length) + ".webp";
  if (ext !== ".webp") {
    try {
      await fs.access(target);
      // Eine gleichnamige .webp gibt es schon: Original behalten, nichts umbenennen
      after += input.length;
      continue;
    } catch {}
    await fs.unlink(file);
    renames.set(path.relative(SITE, file).split(path.sep).join("/"),
                path.relative(SITE, target).split(path.sep).join("/"));
  }
  await fs.writeFile(target, output);
  after += output.length;
}

if (renames.size) {
  for (const file of await walk(SITE)) {
    if (!file.endsWith(".html")) continue;
    let html = await fs.readFile(file, "utf8");
    let changed = false;
    for (const [from, to] of renames) {
      if (html.includes(from)) {
        html = html.split(from).join(to);
        changed = true;
      }
    }
    if (changed) await fs.writeFile(file, html);
  }
}

const mb = (n) => (n / 1024 / 1024).toFixed(1) + " MB";
console.log(`Bilder: ${mb(before)} -> ${mb(after)}, ${renames.size} nach WebP umgewandelt`);
