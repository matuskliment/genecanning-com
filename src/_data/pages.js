import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIR = path.join(__dirname, "../content/pages");

/**
 * Rebuild the legacy URL-keyed pages object for templates:
 * pages['/biography.html'].paragraphs
 */
export default function () {
  const out = {};
  if (!fs.existsSync(DIR)) return out;
  for (const name of fs.readdirSync(DIR)) {
    if (!name.endsWith(".json")) continue;
    const page = JSON.parse(fs.readFileSync(path.join(DIR, name), "utf8"));
    if (!page.path) continue;
    out[page.path] = {
      title: page.title || "",
      paragraphs: page.paragraphs || [],
      images: page.images || [],
      videos: page.videos || [],
      signOff: page.signOff || "",
      openingLine: page.openingLine || "",
      wordsHeading: page.wordsHeading || "",
      emailNote: page.emailNote || "",
      wordCount: page.wordCount,
      key: page.key || name.replace(/\.json$/, ""),
    };
  }
  return out;
}
