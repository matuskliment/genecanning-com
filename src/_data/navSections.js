import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import galleries from "./galleries.js";

const videosFile = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "../content/pages/videos.json"
);

function navItem(entry) {
  return {
    label: entry.title,
    href: (entry.path || "").replace(/index\.html$/, ""),
    series: entry.series,
    navOrder: entry.navOrder ?? 99,
  };
}

function videosNav() {
  if (!fs.existsSync(videosFile)) return null;
  const page = JSON.parse(fs.readFileSync(videosFile, "utf8"));
  if (page.navOrder == null || !page.path || !page.title) return null;
  return navItem({ ...page, series: "videos-from-the-trail" });
}

/**
 * Nav entries derived from gallery section metadata (for header menus).
 */
export default function () {
  const list = typeof galleries === "function" ? galleries() : galleries;
  const byGroup = (group) =>
    (list || [])
      .filter((g) => g.navGroup === group)
      .map(navItem)
      .sort((a, b) => a.navOrder - b.navOrder)
      .map(({ label, href, series }) => ({ label, href, series }));

  const thomson = (list || [])
    .filter((g) => g.navGroup === "thomson")
    .map(navItem);
  const videos = videosNav();
  if (videos) thomson.push(videos);
  thomson.sort((a, b) => a.navOrder - b.navOrder);

  return {
    paintings: byGroup("paintings"),
    thomson: thomson.map(({ label, href, series }) => ({ label, href, series })),
    prints: byGroup("prints"),
  };
}
