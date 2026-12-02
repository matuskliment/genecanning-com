import fs from "node:fs";
import path from "node:path";
import {
  formatWhen,
  isoDate,
  isUpcoming,
  torontoToday,
} from "../src/assets/js/ontario-date.js";

function imagePath(value) {
  if (!value) return "";
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return "";
    return trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  }
  if (typeof value === "object") {
    return imagePath(value.src || value.path || value.url || "");
  }
  return "";
}

function paragraphsOf(value) {
  if (!Array.isArray(value)) return [];
  return value.map((paragraph) => String(paragraph || "").trim()).filter(Boolean);
}

function safeLink(value) {
  const raw = String(value || "").trim();
  if (!raw) return "";
  const withScheme = /^https?:\/\//i.test(raw)
    ? raw
    : /^[\w.-]+\.[a-z]{2,}([/:?#].*)?$/i.test(raw)
      ? `https://${raw}`
      : "";
  if (!withScheme) return "";
  try {
    const url = new URL(withScheme);
    if (url.protocol !== "http:" && url.protocol !== "https:") return "";
    return url.href;
  } catch {
    return "";
  }
}

function linkLabel(href) {
  try {
    const url = new URL(href);
    const host = url.hostname.replace(/^www\./, "");
    const pathName = url.pathname === "/" ? "" : url.pathname.replace(/\/$/, "");
    const shown = `${host}${pathName}${url.search}`;
    return shown.length > 64 ? `${shown.slice(0, 61)}…` : shown;
  } catch {
    return href;
  }
}

function readEntries(dir) {
  if (!fs.existsSync(dir)) return [];
  const entries = [];
  for (const name of fs.readdirSync(dir)) {
    if (!name.endsWith(".json")) continue;
    const full = path.join(dir, name);
    if (!fs.statSync(full).isFile()) continue;
    let data;
    try {
      data = JSON.parse(fs.readFileSync(full, "utf8"));
    } catch {
      continue;
    }
    const slug = name.replace(/\.json$/i, "");
    if (!slug || slug.startsWith(".")) continue;
    entries.push({ data, slug });
  }
  return entries;
}

function baseEntry(data, slug, section) {
  const title = String(data.title || "").trim() || slug;
  const date = isoDate(data.date);
  const paragraphs = paragraphsOf(data.paragraphs);
  return {
    title,
    slug,
    url: `/${section}/${slug}/`,
    date,
    image: imagePath(data.image),
    imageAlt: String(data.imageAlt || "").trim() || title,
    paragraphs,
    summary: paragraphs[0] || "",
  };
}

export function loadBlog(root) {
  const posts = readEntries(path.join(root, "src/content/blog")).map(({ data, slug }) => {
    const post = baseEntry(data, slug, "blog");
    post.when = formatWhen(post.date, post.date);
    return post;
  });
  posts.sort((a, b) => {
    if (!a.date && !b.date) return a.title.localeCompare(b.title);
    if (!a.date) return 1;
    if (!b.date) return -1;
    return b.date.localeCompare(a.date) || a.title.localeCompare(b.title);
  });
  return posts;
}

export function loadEvents(root, today = torontoToday()) {
  const events = readEntries(path.join(root, "src/content/events")).map(({ data, slug }) => {
    const event = baseEntry(data, slug, "events");
    const end = isoDate(data.endDate);
    event.end = end && event.date && end < event.date ? event.date : end || event.date;
    event.when = formatWhen(event.date, event.end);
    event.location = String(data.location || "").trim();
    event.link = safeLink(data.link);
    event.linkLabel = event.link ? linkLabel(event.link) : "";
    event.upcoming = isUpcoming(event.end, today);
    return event;
  });

  const byStart = (a, b) =>
    a.date.localeCompare(b.date) || a.end.localeCompare(b.end) || a.title.localeCompare(b.title);
  const byRecent = (a, b) =>
    b.end.localeCompare(a.end) || b.date.localeCompare(a.date) || a.title.localeCompare(b.title);

  return {
    all: events,
    upcoming: events.filter((event) => event.upcoming).sort(byStart),
    past: events.filter((event) => !event.upcoming).sort(byRecent),
  };
}
