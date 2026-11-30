#!/usr/bin/env node
/**
 * Normalize image fields for Pages CMS previews:
 * - store as /img-source/{filename}
 * - remap missing Sandvox thumbs (_128_hr, _med_hr, …) to files that exist
 * Safe to re-run.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { imageBasename } from "./image-source.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, "..");
const IMG_DIR = path.join(ROOT, "img-source");
const PREFIX = "/img-source/";

const imgFiles = fs.readdirSync(IMG_DIR).filter((n) => !n.startsWith("."));
const imgSet = new Set(imgFiles);
const imgLower = new Map(imgFiles.map((n) => [n.toLowerCase(), n]));

function variants(name) {
  const base = imageBasename(name);
  if (!base) return [];
  const ext = path.extname(base);
  const stem = base.slice(0, -ext.length || undefined);
  const out = new Set([base]);

  const stems = new Set([stem]);
  const add = (s) => {
    if (s) stems.add(s);
  };

  for (const s of [...stems]) {
    add(s.replace(/_\d+_hr$/i, ""));
    add(s.replace(/_med_hr$/i, ""));
    add(s.replace(/_med$/i, ""));
    add(s.replace(/_hr$/i, ""));
    add(s.replace(/-?\d+$/i, "")); // trailing -2 / 2
    add(s.replace(/_web$/i, ""));
    add(s.replace(/-origin$/i, ""));
    add(s.replace(/-cropped$/i, ""));
    add(s.replace(/_low[_-]?rez$/i, ""));
    add(s.replace(/-low-rez$/i, ""));
    add(s.replace(/-print-\d+$/i, ""));
  }

  for (const s of stems) {
    out.add(s + ext);
    out.add(s + ".jpeg");
    out.add(s + ".jpg");
    out.add(s + ".png");
  }
  return [...out];
}

function findExisting(name) {
  for (const v of variants(name)) {
    if (imgSet.has(v)) return v;
    const hit = imgLower.get(v.toLowerCase());
    if (hit) return hit;
  }

  // Prefix match: washday_128_hr → washday.jpeg
  const base = imageBasename(name);
  if (!base) return null;
  const stem = base.replace(/\.[^.]+$/, "").toLowerCase();
  const stemCore = stem
    .replace(/_\d+_hr$/i, "")
    .replace(/_med_hr$/i, "")
    .replace(/_med$/i, "")
    .replace(/_web$/i, "");
  const candidates = imgFiles.filter((f) => {
    const fsStem = f.replace(/\.[^.]+$/, "").toLowerCase();
    return (
      fsStem === stemCore ||
      fsStem.startsWith(stemCore + "-") ||
      fsStem.startsWith(stemCore + "_") ||
      stemCore.startsWith(fsStem)
    );
  });
  if (candidates.length === 1) return candidates[0];
  if (candidates.length > 1) {
    // Prefer exact-ish shortest stem
    candidates.sort((a, b) => a.length - b.length);
    return candidates[0];
  }
  return null;
}

function toCmsPath(filename) {
  return PREFIX + filename;
}

function normalizeValue(raw, { fallback } = {}) {
  if (raw == null || raw === "") {
    if (fallback) {
      const fb = findExisting(fallback) || imageBasename(fallback);
      return fb && imgSet.has(fb) ? toCmsPath(fb) : raw;
    }
    return raw;
  }
  const found = findExisting(raw);
  if (found) return toCmsPath(found);
  if (fallback) {
    const fb = findExisting(fallback);
    if (fb) return toCmsPath(fb);
  }
  // Leave as CMS-prefixed basename even if missing (rare) so format is consistent
  const base = imageBasename(raw);
  return base ? toCmsPath(base) : raw;
}

function walkJsonFiles(dir, acc = []) {
  if (!fs.existsSync(dir)) return acc;
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    const st = fs.statSync(full);
    if (st.isDirectory()) walkJsonFiles(full, acc);
    else if (name.endsWith(".json")) acc.push(full);
  }
  return acc;
}

const IMAGE_KEYS = new Set([
  "image",
  "thumb",
  "file",
  "heroImage",
  "homeHero",
  "thomsonTeaser",
]);

let filesTouched = 0;
let fieldsChanged = 0;
let unresolved = [];

function normalizeObject(obj, filePath) {
  if (!obj || typeof obj !== "object") return false;
  let changed = false;

  if (Array.isArray(obj)) {
    for (const item of obj) {
      if (normalizeObject(item, filePath)) changed = true;
    }
    return changed;
  }

  // Prefer remapping thumb → image when thumb file missing
  if ("image" in obj || "thumb" in obj || "file" in obj) {
    if ("image" in obj && obj.image) {
      const next = normalizeValue(obj.image);
      if (next !== obj.image) {
        obj.image = next;
        changed = true;
        fieldsChanged++;
      }
    }
    if ("thumb" in obj) {
      const next = normalizeValue(obj.thumb, {
        fallback: obj.image || "",
      });
      if (next !== obj.thumb) {
        obj.thumb = next;
        changed = true;
        fieldsChanged++;
      }
      const thumbBase = imageBasename(obj.thumb);
      if (thumbBase && !imgSet.has(thumbBase)) {
        unresolved.push({ file: filePath, field: "thumb", value: obj.thumb });
      }
    }
    if ("file" in obj && obj.file) {
      const next = normalizeValue(obj.file);
      if (next !== obj.file) {
        obj.file = next;
        changed = true;
        fieldsChanged++;
      }
      const fileBase = imageBasename(obj.file);
      if (fileBase && !imgSet.has(fileBase)) {
        unresolved.push({ file: filePath, field: "file", value: obj.file });
      }
    }
  }

  for (const [key, val] of Object.entries(obj)) {
    if (IMAGE_KEYS.has(key) && typeof val === "string" && key !== "image" && key !== "thumb" && key !== "file") {
      const next = normalizeValue(val);
      if (next !== val) {
        obj[key] = next;
        changed = true;
        fieldsChanged++;
      }
      const base = imageBasename(obj[key]);
      if (base && !imgSet.has(base)) {
        unresolved.push({ file: filePath, field: key, value: obj[key] });
      }
    } else if (val && typeof val === "object") {
      if (normalizeObject(val, filePath)) changed = true;
    }
  }
  return changed;
}

const targets = [
  ...walkJsonFiles(path.join(ROOT, "src/content")),
  path.join(ROOT, "src/_data/siteImages.json"),
  path.join(ROOT, "src/_data/thomsonHub.json"),
  path.join(ROOT, "src/_data/homepage.json"),
].filter((f) => fs.existsSync(f));

for (const file of targets) {
  const raw = fs.readFileSync(file, "utf8");
  const data = JSON.parse(raw);
  const changed = normalizeObject(data, path.relative(ROOT, file));
  if (changed) {
    fs.writeFileSync(file, JSON.stringify(data, null, 2) + "\n");
    filesTouched++;
  }
}

console.log(
  `Normalized ${fieldsChanged} image fields across ${filesTouched} files.`
);
if (unresolved.length) {
  console.log(`Still unresolved (${unresolved.length}):`);
  for (const u of unresolved.slice(0, 30)) {
    console.log(`  ${u.file} ${u.field}=${u.value}`);
  }
  if (unresolved.length > 30) console.log(`  … +${unresolved.length - 30} more`);
  process.exitCode = 1;
} else {
  console.log("All image fields resolve to files in img-source/.");
}
