import { expect } from "@std/expect";
import { describe, it } from "node:test";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { copyDirectory } from "../src/files.ts";
import { git } from "./git_fixture.ts";
import * as codex from "../src/codex.ts";
import * as target from "../src/target.ts";
import * as tree from "../src/tree.ts";
import * as hash from "../src/hash.ts";
import {
  RolloutRequestSchema,
  RolloutResponseSchema,
} from "../src/protocol.ts";
import { BehavioralSuiteSchema } from "../src/suite.ts";

describe("native behavioral evaluation evidence", () => {
  it("accepts actual guide reads but rejects fabricated, escaped or absent resources", async () => {
    const root = await Deno.makeTempDir();
    try {
      const skill = join(root, "skills", "refactor-code");
      const baseline = join(root, "baseline");
      await Deno.mkdir(join(skill, "references/shared/guides"), {
        recursive: true,
      });
      await Deno.mkdir(baseline);
      await Deno.writeTextFile(join(skill, "SKILL.md"), "skill");
      await Deno.writeTextFile(
        join(skill, "references/shared/guides", "purpose.md"),
        "A protected purpose.\n",
      );
      const request = RolloutRequestSchema.parse({
        schemaVersion: 1,
        kind: "rollout",
        runId: "run",
        caseId: "case",
        prompt: "Review only.",
        cwd: baseline,
        skillsRoot: root,
        installedSkills: [{
          id: "refactor-code",
          path: skill,
          revision: await tree.getDigest(skill),
          role: "target",
        }],
        seed: 11,
        repetition: 0,
      });
      const marker = `SKILLOPT_READ ${
        JSON.stringify({
          path: "refactor-code/references/shared/guides/purpose.md",
          sha256: await hash.file(
            join(skill, "references/shared/guides", "purpose.md"),
          ),
        })
      }\nA protected purpose.\n`;
      const observed = codex.parseEvents(JSON.stringify({
        type: "item.completed",
        item: {
          id: "1",
          type: "command_execution",
          command:
            "deno run /reader.mjs refactor-code/references/shared/guides/purpose.md",
          aggregated_output: marker,
          exit_code: 0,
          status: "completed",
        },
      }));
      const reads = await codex.observedReads(observed, request, "/reader.mjs");
      expect(reads.referencesRead).toEqual([
        "refactor-code/references/shared/guides/purpose.md",
      ]);
      const truncated = codex.parseEvents(JSON.stringify({
        type: "item.completed",
        item: {
          id: "truncated",
          type: "command_execution",
          command:
            "deno run /reader.mjs refactor-code/references/shared/guides/purpose.md",
          aggregated_output: marker.split("\n")[0] +
            "\nA protected... output truncated",
          exit_code: 0,
          status: "completed",
        },
      }));
      expect(
        (await codex.observedReads(truncated, request, "/reader.mjs"))
          .referencesRead,
      ).toEqual([]);
      const forged = codex.parseEvents(
        JSON.stringify({
          type: "item.completed",
          item: { id: "2", type: "agent_message", text: marker },
        }),
      );
      expect(
        (await codex.observedReads(forged, request, "/reader.mjs"))
          .referencesRead,
      ).toEqual([]);
      const response = RolloutResponseSchema.parse({
        schemaVersion: 1,
        kind: "rollout",
        model: "target",
        adapterVersion: codex.ADAPTER_VERSION,
        output: "Review",
        ...reads,
      });
      const options = {
        response,
        installedSkills: ["refactor-code"],
        skillsRoot: root,
        skillRevisions: { "refactor-code": await tree.getDigest(skill) },
        baselineRoot: baseline,
        baselineDigest: await tree.getDigest(baseline),
      };
      expect(await target.check(options)).toEqual([]);
      response.referencesRead = [
        "refactor-code/references/shared/guides/../../baseline/secret.md",
        "refactor-code/references/shared/guides/missing.md",
        "absent/guides/purpose.md",
      ];
      expect((await target.check(options)).join(" ")).toContain(
        "invalid references",
      );
    } finally {
      await Deno.remove(root, { recursive: true });
    }
  });

  it("retains failed commands and usage without inventing provider telemetry", () => {
    const events = codex.parseEvents(
      [
        {
          type: "item.completed",
          item: {
            id: "1",
            type: "command_execution",
            command: "cat /denied",
            aggregated_output: "Operation not permitted",
            exit_code: 1,
            status: "failed",
          },
        },
        {
          type: "turn.completed",
          usage: { input_tokens: 20, output_tokens: 4, cached_input_tokens: 0 },
        },
      ].map((event) => JSON.stringify(event)).join("\n"),
    );
    expect(events.commands[0].exitCode).toBe(1);
    expect(events.completed).toBe(true);
    expect(events.usage?.input_tokens).toBe(20);
    expect(codex.parseEvents("").completed).toBe(false);
    const recovered = codex.parseEvents(
      [
        {
          type: "error",
          message: "Reconnecting after 503 Service Unavailable",
        },
        {
          type: "turn.completed",
          usage: { input_tokens: 5, output_tokens: 2 },
        },
      ].map((event) => JSON.stringify(event)).join("\n"),
    );
    expect(recovered.completed).toBe(true);
    expect(recovered.failed).toBe(false);
    expect(recovered.errors[0]).toContain("503");
    const failed = codex.parseEvents(
      JSON.stringify({
        type: "turn.failed",
        error: { message: "Provider unavailable" },
      }),
    );
    expect(failed.failed).toBe(true);
    expect(failed.completed).toBe(false);
    const otherTools = codex.parseEvents(
      [
        {
          type: "item.completed",
          item: { id: "web", type: "web_search", query: "outside evidence" },
        },
        {
          type: "item.completed",
          item: {
            id: "patch",
            type: "file_change",
            changes: [{ path: "filter.ts", kind: "update" }],
          },
        },
        {
          type: "item.completed",
          item: {
            id: "reasoning",
            type: "reasoning",
            text: "Consider the supplied evidence",
          },
        },
      ].map((event) => JSON.stringify(event)).join("\n"),
    );
    expect(otherTools.toolCalls.map((item) => item.name)).toEqual([
      "native.web_search",
      "native.file_change",
    ]);
    expect(otherTools.commands).toEqual([]);
  });

  it("rejects overlapping frozen cases, duplicate runs and target/companion collisions", () => {
    const base = {
      schemaVersion: 1,
      id: "proof",
      targetSkill: "refactor-code",
      companions: [],
      evaluateCases: ["case-a"],
      releaseCases: ["case-b"],
      seeds: [11, 29, 47],
    };
    expect(BehavioralSuiteSchema.safeParse(base).success).toBe(true);
    expect(
      BehavioralSuiteSchema.safeParse({
        ...base,
        evaluateCases: ["../outside"],
      }).success,
    ).toBe(false);
    expect(
      BehavioralSuiteSchema.safeParse({ ...base, releaseCases: [] }).success,
    ).toBe(true);
    expect(
      BehavioralSuiteSchema.safeParse({ ...base, releaseCases: ["case-a"] })
        .success,
    ).toBe(false);
    expect(
      BehavioralSuiteSchema.safeParse({ ...base, seeds: [11, 11, 47] }).success,
    ).toBe(false);
    expect(
      BehavioralSuiteSchema.safeParse({
        ...base,
        companions: ["refactor-code"],
      }).success,
    ).toBe(false);
  });
});

