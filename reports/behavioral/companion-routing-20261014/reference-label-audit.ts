import { z } from "zod";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { EvalCaseFileSchema, EvalCaseSchema } from "../../../src/corpus.ts";
import { EvalResultSchema } from "../../../src/evaluation.ts";
import { ReferenceMetricSchema } from "../../../src/aggregate.ts";
import { SkillOptWorkspaceSchema } from "../../../src/workspace.ts";
import * as measure from "../../../src/measure.ts";
import * as hash from "../../../src/hash.ts";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "../../..");
const session = "companion-routing-20261014";
const workspace = join(root, ".skillopt/behavioral", session, "evaluate");
const manifest = SkillOptWorkspaceSchema.parse(
  JSON.parse(await Deno.readTextFile(join(workspace, "workspace.json"))),
);
if (manifest.mode !== "evaluate") {
  throw new Error("Only non-frozen evaluation labels may be audited");
}
const LabelChangeSchema = z.strictObject({
  caseId: z.string(),
  originalCaseDigest: z.string(),
  correctedCaseDigest: z.string(),
  requiredAdded: z.array(z.string()),
  allowedAdded: z.array(z.string()),
});
const AuditSchema = z.strictObject({
  schemaVersion: z.literal(1),
  kind: z.literal("reference-label-audit"),
  notAnAggregateReport: z.literal(true),
  targetRerun: z.literal(false),
  originalCaseSetDigest: z.string(),
  skillRevisions: z.record(z.string(), z.string()),
  changes: z.array(LabelChangeSchema),
  variants: z.array(z.strictObject({
    role: z.enum(["baseline", "candidate"]),
    runIds: z.array(z.string()),
    original: ReferenceMetricSchema,
    correctedLabelsOnly: ReferenceMetricSchema,
  })),
});
const current = new Map<string, z.infer<typeof EvalCaseSchema>>();
for (
  const name of [
    "behavioral-proof-20261014.json",
    "companion-routing-20261014.json",
  ]
) {
  const source = EvalCaseFileSchema.parse(
    JSON.parse(await Deno.readTextFile(join(root, "evals/cases", name))),
  );
  for (const item of source.cases) current.set(item.id, item);
}
const original = new Map<string, z.infer<typeof EvalCaseSchema>>();
for (const split of ["valid-unseen", "transfer", "adversarial"]) {
  for (
    const line
      of (await Deno.readTextFile(join(workspace, "data", `${split}.jsonl`)))
        .split("\n").filter(Boolean)
  ) {
    const item = EvalCaseSchema.parse(JSON.parse(line));
    if (item.split === "test-frozen") {
      throw new Error("Frozen cases are excluded");
    }
    original.set(item.id, item);
  }
}
const changes: z.infer<typeof LabelChangeSchema>[] = [];
for (const record of manifest.cases) {
  const before = original.get(record.id)!;
  const after = current.get(record.id)!;
  if (!before || !after) throw new Error(`Missing case ${record.id}`);
  const {
    requiredReferences: oldRequired,
    allowedReferences: oldAllowed,
    ...oldBehavior
  } = before;
  const {
    requiredReferences: newRequired,
    allowedReferences: newAllowed,
    ...newBehavior
  } = after;
  if (JSON.stringify(oldBehavior) !== JSON.stringify(newBehavior)) {
    throw new Error(`Behavior changed: ${record.id}`);
  }
  if (
    oldRequired.some((path) => !newRequired.includes(path)) ||
    oldAllowed.some((path) => !newAllowed.includes(path))
  ) throw new Error("This source-grounded audit only adds omitted labels");
  const originalDigest = await hash.text(JSON.stringify(before));
  if (originalDigest !== record.digest) {
    throw new Error(`Original case digest mismatch: ${record.id}`);
  }
  changes.push({
    caseId: record.id,
    originalCaseDigest: originalDigest,
    correctedCaseDigest: await hash.text(JSON.stringify(after)),
    requiredAdded: newRequired.filter((path) => !oldRequired.includes(path)),
    allowedAdded: newAllowed.filter((path) => !oldAllowed.includes(path)),
  });
}
const results = (await Deno.readTextFile(join(here, "results.jsonl"))).split(
  "\n",
).filter(Boolean).map((line) => EvalResultSchema.parse(JSON.parse(line)));
const maps = (items: typeof original) =>
  new Map(
    [...original.keys()].map((
      id,
    ) => [id, {
      item: items.get(id)!,
      digest: manifest.cases.find((record) => record.id === id)!.digest,
      corpusDigest: results[0].corpusDigest,
    }]),
  );
const variants = (["baseline", "candidate"] as const).map((role) => {
  const rows = results.filter((item) => item.variantId.endsWith(`-${role}`));
  if (
    rows.length !== 15 || rows.some((item) =>
      item.error ||
      item.caseDigest !==
        manifest.cases.find((record) => record.id === item.caseId)?.digest
    )
  ) throw new Error("Expected 15 valid original observations per variant");
  return {
    role,
    runIds: rows.map((item) => item.runId),
    original: measure.getMetrics(rows, maps(original)).references,
    correctedLabelsOnly: measure.getMetrics(rows, maps(current)).references,
  };
});
const audit = AuditSchema.parse({
  schemaVersion: 1,
  kind: "reference-label-audit",
  notAnAggregateReport: true,
  targetRerun: false,
  originalCaseSetDigest: manifest.caseSetDigest,
  skillRevisions: manifest.skillRevisions,
  changes,
  variants,
});
await Deno.writeTextFile(
  join(here, "reference-label-audit.json"),
  `${JSON.stringify(audit, null, 2)}\n`,
);
console.log(JSON.stringify(audit.variants));
