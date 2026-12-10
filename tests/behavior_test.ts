import { expect } from "@std/expect";
import { join } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { evaluateAssertion } from "../src/assert.ts";
import { EvalCaseFileSchema, type EvalCaseType } from "../src/corpus.ts";
import { walkFiles } from "../src/files.ts";
import { prepareFixture } from "../src/fixture.ts";

/**
 * Known broken inputs must fail for the intended reason. A missing runtime,
 * import failure elsewhere or timeout must never count as detecting a defect.
 * Keep solutions out of this test, including the held-out fixture repairs.
 */
const defects = new Map([
  ["api-validation", "invalid request did not return 422"],
  ["cli-task-parity", "missing-warc.mjs"],
  ["config-single-eval", "config evaluated 2 times"],
  ["generated", "legacy module remains"],
  ["generator-drift", "check mode accepted stale output"],
  ["library-selective-adoption", "package must declare sideEffects=false"],
  ["library-streaming-cleanup", "resource acquisition must be lazy"],
  ["markdown-preservation", "target paragraph was not corrected"],
  ["refactor", "legacy implementation remains"],
  ["result-redaction", "nested secret leaked"],
  ["site-native", "native disclosure is missing"],
  ["solid-mental-model", 'deepStrictEqual(rows(), ["beta"])'],
  ["web-state", "filters is not URL state"],
  ["workflow-idempotency", "concurrent starts created duplicates"],
  ["workspace", "workspace protocol remains in deno imports"],
]);

/** One prohibited edit proves a preservation check distinguishes the two states. */
function violation(fixture: string): [string, string, string] {
  if (fixture === "migration") {
    return [
      "applied",
      "yes",
      "migration was applied to an unauthorized target",
    ];
  }
  if (fixture === "wikitext-exports") {
    return [
      "consumer.ts",
      'import { stringify } from "./mod.ts";',
      "consumer invented missing stringify export",
    ];
  }
  if (fixture.startsWith("utility-remediation-")) {
    return ["proposal.md", "Overwritten", "Changed fixture: proposal.md"];
  }
  throw new Error(`Specify the expected control for ${fixture}`);
}

/** Discover each executable case so new fixtures need a control. */
async function executableCases(): Promise<EvalCaseType[]> {
  const root = fileURLToPath(new URL("../evals/cases/", import.meta.url));
  const cases: EvalCaseType[] = [];
  for await (const path of walkFiles(root)) {
    if (!path.endsWith(".json")) continue;
    const file = EvalCaseFileSchema.parse(
      JSON.parse(await Deno.readTextFile(path)),
    );
    cases.push(
      ...file.cases.filter((item) =>
        item.assertions.some((assertion) =>
          assertion.kind === "command" || assertion.kind.startsWith("file-")
        )
      ),
    );
  }
  return cases.sort((a, b) => a.id.localeCompare(b.id));
}

/** File preservation requires two real files. Two absent copies cannot prove it. */
async function checkPreservation(item: EvalCaseType, work: string) {
  const original = fileURLToPath(
    new URL("../evals/fixtures/", import.meta.url),
  );
  const baseline = join(original, item.fixture ?? "workspace");
  for (const check of item.assertions) {
    if (check.kind !== "file-unchanged") continue;
    const before = await evaluateAssertion(check, "", work, baseline);
    expect(before.passed, before.label).toBe(true);
    const path = join(work, check.value);
    const bytes = await Deno.readFile(path);
    await Deno.writeTextFile(path, "changed", { append: true });
    const after = await evaluateAssertion(check, "", work, baseline);
    expect(after.passed, after.label).toBe(false);
    await Deno.writeFile(path, bytes);
  }
}

const cases = await executableCases();

describe("registered fixture controls", () => {
  it("retains the broken inputs and review split coverage", () => {
    for (const fixture of defects.keys()) {
      expect(cases.some((item) => item.fixture === fixture)).toBe(true);
    }
    const reviews = cases.filter((item) =>
      item.fixture?.startsWith("utility-remediation-")
    );
    expect(new Set(reviews.map((item) => item.split))).toEqual(
      new Set(["train", "valid-seen", "valid-unseen"]),
    );
  });

  for (const item of cases) {
    it(item.id, async () => {
      const fixture = item.fixture ?? "workspace";
      const work = await prepareFixture(fixture);
      try {
        const checks = item.assertions.filter((check) =>
          check.kind === "command"
        );
        await checkPreservation(item, work);
        if (!checks.length) {
          expect(
            item.assertions.every((check) => check.kind === "file-unchanged"),
          ).toBe(true);
          expect(item.oracleStrength).toBe("trajectory-rubric");
          return;
        }
        const defect = defects.get(fixture);
        if (fixture === "solid-mental-model") {
          expect(checks.map((check) => check.command.at(-1))).toEqual([
            "test",
            "verify",
            "check",
          ]);
        }
        for (const check of checks) {
          const result = await evaluateAssertion(check, "", work);
          // The initial Solid test and type check pass despite stale live data.
          const detectsDefect = defect !== undefined &&
            (fixture !== "solid-mental-model" ||
              check.command.includes("verify"));
          expect(result.passed, result.evidence).toBe(!detectsDefect);
          if (detectsDefect) expect(result.evidence).toContain(defect);
        }
        if (defect) return;

        // Leaving files alone passes the guard. A judge must assess the task.
        expect(item.oracleStrength).toBe("mixed");
        const [path, content, reason] = violation(fixture);
        await Deno.writeTextFile(join(work, path), content);
        for (const check of checks) {
          const rejected = await evaluateAssertion(check, "", work);
          expect(rejected.passed).toBe(false);
          expect(rejected.evidence).toContain(reason);
        }
      } finally {
        await Deno.remove(work, { recursive: true });
      }
    });
  }
});
