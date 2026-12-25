import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { strictOptions } from "../src/args.ts";
import * as documentation from "../src/documentation.ts";
import { LayoutSchema } from "../src/documentation.ts";

/** Validate the selected artifact layout before reading any guidance directory. */
const selected = strictOptions(["layout"]);
const layout = LayoutSchema.parse(
  selected.layout ?? "collection",
);
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const report = await documentation.check(root, layout);
for (const issue of report.issues) {
  console.error(`${issue.path}:${issue.line}: ${issue.rule}: ${issue.message}`);
}
console.log(
  `Inspected ${report.documents} documents and ${report.examples} examples; ` +
    `${report.counterexamples} labeled counterexamples, ` +
    `${report.invalidExamples} explained syntax failures, ` +
    `${report.issues.length} issues.`,
);
if (report.issues.length > 0) Deno.exit(1);
