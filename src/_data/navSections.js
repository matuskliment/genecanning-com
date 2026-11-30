import galleries from "./galleries.js";

/**
 * Nav entries derived from gallery section metadata (for header menus).
 */
export default function () {
  const list = typeof galleries === "function" ? galleries() : galleries;
  const byGroup = (group) =>
    (list || [])
      .filter((g) => g.navGroup === group)
      .sort((a, b) => (a.navOrder ?? 99) - (b.navOrder ?? 99))
      .map((g) => ({
        label: g.title,
        href: (g.path || "").replace(/index\.html$/, ""),
        series: g.series,
      }));

  return {
    paintings: byGroup("paintings"),
    thomson: byGroup("thomson"),
    prints: byGroup("prints"),
  };
}