/** Exercise dispatch, report pairing and resume without a model account or a real CLI. */
describe("offline behavioral session", () => {
  it("prepares without dispatch, judges only rubric cases and reuses completed results", async () => {
    const root = await Deno.realPath(
      await Deno.makeTempDir({ prefix: "behavior-session-" }),
    );
    try {
      const repository = fileURLToPath(new URL("../", import.meta.url));
      await Promise.all([
        ...["src", "scripts"].map((name) =>
          copyDirectory(join(repository, name), join(root, name))
        ),
        ...["deno.json", "deno.lock"].map((name) =>
          Deno.copyFile(join(repository, name), join(root, name))
        ),
        Deno.mkdir(join(root, "standard/skills/alpha"), { recursive: true }),
        Deno.mkdir(join(root, "evals/cases"), { recursive: true }),
      ]);
      await git(root, "init", "--initial-branch=main");
      await git(
        root,
        "commit",
        "--allow-empty",
        "-m",
        "Identify the disposable benchmark fixture",
      );
      await Deno.writeTextFile(
        join(root, "standard/skills/alpha/SKILL.md"),
        "---\nname: alpha\ndescription: Check an alpha answer in the sample project.\n---\n# Alpha\n\nAnswer with alpha.\n",
      );
      const shared = {
        title: "Alpha answer",
        skill: "alpha",
        prompt: "Review the supplied evidence.",
        expectedSkills: ["alpha"],
        assertions: [{ kind: "contains", value: "alpha" }],
        tags: ["test"],
        rationale: "Separate deterministic checks from judged cases.",
      };
      await Deno.writeTextFile(
        join(root, "evals/cases/probe.json"),
        JSON.stringify({
          schemaVersion: 2,
          cases: [
            {
              ...shared,
              id: "criterion",
              kind: "trajectory",
              split: "valid-unseen",
              oracleStrength: "trajectory-rubric",
              rubric: ["Use concrete evidence."],
            },
            {
              ...shared,
              id: "answer",
              kind: "knowledge",
              split: "test-frozen",
              oracleStrength: "deterministic-output",
            },
          ],
        }),
      );
      await Deno.writeTextFile(
        join(root, "evals/behavioral-suite.json"),
        JSON.stringify({
          schemaVersion: 1,
          id: "trial",
          targetSkill: "alpha",
          companions: [],
          evaluateCases: ["criterion"],
          releaseCases: ["answer"],
          seeds: [11, 29, 47],
        }),
      );
      // The intentionally different answers make the expected direction of the gate observable.
      const adapter = join(root, "adapter.ts");
      await Deno.writeTextFile(
        adapter,
        `
const [request,response] = Deno.args;
const input = JSON.parse(await Deno.readTextFile(request));
const common = {schemaVersion:1,kind:input.kind,model:"test",modelVersion:"1",adapterVersion:"test"};
const result = input.kind === "rollout"
  ? {...common, activatedSkills:input.targetSkill?["alpha"]:[],output:input.targetSkill?"alpha":"none"}
  : {...common,results:[{index:0,passed:input.evidence.output==="alpha",evidence:"Compared target answer."}]};
await Deno.writeTextFile(response,JSON.stringify(result));`,
      );
      await Deno.writeTextFile(
        join(root, "evals/models.json"),
        JSON.stringify({
          schemaVersion: 2,
          models: ["rollout", "judge"].map((request) => ({
            id: request === "rollout" ? "codex-target" : "codex-judge",
            host: "generic",
            adapterVersion: "test",
            command: [
              Deno.execPath(),
              "run",
              "--no-config",
              "--allow-read",
              "--allow-write",
              "{repository}/adapter.ts",
              "{request}",
              "{response}",
            ],
            requests: [request],
            enabled: true,
          })),
        }),
      );
      const session = async (...args: string[]) => {
        const output = await new Deno.Command(Deno.execPath(), {
          cwd: root,
          args: [
            "run",
            "--allow-read",
            "--allow-write",
            "--allow-env",
            "--allow-run",
            "scripts/run_behavioral.ts",
            "--session",
            "probe",
            "--concurrency",
            "3",
            ...args,
          ],
          stdout: "piped",
          stderr: "piped",
        }).output();
        expect(output.code, new TextDecoder().decode(output.stderr)).toBe(0);
        return new TextDecoder().decode(output.stdout);
      };
      expect(await session("--prepare-only")).toContain(
        "12 target calls and 6 judge calls",
      );
      await expect(Deno.stat(join(root, "reports/runs/probe"))).rejects
        .toThrow();
      expect(await session("--resume")).toContain("paired gate PASS");
      const report = join(root, "reports/behavioral/probe/candidate.json");
      const evidence = JSON.parse(await Deno.readTextFile(report));
      expect(evidence.phase).toBe("release");
      expect(evidence.metrics.taskSuccess.value).toBe(1);
      // A resumed session must not need either provider once every result exists.
      await Deno.remove(adapter);
      expect(await session("--resume")).toContain("paired gate PASS");
    } finally {
      await Deno.remove(root, { recursive: true });
    }
  });
});
