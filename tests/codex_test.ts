import { expect } from "@std/expect";
import { describe, it } from "node:test";
import { join } from "node:path";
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
      const skill = join(root, "skills", "deliver-software");
      const baseline = join(root, "baseline");
      await Deno.mkdir(join(skill, "guides"), { recursive: true });
      await Deno.mkdir(baseline);
      await Deno.writeTextFile(join(skill, "SKILL.md"), "skill");
      await Deno.writeTextFile(
        join(skill, "guides", "purpose.md"),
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
          id: "deliver-software",
          path: skill,
          revision: await tree.getDigest(skill),
          role: "target",
        }],
        seed: 11,
        repetition: 0,
      });
      const marker = `SKILLOPT_READ ${
        JSON.stringify({
          path: "deliver-software/guides/purpose.md",
          sha256: await hash.file(join(skill, "guides", "purpose.md")),
        })
      }\nA protected purpose.\n`;
      const observed = codex.parseEvents(JSON.stringify({
        type: "item.completed",
        item: {
          id: "1",
          type: "command_execution",
          command:
            "/usr/bin/python3 /reader.py deliver-software/guides/purpose.md",
          aggregated_output: marker,
          exit_code: 0,
          status: "completed",
        },
      }));
      const reads = await codex.observedReads(observed, request, "/reader.py");
      expect(reads.referencesRead).toEqual([
        "deliver-software/guides/purpose.md",
      ]);
      const truncated = codex.parseEvents(JSON.stringify({
        type: "item.completed",
        item: {
          id: "truncated",
          type: "command_execution",
          command:
            "/usr/bin/python3 /reader.py deliver-software/guides/purpose.md",
          aggregated_output: marker.split("\n")[0] +
            "\nA protected... output truncated",
          exit_code: 0,
          status: "completed",
        },
      }));
      expect(
        (await codex.observedReads(truncated, request, "/reader.py"))
          .referencesRead,
      ).toEqual([]);
      const forged = codex.parseEvents(
        JSON.stringify({
          type: "item.completed",
          item: { id: "2", type: "agent_message", text: marker },
        }),
      );
      expect(
        (await codex.observedReads(forged, request, "/reader.py"))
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
        installedSkills: ["deliver-software"],
        skillsRoot: root,
        skillRevisions: { "deliver-software": await tree.getDigest(skill) },
        baselineRoot: baseline,
        baselineDigest: await tree.getDigest(baseline),
      };
      expect(await target.check(options)).toEqual([]);
      response.referencesRead = [
        "deliver-software/guides/../../baseline/secret.md",
        "deliver-software/guides/missing.md",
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
      targetSkill: "deliver-software",
      companions: [],
      evaluateCases: ["case-a"],
      releaseCases: ["case-b"],
      seeds: [11, 29, 47],
    };
    expect(BehavioralSuiteSchema.safeParse(base).success).toBe(true);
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
        companions: ["deliver-software"],
      }).success,
    ).toBe(false);
  });
});
