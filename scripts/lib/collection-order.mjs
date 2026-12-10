import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));

export const ROOT = path.resolve(here, "../..");

export const ORDER_SERIES = [
  "african-wildlife",
  "north-american-wildlife",
  "various-paintings",
  "spring-season-paintings",
  "summer-season-paintings",
  "fall-season-paintings",
  "winter-season-paintings",
  "studio-paintings",
  "prints",
];

export const COVER_SERIES = ORDER_SERIES.filter((series) => series !== "prints");

function orderPath(series, root) {
  return path.join(root, "src/content/order", `${series}.json`);
}

function galleryPath(series, root) {
  return path.join(root, "src/content/galleries", `${series}.json`);
}

function artworkDir(series, root) {
  return path.join(root, "src/content/artworks", series);
}

function relPath(root, file) {
  return path.relative(root, file).split(path.sep).join("/");
}

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

function git(root, args) {
  try {
    return execFileSync("git", args, {
      cwd: root,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
  } catch {
    return "";
  }
}

export function readWorks(series, root = ROOT) {
  const dir = artworkDir(series, root);
  if (!fs.existsSync(dir)) return [];
  const works = [];
  for (const name of fs.readdirSync(dir)) {
    if (!name.endsWith(".json")) continue;
    const file = path.join(dir, name);
    const data = readJson(file);
    works.push({
      slug: data.slug || name.replace(/\.json$/i, ""),
      title: data.title || "",
      file,
      sortOrder: data.sortOrder ?? 999,
      cover: data.cover === true,
      hasCover: Object.prototype.hasOwnProperty.call(data, "cover"),
    });
  }
  return works;
}

export function readOrderItems(series, root = ROOT) {
  const file = orderPath(series, root);
  if (!fs.existsSync(file)) return null;
  const data = readJson(file);
  const items = [];
  const seen = new Set();
  for (const item of data.paintings || []) {
    const slug = item && item.slug;
    if (!slug || seen.has(slug)) continue;
    seen.add(slug);
    items.push({ slug, title: (item && item.title) || "" });
  }
  return items;
}

export function readOrderSlugs(series, root = ROOT) {
  const items = readOrderItems(series, root);
  if (!items) return null;
  return items.map((item) => item.slug);
}

export function orderIndexBySeries(root = ROOT) {
  const map = new Map();
  for (const series of ORDER_SERIES) {
    const slugs = readOrderSlugs(series, root);
    if (!slugs) continue;
    const index = new Map();
    slugs.forEach((slug, i) => {
      if (!index.has(slug)) index.set(slug, i);
    });
    map.set(series, index);
  }
  return map;
}

function bySortThenSlug(a, b) {
  return (a.sortOrder ?? 999) - (b.sortOrder ?? 999) || a.slug.localeCompare(b.slug);
}

export function syncedOrderItems(series, root = ROOT) {
  const works = readWorks(series, root);
  const known = new Map(works.map((work) => [work.slug, work]));
  const current = readOrderSlugs(series, root) || [];
  const items = [];
  const seen = new Set();
  for (const slug of current) {
    const work = known.get(slug);
    if (!work || seen.has(slug)) continue;
    seen.add(slug);
    items.push({ slug: work.slug, title: work.title || "" });
  }
  const missing = works.filter((work) => !seen.has(work.slug)).sort(bySortThenSlug);
  for (const work of missing) items.push({ slug: work.slug, title: work.title || "" });
  return items;
}

export function syncedOrderSlugs(series, root = ROOT) {
  return syncedOrderItems(series, root).map((item) => item.slug);
}

function coverTurnedOn(diff) {
  if (!diff) return false;
  let addedTrue = false;
  let removedTrue = false;
  for (const line of diff.split("\n")) {
    if (line.startsWith("+++") || line.startsWith("---")) continue;
    if (line.startsWith("+") && /"cover"\s*:\s*true\b/.test(line)) addedTrue = true;
    if (line.startsWith("-") && /"cover"\s*:\s*true\b/.test(line)) removedTrue = true;
  }
  return addedTrue && !removedTrue;
}

function diffFor(root, rel, range) {
  return git(root, ["diff", "--unified=3", ...range, "--", rel]);
}

function coverJustTurnedOn(root, rel) {
  if (coverTurnedOn(diffFor(root, rel, ["HEAD"]))) return true;
  if (coverTurnedOn(diffFor(root, rel, ["HEAD^", "HEAD"]))) return true;
  return false;
}

function turnedOnSlugs(marked, root) {
  const names = [
    ...git(root, ["diff", "--name-only", "HEAD^", "HEAD"]).split("\n"),
    ...git(root, ["diff", "--name-only", "HEAD"]).split("\n"),
  ]
    .map((line) => line.trim())
    .filter(Boolean);
  const byRel = new Map(marked.map((work) => [relPath(root, work.file), work]));
  const turned = [];
  const seen = new Set();
  for (const rel of names) {
    const work = byRel.get(rel);
    if (!work || seen.has(work.slug)) continue;
    if (!coverJustTurnedOn(root, rel)) continue;
    seen.add(work.slug);
    turned.push(work.slug);
  }
  for (const work of marked) {
    if (seen.has(work.slug)) continue;
    const rel = relPath(root, work.file);
    if (!coverJustTurnedOn(root, rel)) continue;
    seen.add(work.slug);
    turned.push(work.slug);
  }
  return turned;
}

export function pickCoverSlug(series, works, root = ROOT) {
  const marked = works.filter((work) => work.cover);
  if (!marked.length) return "";
  if (marked.length === 1) return marked[0].slug;
  const turned = turnedOnSlugs(marked, root);
  if (turned.length) return turned[turned.length - 1];
  const galleryFile = galleryPath(series, root);
  if (fs.existsSync(galleryFile)) {
    const gallery = readJson(galleryFile);
    if (gallery.coverSlug && marked.some((work) => work.slug === gallery.coverSlug)) {
      return gallery.coverSlug;
    }
  }
  const order = readOrderSlugs(series, root) || [];
  for (const slug of order) {
    if (marked.some((work) => work.slug === slug)) return slug;
  }
  return [...marked].sort(bySortThenSlug)[0].slug;
}

export function pickCoverSlugForArts(series, arts, root = ROOT) {
  const marked = (arts || []).filter((art) => art && art.series === series && art.cover);
  if (!marked.length) return "";
  if (marked.length === 1) return marked[0].slug;
  const files = new Map(readWorks(series, root).map((work) => [work.slug, work.file]));
  const works = marked.map((art) => ({
    slug: art.slug,
    file: files.get(art.slug),
    sortOrder: art.sortOrder ?? 999,
    cover: true,
  }));
  return pickCoverSlug(series, works.filter((work) => work.file), root);
}

function writeOrderFile(series, items, root) {
  const file = orderPath(series, root);
  const next = `${JSON.stringify({ paintings: items }, null, 2)}\n`;
  const current = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "";
  if (current === next) return false;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, next);
  return true;
}

function clearCover(file) {
  const raw = fs.readFileSync(file, "utf8");
  const data = JSON.parse(raw);
  if (!Object.prototype.hasOwnProperty.call(data, "cover")) return false;
  let next = raw.replace(/\r?\n[ \t]*"cover"\s*:\s*(?:true|false),?[ \t]*/, "");
  next = next.replace(/,(\s*\r?\n\s*})/g, "$1");
  JSON.parse(next);
  if (!next.endsWith("\n")) next += "\n";
  if (next === raw) {
    throw new Error(`Could not remove cover in ${file}`);
  }
  fs.writeFileSync(file, next);
  return true;
}

