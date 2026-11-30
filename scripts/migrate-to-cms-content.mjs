#!/usr/bin/env node
/**
 * One-shot migration: split monolithic _data JSON into CMS-friendly files.
 * Safe to re-run (overwrites destination files).
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, "..");
const DATA = path.join(ROOT, "src/_data");
const CONTENT = path.join(ROOT, "src/content");

function readJson(name) {
  return JSON.parse(fs.readFileSync(path.join(DATA, name), "utf8"));
}

function writeJson(filePath, data) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2) + "\n");
}

function pageKeyFromUrl(urlPath) {
  const map = {
    "/index.html": "home",
    "/biography.html": "biography",
    "/contact-gene.html": "contact",
    "/pbs-tvs-journeys-of-an.html": "pbs",
    "/original-paintings/index.html": "paintings-home",
    "/prints/index.html": "prints-home",
    "/on-the-trail-of-tom-thomson/index.html": "thomson-home",
    "/on-the-trail-of-tom-thomson/project-overview.html": "project-overview",
    "/on-the-trail-of-tom-thomson/videos-from-the-trail/index.html": "videos",
  };
  if (map[urlPath]) return map[urlPath];
  return urlPath
    .replace(/^\//, "")
    .replace(/\.html$/, "")
    .replace(/\/index$/, "")
    .replace(/\//g, "--");
}

function navMeta(series, galleryPath) {
  const paintings = new Set([
    "african-wildlife",
    "north-american-wildlife",
    "various-paintings",
  ]);
  const thomson = new Set([
    "spring-season-paintings",
    "summer-season-paintings",
    "fall-season-paintings",
    "winter-season-paintings",
    "studio-paintings",
    "photos-from-the-trail",
  ]);
  if (paintings.has(series)) {
    const order = [...paintings].indexOf(series);
    return { navGroup: "paintings", navOrder: order + 1 };
  }
  if (thomson.has(series)) {
    const order = [
      "spring-season-paintings",
      "summer-season-paintings",
      "fall-season-paintings",
      "winter-season-paintings",
      "studio-paintings",
      "photos-from-the-trail",
    ].indexOf(series);
    return { navGroup: "thomson", navOrder: order + 1 };
  }
  if (series === "prints") {
    return { navGroup: "prints", navOrder: 1 };
  }
  return { navGroup: "hidden", navOrder: 99 };
}

function kindDefault(series) {
  if (series === "prints") return "print";
  if (series === "photos-from-the-trail") return "photo";
  return "painting";
}

const artworks = readJson("artworks.json");
const photos = readJson("photos.json");
const galleries = readJson("galleries.json");
const pages = readJson("pages.json");

// Build sortOrder from gallery item lists
const sortOrderByKey = new Map();
for (const gal of galleries) {
  (gal.items || []).forEach((item, index) => {
    sortOrderByKey.set(`${gal.series}::${item.slug}`, index + 1);
  });
}

let artCount = 0;
const usedArtFiles = new Set();
for (const art of artworks) {
  const series = art.series || "uncategorized";
  let fileSlug = art.slug;
  let filePath = path.join(CONTENT, "artworks", series, `${fileSlug}.json`);
  if (usedArtFiles.has(filePath)) {
    fileSlug = `${art.slug}--${series}`;
    filePath = path.join(CONTENT, "artworks", series, `${fileSlug}.json`);
  }
  // Unique within series folder: same slug can appear in two series — OK in different folders.
  // Collision only if same series+slug twice (shouldn't happen).
  const seriesKey = `${series}/${art.slug}`;
  if (usedArtFiles.has(seriesKey)) {
    fileSlug = `${art.slug}-${artCount}`;
    filePath = path.join(CONTENT, "artworks", series, `${fileSlug}.json`);
  }
  usedArtFiles.add(seriesKey);

  const record = {
    ...art,
    sortOrder: sortOrderByKey.get(`${series}::${art.slug}`) ?? 999,
  };
  writeJson(filePath, record);
  artCount++;
}

let photoCount = 0;
for (const photo of photos) {
  const series = photo.series || "photos-from-the-trail";
  const record = {
    ...photo,
    sortOrder: sortOrderByKey.get(`${series}::${photo.slug}`) ?? 999,
  };
  writeJson(
    path.join(CONTENT, "photos", series, `${photo.slug}.json`),
    record
  );
  photoCount++;
}

const homepage = readJson("homepage.json");
const teaserBySeries = new Map();
for (const t of homepage.paintingTeasers || []) {
  const series = String(t.href || "")
    .split("/")
    .filter(Boolean)[1];
  if (series) {
    teaserBySeries.set(series, {
      coverSlug: t.coverSlug || "",
      teaserMeta: t.meta || "",
    });
  }
}

let galCount = 0;
for (const gal of galleries) {
  const { navGroup, navOrder } = navMeta(gal.series, gal.path);
  const teaser = teaserBySeries.get(gal.series) || {};
  const record = {
    series: gal.series,
    title: gal.title,
    path: gal.path,
    intro: gal.intro || [],
    navGroup,
    navOrder,
    kindDefault: kindDefault(gal.series),
    coverSlug: teaser.coverSlug || "",
    teaserMeta: teaser.teaserMeta || "",
  };
  writeJson(path.join(CONTENT, "galleries", `${gal.series}.json`), record);
  galCount++;
}

let pageCount = 0;
for (const [urlPath, page] of Object.entries(pages)) {
  const key = pageKeyFromUrl(urlPath);
  const record = {
    key,
    path: urlPath,
    title: page.title || "",
    paragraphs: page.paragraphs || [],
    images: page.images || [],
    videos: page.videos || [],
  };
  writeJson(path.join(CONTENT, "pages", `${key}.json`), record);
  pageCount++;
}

writeJson(path.join(CONTENT, "pages", "teaching.json"), {
  key: "teaching",
  path: "/teaching.html",
  title: "Teaching",
  paragraphs: ["More coming soon."],
  images: [],
  videos: [],
});

// Replace extracted form junk with a short editable intro
writeJson(path.join(CONTENT, "pages", "contact.json"), {
  key: "contact",
  path: "/contact-gene.html",
  title: "Contact Gene",
  paragraphs: [
    "Send a message about paintings, prints, teaching, or the Tom Thomson project. Gene will get back to you by email.",
  ],
  images: [],
  videos: [],
});
pageCount += 2;

console.log(
  `Migrated ${artCount} artworks, ${photoCount} photos, ${galCount} galleries, ${pageCount} pages → src/content/`
);
