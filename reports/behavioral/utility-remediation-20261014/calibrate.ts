import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import { stringArgument } from "../../../src/args.ts";
import * as command from "../../../src/command.ts";
import { EvalResultSchema } from "../../../src/evaluation.ts";
import * as rollout from "../../../src/rollout.ts";
import { verifyWorkspace } from "../../../src/workspace.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "../../..");
const workspaceInput = stringArgument("workspace");
const pass = stringArgument("pass");
if (!workspaceInput || !/^calibration-[12]$/.test(pass ?? "")) {
  throw new Error("Pass --workspace and --pass calibration-1 or calibration-2");
}
const workspacePath = join(root, workspaceInput);
const verified = await verifyWorkspace(workspacePath);
if (verified.failures.length) throw new Error(verified.failures.join("\n"));
const workspace = verified.workspace;
if (workspace.mode !== "optimize" || workspace.cases.length !== 12) {
  throw new Error("Calibration requires exactly twelve optimize cases");
}
const cases = [];
for (const record of workspace.cases) {
  const item = await rollout.loadCase(
    dirname(workspacePath),
    record.id,
    record.digest,
  );
  if (
    !["train", "valid-seen"].includes(item.split) ||
    !item.id.startsWith("remediation-")
  ) {
    throw new Error("No held-out or frozen cases may enter calibration");
  }
  cases.push(item);
}
const session = `utility-remediation-20261014-${pass}`;
async function invoke(script: string, args: string[]) {
  const result = await command.call(Deno.execPath(), [
    "run",
    "--config",
    join(root, "deno.json"),
    "--node-modules-dir=manual",
    "--allow-read",
    "--allow-write",
    "--allow-run",
    "--allow-env",
    join(root, "scripts", script),
    ...args,
  ], { cwd: root, timeoutMs: 1_200_000, outputBytes: 16 * 1024 });
  if (result.timedOut || result.stdoutTruncated || result.stderrTruncated) {
    throw new Error(`Invalid tooling response: ${result.stderr}`);
  }
  return result;
}
const pending = [...cases];
const results: z.infer<typeof EvalResultSchema>[] = [];
async function worker() {
  while (pending.length) {
    const item = pending.shift()!;
    const out = `reports/runs/${session}/${item.id}`;
    const runId = `${session}-${item.id}`;
    try {
      await Deno.stat(join(root, out, "result.json"));
    } catch (error) {
      if (!(error instanceof Deno.errors.NotFound)) throw error;
      await invoke("rollout_skillopt.ts", [
        "--workspace",
        workspaceInput!,
        "--case",
        item.id,
        "--model",
        "codex-target",
        "--judge",
        "codex-judge",
        "--variant",
        session,
        "--run-id",
        runId,
        "--seed",
        "11",
        "--repetition",
        "0",
        "--out",
        out,
      ]);
    }
    let saved = EvalResultSchema.parse(
      JSON.parse(await Deno.readTextFile(join(root, out, "result.json"))),
    );
    if (saved.error?.startsWith("Judge failed:")) {
      for (let attempt = 0; attempt < 2; attempt++) {
        const retry = await invoke("rejudge_skillopt.ts", [
          "--workspace",
          workspaceInput!,
          "--run",
          out,
        ]);
        if (retry.success) break;
      }
      saved = EvalResultSchema.parse(
        JSON.parse(await Deno.readTextFile(join(root, out, "result.json"))),
      );
    }
    if (
      saved.error || saved.runId !== runId || saved.caseId !== item.id ||
      saved.corpusDigest !== workspace.caseSetDigest || saved.seed !== 11 ||
      saved.repetition !== 0 || saved.rubricResults.length !== 4
    ) {
      pending.length = 0;
      throw new Error(
        `Infrastructure-invalid calibration: ${out}: ${
          saved.error ?? "identity mismatch"
        }`,
      );
    }
    for (const [skill, revision] of Object.entries(workspace.skillRevisions)) {
      if (saved.skillRevisions[skill] !== revision) {
        throw new Error("Calibration skill revision mismatch");
      }
    }
    results.push(saved);
    console.log(
      `[${results.length}/12] ${item.id}: ${
        saved.rubricResults.filter((r) => r.passed).length
      }/4; missing ${
        item.expectedSkills.filter((s) => !saved.activatedSkills.includes(s))
          .join(",") || "none"
      }`,
    );
  }
}
const workers = await Promise.allSettled(
  Array.from({ length: 3 }, () => worker()),
);
const failures = workers.flatMap((r) =>
  r.status === "rejected" ? [r.reason] : []
);
if (failures.length) {
  throw new AggregateError(
    failures,
    "Calibration incomplete; preserve evidence",
  );
}
const summary = z.strictObject({
  kind: z.literal("calibration-observations-not-aggregate"),
  workspace: z.string(),
  caseSetDigest: z.string(),
  results: z.array(EvalResultSchema).length(12),
}).parse({
  kind: "calibration-observations-not-aggregate",
  workspace: workspaceInput,
  caseSetDigest: workspace.caseSetDigest,
  results: results.sort((a, b) => a.caseId.localeCompare(b.caseId)),
});
await Deno.writeTextFile(
  join(root, "reports/behavioral/utility-remediation-20261014", `${pass}.json`),
  JSON.stringify(summary, null, 2) + "\n",
);
console.log(
  "Calibration complete. No held-out outputs observed and no promotion performed.",
);
