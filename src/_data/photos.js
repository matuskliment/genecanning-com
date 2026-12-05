import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import loadGalleries from "./galleries.js";

function refSlug(value) {
  if (value == null || value === "") return "";
  if (typeof value === "object") return refSlug(value.slug ?? value.name ?? value.path ?? "");
  const text = String(value).trim();
  if (!text) return "";
  return text.split("/").pop().replace(/\.json$/i, "");
}

function listSlug(item) {
  if (item && typeof item === "object") return refSlug(item.slug ?? item);
  return refSlug(item);
}

function orderRank(photo, gallery) {
  const list = Array.isArray(gallery?.displayOrder) ? gallery.displayOrder : [];
  const index = list.findIndex((item) => listSlug(item) === photo.slug);
  if (index >= 0) return index;
  const fallback = Number.isFinite(photo.sortOrder) ? photo.sortOrder : 999;
  return 1000000 + fallback;
}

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
    const coverSlug = refSlug(gal?.coverSlug);
    if (coverSlug) photo.cover = photo.slug === coverSlug;
    return photo;
  });
  all.sort(
    (a, b) =>
      orderRank(a, galleryBySeries.get(a.series)) -
        orderRank(b, galleryBySeries.get(b.series)) ||
      (a.slug || "").localeCompare(b.slug || "")
  );
  return all.filter(
    (a) => String(a.status || "").toLowerCase() !== "archived"
  );
}
