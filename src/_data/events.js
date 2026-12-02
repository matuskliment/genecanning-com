import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadEvents } from "../../scripts/journal.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

export default function () {
  return loadEvents(root);
}