const PAINTING_TEASERS = {
  "african-wildlife": "african",
  "north-american-wildlife": "northAmerican",
  "various-paintings": "various",
};

const SEASON_CARDS = {
  "spring-season-paintings": "spring",
  "summer-season-paintings": "summer",
  "fall-season-paintings": "fall",
  "winter-season-paintings": "winter",
};

function writeGalleryCover(series, slug, title, root) {
  const file = galleryPath(series, root);
  if (!fs.existsSync(file)) return false;
  const raw = fs.readFileSync(file, "utf8");
  const data = JSON.parse(raw);
  const nextSlug = slug || "";
  const nextTitle = title || "";
  if ((data.coverSlug || "") === nextSlug && (data.coverTitle || "") === nextTitle) return false;
  let next = raw.replace(
    /("coverSlug"\s*:\s*)"(?:[^"\\]|\\.)*"/,
    `$1${JSON.stringify(nextSlug)}`
  );
  if (/"coverTitle"\s*:/.test(next)) {
    next = next.replace(
      /("coverTitle"\s*:\s*)"(?:[^"\\]|\\.)*"/,
      `$1${JSON.stringify(nextTitle)}`
    );
  } else {
    next = next.replace(
      /("coverSlug"\s*:\s*"(?:[^"\\]|\\.)*")/,
      `$1,\n  "coverTitle": ${JSON.stringify(nextTitle)}`
    );
  }
  if (next === raw) {
    throw new Error(`Could not update cover in ${file}`);
  }
  JSON.parse(next);
  fs.writeFileSync(file, next);
  return true;
}

