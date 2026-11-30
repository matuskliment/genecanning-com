import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import loadGalleries from "./galleries.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIR = path.join(__dirname, "../content/photos");

function readAllJson(dir, list = []) {
  if (!fs.existsSync(dir)) return list;
  for (const name of fs.readdirSync(dir).sort()) {
    const full = path.join(dir, name);
    const st = fs.statSync(full);
    if (st.isDirectory()) readAllJson(full, list);
    else if (name.endsWith(".json")) {
      const data = JSON.parse(fs.readFileSync(full, "utf8"));
      const fileSlug = name.replace(/\.json$/i, "");
      const folderSeries = path.basename(path.dirname(full));
      if (!data.slug) data.slug = fileSlug;
      if (!data.series) data.series = folderSeries || "photos-from-the-trail";
      list.push(data);
    }
  }
  return list;
}

export default function () {
  const galleryBySeries = new Map(
    (typeof loadGalleries === "function" ? loadGalleries() : []).map((g) => [
      g.series,
      g,
    ])
  );
  const all = readAllJson(DIR).map((photo) => {
    const gal = galleryBySeries.get(photo.series);
    if (gal) {
      if (!photo.galleryPath) photo.galleryPath = gal.path;
      if (!photo.oldPath && photo.slug) {
        const base = String(gal.path || "").replace(/index\.html$/, "");
        photo.oldPath = `${base}${photo.slug}.html`;
      }
    }
    if (!photo.kind) photo.kind = "photo";
    return photo;
  });
  all.sort(
    (a, b) =>
      (a.sortOrder ?? 999) - (b.sortOrder ?? 999) ||
      (a.slug || "").localeCompare(b.slug || "")
  );
  return all.filter(
    (a) => String(a.status || "").toLowerCase() !== "archived"
  );
}
