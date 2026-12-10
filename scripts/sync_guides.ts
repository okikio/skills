import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { GuideRegistrySchema } from "../src/corpus.ts";
import * as guides from "../src/guides.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
if (Deno.args.some((arg) => arg !== "--write")) {
  throw new Error("Usage: sync_guides.ts [--write]; default is check only");
}
const registry = GuideRegistrySchema.parse(
  JSON.parse(await Deno.readTextFile(join(root, "evals/guides.json"))),
);
if (Deno.args.includes("--write")) await guides.sync(root, registry);
const failures = await guides.check(root, registry);
if (failures.length) {
  console.error(failures.join("\n"));
  Deno.exit(1);
}
console.log(
  `Verified ${registry.guides.length} canonical guides and their portable copies.`,
);