function writeDataFile(file, data) {
  const next = `${JSON.stringify(data, null, 2)}\n`;
  const current = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "";
  if (current === next) return false;
  fs.writeFileSync(file, next);
  return true;
}

function syncCoverMirrors(series, cover, { write, root }) {
  const galleryFile = galleryPath(series, root);
  if (!fs.existsSync(galleryFile)) return [];
  const gallery = readJson(galleryFile);
  const changed = [];
  const teaserKey = PAINTING_TEASERS[series];
  if (teaserKey) {
    const file = path.join(root, "src/_data/homepage.json");
    const data = readJson(file);
    const teaser = data.paintingTeasers && data.paintingTeasers[teaserKey];
    if (teaser) {
      const nextTitle = gallery.title || "";
      const nextMeta = gallery.teaserMeta || "";
      const nextSlug = cover.slug || "";
      const nextCoverTitle = cover.title || "";
      const same =
        teaser.title === nextTitle &&
        (teaser.meta || "") === nextMeta &&
        (teaser.coverSlug || "") === nextSlug &&
        (teaser.coverTitle || "") === nextCoverTitle;
      if (!same) {
        if (write) {
          teaser.title = nextTitle;
          teaser.meta = nextMeta;
          teaser.coverSlug = nextSlug;
          teaser.coverTitle = nextCoverTitle;
          writeDataFile(file, data);
        }
        changed.push(relPath(root, file));
      }
    }
  }
  const seasonKey = SEASON_CARDS[series];
  if (seasonKey) {
    const file = path.join(root, "src/_data/thomsonHub.json");
    const data = readJson(file);
    const season = data.seasons && data.seasons[seasonKey];
    if (season) {
      const nextSlug = cover.slug || "";
      const nextCoverTitle = cover.title || "";
      const same =
        (season.coverSlug || "") === nextSlug &&
        (season.coverTitle || "") === nextCoverTitle;
      if (!same) {
        if (write) {
          season.coverSlug = nextSlug;
          season.coverTitle = nextCoverTitle;
          writeDataFile(file, data);
        }
        changed.push(relPath(root, file));
      }
    }
  }
  return changed;
}

export function normalizeSeries(series, { write = false, root = ROOT } = {}) {
  const changed = [];
  const items = syncedOrderItems(series, root);
  const current = readOrderItems(series, root);
  const orderSame =
    current &&
    current.length === items.length &&
    current.every(
      (item, i) => item.slug === items[i].slug && item.title === items[i].title
    );
  if (!orderSame) {
    if (write) writeOrderFile(series, items, root);
    changed.push(relPath(root, orderPath(series, root)));
  }

  if (!COVER_SERIES.includes(series)) return changed;

  const works = readWorks(series, root);
  const winner = pickCoverSlug(series, works, root);
  const winnerTitle = works.find((work) => work.slug === winner)?.title || "";
  for (const work of works) {
    if (work.slug === winner || !work.hasCover) continue;
    if (write) clearCover(work.file);
    changed.push(relPath(root, work.file));
  }
  const galleryFile = galleryPath(series, root);
  if (fs.existsSync(galleryFile)) {
    const gallery = readJson(galleryFile);
    const slugChanged = (gallery.coverSlug || "") !== (winner || "");
    const titleChanged = (gallery.coverTitle || "") !== winnerTitle;
    if (slugChanged || titleChanged) {
      if (write) writeGalleryCover(series, winner, winnerTitle, root);
      changed.push(relPath(root, galleryFile));
    }
    changed.push(
      ...syncCoverMirrors(
        series,
        { slug: winner || "", title: winnerTitle },
        { write, root }
      )
    );
  }
  return changed;
}

export function normalizeAll({ write = false, root = ROOT } = {}) {
  const changed = [];
  for (const series of ORDER_SERIES) {
    changed.push(...normalizeSeries(series, { write, root }));
  }
  return changed;
}
