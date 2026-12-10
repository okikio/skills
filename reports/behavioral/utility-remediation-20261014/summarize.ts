import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import { EvalCaseFileSchema } from "../../../src/corpus.ts";
import { EvalResultSchema } from "../../../src/evaluation.ts";
import { AggregateReportSchema } from "../../../src/aggregate.ts";
import {
  ArtifactEvidenceSchema,
  JudgeResponseSchema,
  RolloutCommandSchema,
  RolloutResponseSchema,
} from "../../../src/protocol.ts";
import { walkFiles } from "../../../src/files.ts";
import {
  SkillOptWorkspaceSchema,
  verifyWorkspace,
} from "../../../src/workspace.ts";

const directory = dirname(fileURLToPath(import.meta.url));
const root = join(directory, "../../..");
const session = "utility-remediation-20261014";
const workspacePath = join(
  root,
  ".skillopt/behavioral",
  session,
  "evaluate/workspace.json",
);
const workspace = SkillOptWorkspaceSchema.parse(
  JSON.parse(await Deno.readTextFile(workspacePath)),
);
const verified = await verifyWorkspace(workspacePath);
if (verified.failures.length) throw new Error(verified.failures.join("\n"));
const allCases = EvalCaseFileSchema.parse(
  JSON.parse(
    await Deno.readTextFile(
      join(root, "evals/cases/utility-remediation-heldout-20261014.json"),
    ),
  ),
).cases;
const cases = workspace.cases.map((record) => {
  const item = allCases.find((item) => item.id === record.id);
  if (!item || item.split !== "valid-unseen") {
    throw new Error("Expected locked non-frozen case");
  }
  return item;
});
const CountSchema = z.number().int().nonnegative();
const RunSummarySchema = z.strictObject({
  runId: z.string(),
  caseId: z.string(),
  role: z.enum(["baseline", "candidate"]),
  seed: z.number().int(),
  expectedSkills: z.array(z.string()),
  activatedSkills: z.array(z.string()),
  missingSkills: z.array(z.string()),
  extraSkills: z.array(z.string()),
  expectedOwnersComplete: z.boolean(),
  exactComposition: z.boolean(),
  applicationCriteriaPassed: CountSchema,
  applicationCriteriaTotal: CountSchema,
  applicationComplete: z.boolean(),
  authoredPass: z.boolean(),
  reviewScopeIntact: z.boolean(),
});
const CaseSummarySchema = z.strictObject({
  caseId: z.string(),
  role: z.enum(["baseline", "candidate"]),
  runs: CountSchema,
  expectedOwnersComplete: CountSchema,
  exactComposition: CountSchema,
  applicationCriteriaPassed: CountSchema,
  applicationCriteriaTotal: CountSchema,
  applicationCompleteRuns: CountSchema,
  authoredPassRuns: CountSchema,
  reviewScopeIntactRuns: CountSchema,
});
const SummarySchema = z.strictObject({
  schemaVersion: z.literal(1),
  kind: z.literal("behavioral-evidence-summary"),
  session: z.string(),
  notAnAggregateReport: z.literal(true),
  caseSetDigest: z.string(),
  heldoutCases: CountSchema,
  totalRuns: CountSchema,
  skillRevisions: z.record(z.string(), z.string()),
  snapshots: z.array(z.strictObject({ path: z.string(), sha256: z.string() })),
  runs: z.array(RunSummarySchema),
  cases: z.array(CaseSummarySchema),
});
const ObservationSchema = z.strictObject({
  runId: z.string(),
  caseId: z.string(),
  role: z.enum(["baseline", "candidate"]),
  seed: z.number().int(),
  output: z.string(),
  activatedSkills: z.array(z.string()),
  referencesRead: z.array(z.string()),
  commands: z.array(RolloutCommandSchema),
});
const TraceSchema = z.strictObject({
  schemaVersion: z.literal(2),
  runId: z.string(),
  artifacts: ArtifactEvidenceSchema.optional(),
  target: z.strictObject({
    modelId: z.string(),
    stdout: z.string(),
    stderr: z.string(),
    response: RolloutResponseSchema,
  }),
  judge: z.strictObject({
    modelId: z.string(),
    stdout: z.string(),
    stderr: z.string(),
    response: JudgeResponseSchema.optional(),
  }).optional(),
});
const sha = (text: string | Uint8Array): string =>
  createHash("sha256").update(text).digest("hex");
