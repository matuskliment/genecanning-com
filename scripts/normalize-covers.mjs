import { normalizeAll } from "./lib/collection-order.mjs";

const write = process.argv.includes("--write");
const changed = normalizeAll({ write });

if (!changed.length) {
  console.log("No changes");
} else if (write) {
  console.log(`Updated ${changed.length} file(s):`);
  for (const file of changed) console.log(`  ${file}`);
} else {
  console.log(`Would update ${changed.length} file(s):`);
  for (const file of changed) console.log(`  ${file}`);
}
