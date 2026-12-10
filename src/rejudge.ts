import { join } from "node:path";
import { z } from "zod";
import { EvalResultSchema } from "./evaluation.ts";
import {
  ArtifactEvidenceSchema,
  JudgeResponseSchema,
  RolloutResponseSchema,
} from "./protocol.ts";
import { ModelRegistrySchema } from "./model.ts";
import * as judge from "./judge.ts";
import * as hash from "./hash.ts";
import * as rollout from "./rollout.ts";
import { verifyWorkspace } from "./workspace.ts";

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

/** Retry only an infrastructure-failed judge, retaining the exact target evidence. */
export async function retry(
  root: string,
  workspacePath: string,
  runRoot: string,
): Promise<void> {
  const resultPath = join(runRoot, "result.json");
  const tracePath = join(runRoot, "trace.json");
  const originalResult = await Deno.readTextFile(resultPath);
  const originalTrace = await Deno.readTextFile(tracePath);
  const result = EvalResultSchema.parse(JSON.parse(originalResult));
  const trace = TraceSchema.parse(JSON.parse(originalTrace));
  if (
    !result.error?.startsWith("Judge failed:") ||
    result.error.includes("Cannot remove ") ||
    trace.runId !== result.runId || trace.target.response.error
  ) {
    throw new Error(
      "Only an infrastructure-failed judge with intact target evidence can be retried",
    );
  }
  const verified = await verifyWorkspace(workspacePath);
  if (verified.failures.length) throw new Error(verified.failures.join("\n"));
  const record = verified.workspace.cases.find((item) =>
    item.id === result.caseId
  );
  if (
    !record || record.digest !== result.caseDigest ||
    verified.workspace.caseSetDigest !== result.corpusDigest
  ) {
    throw new Error("Saved result does not match the exact exported case");
  }
  for (const [skill, revision] of Object.entries(result.skillRevisions)) {
    if (verified.workspace.skillRevisions[skill] !== revision) {
      throw new Error(`Saved ${skill} revision changed`);
    }
  }
  const evaluation = await rollout.loadCase(
    join(workspacePath, ".."),
    record.id,
    record.digest,
  );
  const registry = ModelRegistrySchema.parse(
    JSON.parse(await Deno.readTextFile(join(root, "evals/models.json"))),
  );
  const model = registry.models.find((item) => item.id === result.judgeModelId);
  if (
    !model?.enabled || model.adapterVersion !== result.judgeAdapterVersion ||
    model.host !== result.judgeHost
  ) {
    throw new Error("Retry must retain the configured judge identity");
  }
  const protocol = await Deno.makeTempDir({ prefix: "skillopt-rejudge-" });
  try {
    const retried = await judge.evaluate({
      model,
      runId: result.runId,
      caseId: result.caseId,
      prompt: evaluation.prompt,
      rubric: evaluation.rubric,
      response: trace.target.response,
      changedFiles: result.changedFiles,
      assertionResults: result.assertionResults,
      artifacts: trace.artifacts,
      secrets: {},
      protocolRoot: protocol,
      seed: result.seed,
      repetition: result.repetition,
    });
    if (retried.error || !retried.call?.response) {
      throw new Error(retried.error ?? "Judge retry returned no response");
    }
    const response = retried.call.response;
    const passedChecks =
      [...result.assertionResults, ...retried.results].filter((item) =>
        item.passed
      ).length;
    const total = result.assertionResults.length + retried.results.length;
    const replacement = EvalResultSchema.parse({
      ...result,
      error: undefined,
      rubricResults: retried.results,
      judgeModel: response.model,
      judgeModelVersion: response.modelVersion,
      judgeDurationMs: retried.call.durationMs,
      judgeInputTokens: response.inputTokens,
      judgeOutputTokens: response.outputTokens,
      passed: passedChecks === total,
      score: passedChecks / total,
    });
    const audit = z.strictObject({
      schemaVersion: z.literal(1),
      reason: z.literal("infrastructure-failed-judge"),
      originalResultDigest: z.string().regex(/^[a-f0-9]{64}$/),
      originalTraceDigest: z.string().regex(/^[a-f0-9]{64}$/),
      targetRerun: z.literal(false),
      priorJudgeDurationMs: z.number().optional(),
    }).parse({
      schemaVersion: 1,
      reason: "infrastructure-failed-judge",
      originalResultDigest: await hash.text(originalResult),
      originalTraceDigest: await hash.text(originalTrace),
      targetRerun: false,
      priorJudgeDurationMs: result.judgeDurationMs,
    });
    await Deno.writeTextFile(
      join(runRoot, "before-rejudge-result.json"),
      originalResult,
    );
    await Deno.writeTextFile(
      join(runRoot, "before-rejudge-trace.json"),
      originalTrace,
    );
    await Deno.writeTextFile(
      join(runRoot, "rejudge-audit.json"),
      `${JSON.stringify(audit, null, 2)}\n`,
    );
    await Deno.writeTextFile(
      tracePath,
      `${
        JSON.stringify(
          {
            ...trace,
            judge: {
              modelId: model.id,
              stdout: retried.call.stdout,
              stderr: retried.call.stderr,
              response,
            },
          },
          null,
          2,
        )
      }\n`,
    );
    await Deno.writeTextFile(
      resultPath,
      `${JSON.stringify(replacement, null, 2)}\n`,
    );
  } finally {
    await Deno.remove(protocol, { recursive: true });
  }
}
