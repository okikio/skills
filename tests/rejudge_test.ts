import { expect } from "@std/expect";
import { describe, it } from "node:test";
import { join } from "node:path";
import { effectivePrompt } from "../src/interpretation.ts";
import * as rejudge from "../src/rejudge.ts";
import * as hash from "../src/hash.ts";
import * as tree from "../src/tree.ts";
import { EvalCaseSchema } from "../src/corpus.ts";
import { EvalResultSchema } from "../src/evaluation.ts";
import {
  ArtifactEvidenceSchema,
  RolloutResponseSchema,
} from "../src/protocol.ts";

describe("judge-only infrastructure recovery", () => {
  it("preserves target evidence and rejects retries of valid behavioral failures", async () => {
    const root = await Deno.makeTempDir();
    try {
      const workspace = join(root, "workspace");
      const skill = join(workspace, "candidate/skills/refactor-code");
      const runs = join(root, "run");
      await Deno.mkdir(skill, { recursive: true });
      await Deno.mkdir(join(workspace, "data"));
      await Deno.mkdir(join(root, "evals"));
      await Deno.mkdir(runs);
      await Deno.writeTextFile(join(skill, "SKILL.md"), "Read-only skill.\n");
      const evaluation = EvalCaseSchema.parse({
        id: "retry-case",
        title: "Retry case",
        skill: "refactor-code",
        kind: "trajectory",
        expectedSkills: ["refactor-code"],
        interpretation: {
          schemaVersion: 1,
          kind: "skill-owner-migration",
          legacyOwner: "deliver-software",
          currentOwner: "refactor-code",
        },
        split: "valid-unseen",
        prompt: "Review the supplied evidence.",
        assertions: [{ kind: "regex", value: "\\S" }],
        rubric: ["Uses concrete evidence."],
        oracleStrength: "trajectory-rubric",
        tags: ["retry"],
        rationale: "Check judge recovery without rerunning the target.",
      });
      const digest = await hash.text(JSON.stringify(evaluation));
      const corpus = await hash.text(`retry-case:${digest}`);
      const revision = await tree.getDigest(skill);
      await Deno.writeTextFile(
        join(workspace, "data/valid-unseen.jsonl"),
        `${JSON.stringify(evaluation)}\n`,
      );
      await Deno.writeTextFile(
        join(workspace, "workspace.json"),
        JSON.stringify({
          schemaVersion: 2,
          mode: "evaluate",
          optimizationUnit: "root-router",
          targetSkill: "refactor-code",
          companionSkills: [],
          mutablePaths: [],
          immutablePaths: ["candidate/skills/refactor-code/SKILL.md"],
          immutableDigests: {
            "candidate/skills/refactor-code/SKILL.md": await hash.file(
              join(skill, "SKILL.md"),
            ),
          },
          skillRevisions: { "refactor-code": revision },
          cases: [{ id: evaluation.id, digest }],
          caseSetDigest: corpus,
        }),
      );
      const artifacts = ArtifactEvidenceSchema.parse({
        schemaVersion: 1,
        files: [{
          path: "filter.ts",
          after: {
            digest: await hash.text("captured source"),
            text: "captured source",
            truncated: false,
          },
        }],
        omittedFiles: 0,
      });
      const adapter = join(root, "judge.ts");
      await Deno.writeTextFile(
        adapter,
        `const [request, response] = Deno.args;
const input = JSON.parse(await Deno.readTextFile(request));
if (input.prompt !== ${
          JSON.stringify(effectivePrompt(evaluation))
        }) throw new Error("Changed interpretation");
if (input.kind !== "judge") throw new Error("Target must never rerun");
if (input.evidence.artifacts.files[0].after.text !== "captured source") throw new Error("Lost actual fixture evidence");
await Deno.writeTextFile(response, JSON.stringify({schemaVersion:1,kind:"judge",model:"fixture-judge",modelVersion:"1",adapterVersion:"test",results:[{index:0,passed:false,evidence:"The target omits concrete evidence."}]}));`,
      );
      await Deno.writeTextFile(
        join(root, "evals/models.json"),
        JSON.stringify({
          schemaVersion: 2,
          models: [{
            id: "judge",
            host: "generic",
            command: [
              Deno.execPath(),
              "run",
              "--allow-read",
              "--allow-write",
              adapter,
              "{request}",
              "{response}",
            ],
            requests: ["judge"],
            enabled: true,
            adapterVersion: "test",
          }],
        }),
      );
      const response = RolloutResponseSchema.parse({
        schemaVersion: 1,
        kind: "rollout",
        model: "fixture-target",
        modelVersion: "1",
        adapterVersion: "test",
        output: "A claim without evidence.",
        activatedSkills: ["refactor-code"],
      });
      const result = EvalResultSchema.parse({
        schemaVersion: 2,
        runId: "run",
        caseId: evaluation.id,
        caseDigest: digest,
        corpusDigest: corpus,
        modelId: "target",
        host: "generic",
        model: "fixture-target",
        modelVersion: "1",
        adapterVersion: "test",
        judgeModelId: "judge",
        judgeHost: "generic",
        judgeAdapterVersion: "test",
        variantId: "candidate",
        targetSkill: "refactor-code",
        installedSkills: ["refactor-code"],
        activatedSkills: response.activatedSkills,
        skillRevisions: { "refactor-code": revision },
        seed: 11,
        repetition: 0,
        passed: false,
        score: 0.5,
        durationMs: 1234,
        outputCharacters: response.output.length,
        toolCalls: 0,
        commands: 0,
        referencesRead: [],
        changedFiles: ["filter.ts"],
        addedLines: 0,
        deletedLines: 0,
        assertionResults: [{ label: "regex", passed: true }],
        rubricResults: [{ index: 0, passed: false, evidence: "Judge failed." }],
        error: "Judge failed: temporary provider fault",
      });
      const trace = {
        schemaVersion: 2,
        runId: "run",
        case: {
          id: evaluation.id,
          digest,
          interpretation: evaluation.interpretation,
          originalPrompt: evaluation.prompt,
          originalPromptDigest: await hash.text(evaluation.prompt),
          effectivePrompt: effectivePrompt(evaluation),
          effectivePromptDigest: await hash.text(effectivePrompt(evaluation)),
          originalRubric: evaluation.rubric,
        },
        artifacts,
        target: { modelId: "target", stdout: "", stderr: "", response },
        judge: { modelId: "judge", stdout: "", stderr: "temporary fault" },
      };
      await Deno.writeTextFile(
        join(runs, "result.json"),
        JSON.stringify(result),
      );
      const tracePath = join(runs, "trace.json");
      await Deno.writeTextFile(
        tracePath,
        JSON.stringify({
          ...trace,
          case: { ...trace.case, id: "different-case" },
        }),
      );
      await expect(rejudge.retry(root, join(workspace, "workspace.json"), runs))
        .rejects.toThrow("intact target evidence");
      await Deno.writeTextFile(tracePath, JSON.stringify(trace));
      await rejudge.retry(root, join(workspace, "workspace.json"), runs);
      const after = EvalResultSchema.parse(
        JSON.parse(await Deno.readTextFile(join(runs, "result.json"))),
      );
      expect(after.error).toBeUndefined();
      expect(after.passed).toBe(false);
      expect(after.durationMs).toBe(1234);
      expect(after.rubricResults[0].evidence).toContain(
        "omits concrete evidence",
      );
      const afterTrace = JSON.parse(
        await Deno.readTextFile(join(runs, "trace.json")),
      );
      expect(afterTrace.case).toEqual(trace.case);
      expect(afterTrace.target).toEqual(trace.target);
      expect(afterTrace.artifacts).toEqual(artifacts);
      expect(
        JSON.parse(
          await Deno.readTextFile(join(runs, "before-rejudge-result.json")),
        ),
      ).toEqual(result);
      let rejected = false;
      try {
        await rejudge.retry(root, join(workspace, "workspace.json"), runs);
      } catch (error) {
        rejected = String(error).includes(
          "Only an infrastructure-failed judge",
        );
      }
      expect(rejected).toBe(true);
    } finally {
      await Deno.remove(root, { recursive: true });
    }
  });
});
