import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import { EvalCaseSchema } from "../../../src/corpus.ts";
import { walkFiles } from "../../../src/files.ts";
import * as hash from "../../../src/hash.ts";

const directory = dirname(fileURLToPath(import.meta.url));
const root = join(directory, "../../..");
const DigestSchema = z.string().regex(/^[a-f0-9]{64}$/);
const PriorLockSchema = z.strictObject({
  kind: z.literal("prior-case-integrity-lock"),
  notAnAggregateReport: z.literal(true),
  cases: z.record(z.string(), DigestSchema),
});
const FixtureLockSchema = z.strictObject({
  schemaVersion: z.literal(1),
  fixtures: z.array(z.strictObject({
    fixture: z.string().regex(/^utility-remediation-[a-z-]+$/),
    files: z.record(z.string(), DigestSchema),
  })).length(18),
});
const HeldoutLockSchema = z.strictObject({
  schemaVersion: z.literal(1),
  lockedAt: z.string(),
  cases: z.record(z.string(), DigestSchema),
  fixtureLockSha256: DigestSchema,
  rule: z.string(),
  preflightCorrection: z.string(),
});
/** Match the lock's sorted-key compact JSON encoding without schema defaults. */
function canonical(value: unknown): string {
  return JSON.stringify(
    value,
    (_key, item: unknown) =>
      item !== null && typeof item === "object" && !Array.isArray(item)
        ? Object.fromEntries(
          Object.entries(item).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0),
        )
        : item,
  );
}
const cases = new Map<string, unknown>();
for await (const path of walkFiles(join(root, "evals/cases"))) {
  if (!path.endsWith(".json")) continue;
  const file = z.strictObject({
    schemaVersion: z.literal(2),
    cases: z.array(z.unknown()),
  }).parse(JSON.parse(await Deno.readTextFile(path)));
  for (const raw of file.cases) {
    const item = EvalCaseSchema.parse(raw);
    if (cases.has(item.id)) throw new Error("Duplicate case");
    cases.set(item.id, raw);
  }
}
const prior = PriorLockSchema.parse(
  JSON.parse(await Deno.readTextFile(join(directory, "prior-case-lock.json"))),
);
const heldout = HeldoutLockSchema.parse(
  JSON.parse(await Deno.readTextFile(join(directory, "heldout-lock.json"))),
);
for (
  const [id, expected] of Object.entries({ ...prior.cases, ...heldout.cases })
) {
  if (
    !cases.has(id) || await hash.text(canonical(cases.get(id))) !== expected
  ) throw new Error(`Changed locked case: ${id}`);
}
const fixtureLockPath = join(directory, "fixture-lock.json");
if (await hash.file(fixtureLockPath) !== heldout.fixtureLockSha256) {
  throw new Error("Changed fixture lock");
}
const fixtures = FixtureLockSchema.parse(
  JSON.parse(await Deno.readTextFile(fixtureLockPath)),
);
let files = 0;
for (const item of fixtures.fixtures) {
  const base = join(root, "evals/fixtures", item.fixture);
  const observed: string[] = [];
  for await (const path of walkFiles(base)) {
    observed.push(path.slice(base.length + 1));
  }
  if (
    JSON.stringify(observed.sort()) !==
      JSON.stringify(Object.keys(item.files).sort())
  ) throw new Error(`Changed fixture file set: ${item.fixture}`);
  for (const [path, expected] of Object.entries(item.files)) {
    if (await hash.file(join(base, path)) !== expected) {
      throw new Error(`Changed fixture bytes: ${item.fixture}/${path}`);
    }
    files++;
  }
}
console.log(
  `Verified ${Object.keys(prior.cases).length} protected prior cases, ${
    Object.keys(heldout.cases).length
  } fresh held-out cases and ${files} files across 18 fixtures.`,
);
