import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import loadGalleries from "./galleries.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIR = path.join(__dirname, "../content/artworks");

function readAllJson(dir, list = []) {
  if (!fs.existsSync(dir)) return list;
  for (const name of fs.readdirSync(dir).sort()) {
    const full = path.join(dir, name);
    const st = fs.statSync(full);
    if (st.isDirectory()) readAllJson(full, list);
    else if (name.endsWith(".json")) {
      list.push(JSON.parse(fs.readFileSync(full, "utf8")));
    }
  }
  return list;
}

function enrichPaths(art, galleryBySeries) {
  const gal = galleryBySeries.get(art.series);
  if (gal) {
    if (!art.galleryPath) art.galleryPath = gal.path;
    if (!art.oldPath && art.slug) {
      const base = String(gal.path || "").replace(/index\.html$/, "");
      art.oldPath = `${base}${art.slug}.html`;
    }
  }
  if (!art.kind && gal?.kindDefault) art.kind = gal.kindDefault;
  return art;
}

export default function () {
  const galleryBySeries = new Map(
    (typeof loadGalleries === "function" ? loadGalleries() : []).map((g) => [
      g.series,
      g,
    ])
  );
  const all = readAllJson(DIR).map((a) => enrichPaths(a, galleryBySeries));
  all.sort((a, b) => {
    const sa = a.series || "";
    const sb = b.series || "";
    if (sa !== sb) return sa.localeCompare(sb);
    return (
      (a.sortOrder ?? 999) - (b.sortOrder ?? 999) ||
      (a.slug || "").localeCompare(b.slug || "")
    );
  });
  // Public catalog: hide archived. CMS still edits the files on disk.
  return all.filter(
    (a) => String(a.status || "").toLowerCase() !== "archived"
  );
}
