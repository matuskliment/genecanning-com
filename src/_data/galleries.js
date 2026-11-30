import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIR = path.join(__dirname, "../content/galleries");

export default function () {
  if (!fs.existsSync(DIR)) return [];
  const list = fs
    .readdirSync(DIR)
    .filter((n) => n.endsWith(".json"))
    .map((n) => JSON.parse(fs.readFileSync(path.join(DIR, n), "utf8")));

  list.sort((a, b) => {
    const ga = a.navGroup || "hidden";
    const gb = b.navGroup || "hidden";
    if (ga !== gb) return ga.localeCompare(gb);
    return (a.navOrder ?? 99) - (b.navOrder ?? 99) || (a.title || "").localeCompare(b.title || "");
  });
  return list;
}
