import { expect } from "@std/expect";
import type { Code, Nodes } from "mdast";
import { describe, it } from "node:test";
import { EvalCaseFileSchema, EvalCaseSchema } from "../src/corpus.ts";
import { markdown } from "../src/guidance_markdown.ts";
import { ModelAdapterSchema } from "../src/model.ts";
import {
  JudgeRequestSchema,
  JudgeResponseSchema,
  RolloutRequestSchema,
  RolloutResponseSchema,
} from "../src/protocol.ts";

describe("evaluation corpus schema", () => {
  it("keeps core cases unique across every split family", async () => {
    const source = JSON.parse(
      await Deno.readTextFile(
        new URL("../evals/cases/core.json", import.meta.url),
      ),
    );
    const parsed = EvalCaseFileSchema.parse(source);
    expect(new Set(parsed.cases.map((item) => item.id)).size).toBe(
      parsed.cases.length,
    );
    // The historical scenario suffix does not change routing or acceptance.
    const examples = parsed.cases.filter((item) =>
      item.split === "train" || item.split === "valid-seen"
    ).map((item) =>
      JSON.stringify([
        item.prompt.split(" Scenario variant ")[0],
        item.expectedSkills,
        item.forbiddenSkills,
        item.assertions,
      ])
    );
    expect(new Set(examples).size).toBe(examples.length);
    expect(new Set(parsed.cases.map((item) => item.split))).toEqual(
      new Set([
        "train",
        "valid-seen",
        "valid-unseen",
        "transfer",
        "adversarial",
        "test-frozen",
      ]),
    );
  });

  it("keeps composition cases explicitly composed", async () => {
    const source = EvalCaseFileSchema.parse(
      JSON.parse(
        await Deno.readTextFile(
          new URL("../evals/cases/core.json", import.meta.url),
        ),
      ),
    );
    const composition = source.cases.filter((item) =>
      item.skill === "composition"
    );
    expect(composition.length).toBeGreaterThan(0);
    expect(new Set(composition.map((item) => item.split))).toEqual(
      new Set([
        "train",
        "valid-seen",
        "valid-unseen",
        "transfer",
        "adversarial",
      ]),
    );
    expect(composition.every((item) => item.expectedSkills.length > 0)).toBe(
      true,
    );
  });

  it("rejects unknown fields in repository-owned case contracts", () => {
    const parsed = EvalCaseSchema.safeParse({
      id: "strict-case",
      title: "Strict case",
      skill: "build-clis",
      kind: "routing",
      split: "train",
      prompt: "Route this request through the intended skill.",
      assertions: [{ kind: "contains", value: "route" }],
      tags: ["strict"],
      rationale: "First-party serialized contracts reject accidental fields.",
      accidental: true,
    });
    expect(parsed.success).toBe(false);
  });
});

/** Find protocol payloads even when explanatory Markdown nests them in a list or quote. */
function* examples(node: Nodes): Generator<Code> {
  if (node.type === "code" && node.lang === "json") yield node;
  if ("children" in node) {
    for (const child of node.children) yield* examples(child);
  }
}

describe("documented provider protocol", () => {
  it("parses every example against its named repository schema", async () => {
    const source = await Deno.readTextFile(
      new URL("../skillopt/adapter-contract.md", import.meta.url),
    );
    const schemas = {
      ModelAdapterSchema,
      RolloutRequestSchema,
      RolloutResponseSchema,
      JudgeRequestSchema,
      JudgeResponseSchema,
    };
    const seen = new Set<string>();
    for (const node of examples(markdown(source))) {
      const name = /^schema=(\S+)$/.exec(node.meta ?? "")?.[1];
      expect(name, `JSON example at line ${node.position?.start.line}`)
        .toBeDefined();
      expect(Object.hasOwn(schemas, name!)).toBe(true);
      expect(seen.has(name!)).toBe(false);
      schemas[name as keyof typeof schemas].parse(JSON.parse(node.value));
      seen.add(name!);
    }
    expect(seen).toEqual(new Set(Object.keys(schemas)));
  });
});