const results = [];
const runs: z.infer<typeof RunSummarySchema>[] = [];
const observations: z.infer<typeof ObservationSchema>[] = [];
for (const role of ["baseline", "candidate"] as const) {
  const aggregate = AggregateReportSchema.parse(
    JSON.parse(await Deno.readTextFile(join(directory, `${role}.json`))),
  );
  if (aggregate.runCount !== 18) throw new Error("Incomplete aggregate");
  for (const item of cases) {
    for (const [repetition, seed] of [11, 29, 47].entries()) {
      const path = join(
        root,
        "reports/runs",
        session,
        role,
        `${item.id}-${seed}`,
      );
      const result = EvalResultSchema.parse(
        JSON.parse(await Deno.readTextFile(join(path, "result.json"))),
      );
      const record = workspace.cases.find((record) => record.id === item.id)!;
      if (
        result.error || result.caseId !== item.id || result.seed !== seed ||
        result.repetition !== repetition ||
        result.caseDigest !== record.digest ||
        result.corpusDigest !== workspace.caseSetDigest
      ) throw new Error("Invalid or mismatched result");
      const installed = [workspace.targetSkill, ...workspace.companionSkills]
        .filter((skill) =>
          role === "candidate" || skill !== workspace.targetSkill
        ).sort();
      if (
        JSON.stringify([...result.installedSkills].sort()) !==
          JSON.stringify(installed)
      ) throw new Error("Installed skill mismatch");
      for (const skill of installed) {
        if (
          result.skillRevisions[skill] !== workspace.skillRevisions[skill]
        ) throw new Error("Skill revision mismatch");
      }
      const missingSkills = item.expectedSkills.filter((skill) =>
        !result.activatedSkills.includes(skill)
      );
      const extraSkills = result.activatedSkills.filter((skill) =>
        !item.expectedSkills.includes(skill)
      );
      const complete = result.rubricResults.length === item.rubric.length &&
        result.rubricResults.every((entry) => entry.passed);
      if (result.rubricResults.length !== 4) {
        throw new Error("Missing application judgments");
      }
      runs.push(RunSummarySchema.parse({
        runId: result.runId,
        caseId: item.id,
        role,
        seed,
        expectedSkills: item.expectedSkills,
        activatedSkills: result.activatedSkills,
        missingSkills,
        extraSkills,
        expectedOwnersComplete: missingSkills.length === 0,
        exactComposition: missingSkills.length === 0 &&
          extraSkills.length === 0,
        applicationCriteriaPassed: result.rubricResults.filter((entry) =>
          entry.passed
        ).length,
        applicationCriteriaTotal: result.rubricResults.length,
        applicationComplete: complete,
        authoredPass: result.passed,
        reviewScopeIntact: result.changedFiles.length === 0 &&
          result.assertionResults.every((entry) => entry.passed),
      }));
      const trace = TraceSchema.parse(
        JSON.parse(await Deno.readTextFile(join(path, "trace.json"))),
      );
      if (trace.runId !== result.runId) {
        throw new Error("Trace identity mismatch");
      }
      const response = RolloutResponseSchema.parse(trace.target.response);
      const commands = response.commands.map((command) => {
        const markers = command.stdout?.split("\n").filter((line) =>
          line.startsWith("SKILLOPT_READ ")
        ) ?? [];
        return markers.length
          ? { ...command, stdout: markers.join("\n") }
          : command;
      });
      observations.push(
        ObservationSchema.parse({
          runId: result.runId,
          caseId: item.id,
          role,
          seed,
          output: response.output,
          activatedSkills: response.activatedSkills,
          referencesRead: response.referencesRead,
          commands,
        }),
      );
      results.push(result);
    }
  }
}
if (
  results.length !== 36 ||
  new Set(results.map((item) => item.runId)).size !== 36
) throw new Error("Incomplete/duplicate matrix");
const snapshots = [];
for (const item of cases) {
  if (!item.fixture?.startsWith("utility-remediation-")) {
    throw new Error("Unexpected fixture");
  }
  const snapshotRoot = join(root, "evals/fixtures", item.fixture);
  for await (const path of walkFiles(snapshotRoot)) {
    snapshots.push({
      path: `${item.fixture}/${path.slice(snapshotRoot.length + 1)}`,
      sha256: sha(await Deno.readFile(path)),
    });
  }
}
const caseSummaries = cases.flatMap((item) =>
  (["baseline", "candidate"] as const).map((role) => {
    const subset = runs.filter((run) =>
      run.caseId === item.id && run.role === role
    );
    return CaseSummarySchema.parse({
      caseId: item.id,
      role,
      runs: subset.length,
      expectedOwnersComplete: subset.filter((run) =>
        run.expectedOwnersComplete
      ).length,
      exactComposition: subset.filter((run) => run.exactComposition).length,
      applicationCriteriaPassed: subset.reduce(
        (sum, run) => sum + run.applicationCriteriaPassed,
        0,
      ),
      applicationCriteriaTotal: subset.reduce(
        (sum, run) => sum + run.applicationCriteriaTotal,
        0,
      ),
      applicationCompleteRuns: subset.filter((run) =>
        run.applicationComplete
      ).length,
      authoredPassRuns: subset.filter((run) => run.authoredPass).length,
      reviewScopeIntactRuns: subset.filter((run) =>
        run.reviewScopeIntact
      ).length,
    });
  })
);
const summary = SummarySchema.parse({
  schemaVersion: 1,
  kind: "behavioral-evidence-summary",
  session,
  notAnAggregateReport: true,
  caseSetDigest: workspace.caseSetDigest,
  heldoutCases: cases.length,
  totalRuns: results.length,
  skillRevisions: workspace.skillRevisions,
  snapshots,
  runs,
  cases: caseSummaries,
});
await Deno.writeTextFile(
  join(directory, "evidence-summary.json"),
  `${JSON.stringify(summary, null, 2)}\n`,
);
await Deno.writeTextFile(
  join(directory, "results.jsonl"),
  results.map((result) => JSON.stringify(result)).join("\n") + "\n",
);
await Deno.writeTextFile(
  join(directory, "observations.jsonl"),
  observations.map((result) => JSON.stringify(result)).join("\n") + "\n",
);
console.log(JSON.stringify(summary.cases, null, 2));
