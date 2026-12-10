import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { booleanArgument, stringArgument } from "../src/args.ts";
import { BehavioralSuiteSchema } from "../src/suite.ts";
import { EvalResultSchema } from "../src/evaluation.ts";
import { verifyWorkspace } from "../src/workspace.ts";
import { checkWorkspaces } from "../src/report.ts";
import * as command from "../src/command.ts";
import * as rollout from "../src/rollout_resources.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const suiteInput = stringArgument("suite", "evals/behavioral-suite.json")!;
if (!/^evals\/[a-z0-9-]+\.json$/.test(suiteInput)) {
  throw new Error("Suite must be a JSON file directly inside evals/");
}
const suite = BehavioralSuiteSchema.parse(
  JSON.parse(
    await Deno.readTextFile(join(root, suiteInput)),
  ),
);
const session = stringArgument("session", crypto.randomUUID())!;
if (!/^[a-z0-9][a-z0-9-]*$/.test(session)) {
  throw new Error("Session must be a lowercase identifier");
}
const resume = booleanArgument("resume");
const prepareOnly = booleanArgument("prepare-only");
const concurrency = Number(stringArgument("concurrency", "2"));
if (!Number.isInteger(concurrency) || concurrency < 1 || concurrency > 3) {
  throw new Error("Concurrency must be 1..3");
}
const directory = join(".skillopt", "behavioral", session);
const runs = join("reports", "runs", session);
const reports = join("reports", "behavioral", session);
try {
  await Deno.stat(join(root, directory));
  if (!resume) {
    throw new Error(
      "Session already exists; use --resume to retain exact evidence",
    );
  }
} catch (error) {
  if (!(error instanceof Deno.errors.NotFound)) throw error;
}

/** Invoke repository tooling with bounded diagnostics and no shell interpolation. */
async function invoke(script: string, args: string[], required = true) {
  const result = await command.call(Deno.execPath(), [
    "run",
    "--config",
    join(root, "deno.json"),
    "--node-modules-dir=none",
    "--allow-read",
    "--allow-write",
    "--allow-run",
    "--allow-env",
    join(root, "scripts", script),
    ...args,
  ], {
    cwd: root,
    timeoutMs: 1_200_000,
    outputBytes: 64 * 1024,
  });
  if (
    result.timedOut || result.stdoutTruncated || result.stderrTruncated ||
    (required && !result.success)
  ) {
    throw new Error(`${script}: ${result.stdout}\n${result.stderr}`);
  }
  return result;
}

