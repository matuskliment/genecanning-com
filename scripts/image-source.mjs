/**
 * Resolve artwork/photo source files under img-source/ (and optional Sandvox mirror).
 * Accepts bare filenames or CMS paths like /img-source/foo.jpeg.
 */
import fs from "node:fs";
import path from "node:path";

const MIRROR = "/Users/matuskliment/www.genecanning.com";

/** Normalize CMS or legacy image field to a bare filename. */
export function imageBasename(imageField) {
  if (!imageField) return "";
  let s = String(imageField).trim();
  if (!s) return "";
  // Strip query/hash
  s = s.split("?")[0].split("#")[0];
  // Common CMS prefixes
  s = s.replace(/^\/?img-source\//, "");
  s = s.replace(/^\//, "");
  return path.basename(s);
}

/**
 * @param {string} imageField - bare name or /img-source/... path
 * @param {string} [root=process.cwd()]
 * @returns {string|null} absolute or cwd-relative path that exists
 */
export function resolveImageSource(imageField, root = process.cwd()) {
  const filename = imageBasename(imageField);
  if (!filename) return null;

  const candidates = [
    path.join(root, "img-source", filename),
    path.join(MIRROR, "_Media", filename),
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  // Absolute or relative path as given
  if (fs.existsSync(imageField)) return imageField;
  const joined = path.join(root, imageField);
  if (fs.existsSync(joined)) return joined;
  return null;
}
