import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const galleriesDir = path.join(root, "src/content/galleries");
const artworkDir = path.join(root, "src/content/artworks");
const photoDir = path.join(root, "src/content/photos");

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

function slugOf(item) {
  if (item == null || item === "") return "";
  if (typeof item === "object") return slugOf(item.slug ?? item.name ?? item.path ?? "");
  const text = String(item).trim();
  if (!text) return "";
  return text.split("/").pop().replace(/\.json$/i, "");
}

function setSortOrder(file, n) {
  const raw = fs.readFileSync(file, "utf8");
  const data = JSON.parse(raw);
  if (data.sortOrder === n) return false;
  let next;
  if (/"sortOrder"\s*:/.test(raw)) {
    next = raw.replace(/"sortOrder"\s*:\s*-?\d+(?:\.\d+)?/, `"sortOrder": ${n}`);
  } else {
    data.sortOrder = n;
    next = JSON.stringify(data, null, 2) + "\n";
  }
  if (next === raw) return false;
  fs.writeFileSync(file, next);
  return true;
}

let changed = 0;
for (const name of fs.readdirSync(galleriesDir).filter((n) => n.endsWith(".json"))) {
  const gallery = readJson(path.join(galleriesDir, name));
  const series = gallery.series;
  if (!series || !Array.isArray(gallery.displayOrder)) continue;
  let folder = path.join(artworkDir, series);
  if (!fs.existsSync(folder)) folder = path.join(photoDir, series);
  if (!fs.existsSync(folder)) continue;

  const files = new Map();
  for (const fileName of fs.readdirSync(folder).filter((n) => n.endsWith(".json"))) {
    const full = path.join(folder, fileName);
    const data = readJson(full);
    const slug = data.slug || fileName.replace(/\.json$/i, "");
    files.set(slug, { full, sortOrder: Number.isFinite(data.sortOrder) ? data.sortOrder : 999 });
  }

  const listed = [];
  const seen = new Set();
  for (const item of gallery.displayOrder) {
    const slug = slugOf(item);
    if (!slug || seen.has(slug) || !files.has(slug)) continue;
    seen.add(slug);
    listed.push(slug);
  }
  const rest = [...files.keys()]
    .filter((slug) => !seen.has(slug))
    .sort((a, b) => files.get(a).sortOrder - files.get(b).sortOrder || a.localeCompare(b));

  [...listed, ...rest].forEach((slug, index) => {
    if (setSortOrder(files.get(slug).full, index + 1)) changed += 1;
  });
}

console.log(changed ? `Updated ${changed} order numbers.` : "Order numbers already match.");