const suiteSnapshot = join(root, directory, "suite.json");
if (resume) {
  const savedSuite = BehavioralSuiteSchema.parse(
    JSON.parse(await Deno.readTextFile(suiteSnapshot)),
  );
  if (JSON.stringify(savedSuite) !== JSON.stringify(suite)) {
    throw new Error("Resume requires the unchanged suite case/run matrix");
  }
} else {
  await Deno.mkdir(join(root, dirname(directory)), { recursive: true });
  await Deno.mkdir(join(root, directory));
  await Deno.writeTextFile(
    suiteSnapshot,
    `${JSON.stringify(suite, null, 2)}\n`,
  );
}
const manifests: string[] = [];
for (const mode of ["evaluate", "release"] as const) {
  if (mode === "release" && suite.releaseCases.length === 0) continue;
  const output = join(directory, mode);
  if (!resume) {
    await invoke("export_skillopt.ts", [
      "--skill",
      suite.targetSkill,
      "--mode",
      mode,
      "--out",
      output,
      ...suite.companions.flatMap((skill) => ["--with", skill]),
      ...(mode === "evaluate" ? suite.evaluateCases : suite.releaseCases)
        .flatMap(
          (id) => ["--case", id],
        ),
    ]);
  }
  manifests.push(join(output, "workspace.json"));
}
const jobs: {
  workspace: string;
  caseId: string;
  role: "baseline" | "candidate";
  judge: boolean;
  caseDigest: string;
  corpusDigest: string;
  seed: number;
  repetition: number;
}[] = [];
let hasUnseenCase = false;
// Verify both exports before the first provider request, including on resume.
const verified = await Promise.all(
  manifests.map((path) => verifyWorkspace(join(root, path))),
);
for (const item of verified) {
  if (item.failures.length) throw new Error(item.failures.join("\n"));
}
checkWorkspaces(verified.map((item) => item.workspace));
for (const [index, workspace] of manifests.entries()) {
  const manifest = verified[index].workspace;
  const mode = index === 0 ? "evaluate" : "release";
  const ids = mode === "evaluate" ? suite.evaluateCases : suite.releaseCases;
  if (
    manifest.mode !== mode || manifest.targetSkill !== suite.targetSkill ||
    manifest.optimizationUnit !== "root-router" ||
    manifest.companionSkills.length !== suite.companions.length ||
    manifest.companionSkills.some((skill) =>
      !suite.companions.includes(skill)
    ) ||
    manifest.cases.length !== ids.length ||
    manifest.cases.some(({ id }) => !ids.includes(id))
  ) {
    throw new Error(`Export does not match the ${mode} suite matrix`);
  }
  for (const item of manifest.cases) {
    const evaluation = await rollout.loadCase(
      join(root, workspace, ".."),
      item.id,
      item.digest,
    );
    if (evaluation.split === "valid-unseen") hasUnseenCase = true;
    for (let repetition = 0; repetition < suite.seeds.length; repetition++) {
      for (const role of ["baseline", "candidate"] as const) {
        jobs.push({
          workspace,
          caseId: item.id,
          caseDigest: item.digest,
          corpusDigest: manifest.caseSetDigest,
          judge: evaluation.oracleStrength === "mixed" ||
            evaluation.oracleStrength === "trajectory-rubric",
          role,
          seed: suite.seeds[repetition],
          repetition,
        });
      }
    }
  }
}
if (!hasUnseenCase) {
  throw new Error(
    "Aggregate comparisons require a valid-unseen case; no models were dispatched",
  );
}
console.log(
  `Session ${session} has ${jobs.length} target calls and ${
    jobs.filter((job) => job.judge).length
  } judge calls planned.`,
);
if (prepareOnly) {
  console.log(
    `Verified ${manifests.length} workspace(s) without dispatching models. Resume with --session ${session} --resume.`,
  );
  Deno.exit(0);
}
let completed = 0;
const pending = [...jobs];
async function worker() {
  while (pending.length) {
    const job = pending.shift()!;
    const runId = `${session}-${job.role}-${job.caseId}-${job.seed}`;
    const output = join(runs, job.role, `${job.caseId}-${job.seed}`);
    let existing = false;
    try {
      await Deno.stat(join(root, output, "result.json"));
      existing = true;
    } catch (error) {
      if (!(error instanceof Deno.errors.NotFound)) throw error;
    }
    if (!existing) {
      const attempt = await invoke("rollout_skillopt.ts", [
        "--workspace",
        job.workspace,
        "--case",
        job.caseId,
        "--model",
        "codex-target",
        ...(job.judge ? ["--judge", "codex-judge"] : []),
        "--variant",
        `${suite.id}-${job.role}`,
        "--run-id",
        runId,
        "--seed",
        String(job.seed),
        "--repetition",
        String(job.repetition),
        "--out",
        output,
        ...(job.role === "baseline" ? ["--without-target"] : []),
      ], false);
      if (!attempt.success) {
        try {
          await Deno.stat(join(root, output, "result.json"));
        } catch (error) {
          throw new Error(
            `Rollout ${runId} produced no result: ${
              attempt.stderr.slice(-2500)
            }`,
            { cause: error },
          );
        }
      }
    }
    let saved = EvalResultSchema.parse(
      JSON.parse(await Deno.readTextFile(join(root, output, "result.json"))),
    );
    if (
      saved.runId !== runId || saved.caseId !== job.caseId ||
      saved.seed !== job.seed || saved.repetition !== job.repetition ||
      saved.caseDigest !== job.caseDigest ||
      saved.corpusDigest !== job.corpusDigest ||
      saved.variantId !== `${suite.id}-${job.role}` ||
      saved.modelId !== "codex-target" ||
      saved.judgeModelId !== (job.judge ? "codex-judge" : undefined)
    ) throw new Error("Resume identity mismatch");
    if (saved.error?.startsWith("Judge failed:")) {
      for (let attempt = 0; attempt < 2; attempt++) {
        console.log(
          `Retrying infrastructure-failed judge for ${runId}; target unchanged.`,
        );
        const retry = await invoke("rejudge_skillopt.ts", [
          "--workspace",
          job.workspace,
          "--run",
          output,
        ], false);
        if (retry.success) break;
        console.error(retry.stderr.slice(-2500));
      }
      saved = EvalResultSchema.parse(
        JSON.parse(await Deno.readTextFile(join(root, output, "result.json"))),
      );
    }

    const result = saved;
    if (result.error) {
      pending.length = 0;
      throw new Error(
        `Invalid rollout ${runId}: ${result.error}. Evidence preserved at ${output}`,
      );
    }
    completed++;
    console.log(
      `[${completed}/${jobs.length}] ${job.role} ${job.caseId} ${job.seed}: ${
        result.passed ? "PASS" : "FAIL"
      }`,
    );
  }
}
const workers = await Promise.allSettled(
  Array.from({ length: concurrency }, () => worker()),
);
const failures = workers.flatMap((result) =>
  result.status === "rejected" ? [result.reason] : []
);
if (failures.length) {
  throw new AggregateError(
    failures,
    "Infrastructure-invalid matrix; do not aggregate partial behavior evidence",
  );
}
const revision = await command.call("git", [
  "-c",
  "core.fsmonitor=false",
  "rev-parse",
  "HEAD",
], { cwd: root, timeoutMs: 10_000, outputBytes: 4096 });
if (!revision.success) throw new Error("Cannot record checkout revision");
for (const role of ["baseline", "candidate"] as const) {
  await invoke("report_skillopt.ts", [
    ...manifests.flatMap((path) => ["--workspace", path]),
    "--results",
    join(runs, role),
    "--benchmark",
    suite.id,
    "--git-revision",
    `${revision.stdout.trim()}+working-tree`,
    "--variant-role",
    role,
    "--out",
    join(reports, `${role}.json`),
  ]);
}
const gate = await invoke("gate_skillopt.ts", [
  "--baseline",
  join(reports, "baseline.json"),
  "--candidate",
  join(reports, "candidate.json"),
], false);
await Deno.writeTextFile(
  join(root, reports, "gate.txt"),
  `${gate.stdout}${gate.stderr}`,
);
await Deno.writeTextFile(
  join(root, reports, "suite.json"),
  `${JSON.stringify(suite, null, 2)}\n`,
);
console.log(
  `Complete aggregate reports: ${join(root, reports)}; paired gate ${
    gate.success ? "PASS" : "FAIL"
  }`,
);
if (!gate.success) Deno.exit(1);
