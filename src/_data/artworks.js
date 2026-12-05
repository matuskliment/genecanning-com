import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import loadGalleries from "./galleries.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIR = path.join(__dirname, "../content/artworks");

function slugify(input) {
  return String(input || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

function mediumKeyFrom(medium) {
  if (!medium) return "";
  const m = String(medium).toLowerCase();
  if (/\boil\b/.test(m)) return "oil";
  if (/\bacrylic\b/.test(m)) return "acrylic";
  if (/\bgraphite\b/.test(m)) return "graphite";
  return "";
}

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
      if (!data.series) data.series = folderSeries;
      // If CMS saved series as a path somehow, keep the folder as source of truth
      if (data.series && data.series.includes("/")) {
        data.series = folderSeries;
      }
      list.push(data);
    }
  }
  return list;
}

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

function orderRank(art, gallery) {
  const list = Array.isArray(gallery?.displayOrder) ? gallery.displayOrder : [];
  const index = list.findIndex((item) => listSlug(item) === art.slug);
  if (index >= 0) return index;
  const fallback = Number.isFinite(art.sortOrder) ? art.sortOrder : 999;
  return 1000000 + fallback;
}

function enrich(art, galleryBySeries) {
  const gal = galleryBySeries.get(art.series);
  if (!art.kind) {
    art.kind = gal?.kindDefault || (art.series === "prints" ? "print" : "painting");
  }
  if (!art.mediumKey) art.mediumKey = mediumKeyFrom(art.medium);
  if (!art.slug && art.title) art.slug = slugify(art.title);
  if (gal) {
    if (!art.galleryPath) art.galleryPath = gal.path;
    if (!art.oldPath && art.slug) {
      const base = String(gal.path || "").replace(/index\.html$/, "");
      art.oldPath = `${base}${art.slug}.html`;
    }
  }
  if (art.status == null || art.status === "") art.status = "available";
  const coverSlug = refSlug(gal?.coverSlug);
  if (coverSlug) art.cover = art.slug === coverSlug;
  return art;
}

export default function () {
  const galleryBySeries = new Map(
    (typeof loadGalleries === "function" ? loadGalleries() : []).map((g) => [
      g.series,
      g,
    ])
  );
  const all = readAllJson(DIR).map((a) => enrich(a, galleryBySeries));
  all.sort((a, b) => {
    const sa = a.series || "";
    const sb = b.series || "";
    if (sa !== sb) return sa.localeCompare(sb);
    return (
      orderRank(a, galleryBySeries.get(sa)) - orderRank(b, galleryBySeries.get(sb)) ||
      (a.slug || "").localeCompare(b.slug || "")
    );
  });
  return all.filter(
    (a) => String(a.status || "").toLowerCase() !== "archived"
  );
}
