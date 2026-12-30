import { expect } from "@std/expect";
import { join } from "node:path";
import { describe, it } from "node:test";
import * as code from "../src/example_code.ts";
import * as documentation from "../src/documentation.ts";

describe("documentation examples", () => {
  it("finds undocumented exported schemas, nested fields and local contracts", () => {
    const issues = code.inspect(
      `
      export const RetrySchema = z.strictObject({
        attempts: z.number(),
        delay: z.object({ milliseconds: z.number() }),
      });
      interface Lease { close(): Promise<void>; }
      const refresh = () => {};
      export const limit = 3;
    `,
      "ts",
    );
    const names = [
      "RetrySchema",
      "attempts",
      "delay",
      "milliseconds",
      "Lease",
      "close",
      "refresh",
      "limit",
    ];
    expect(issues).toHaveLength(names.length);
    expect(issues.every((issue) => issue.rule === "documentation")).toBe(true);
    for (const name of names) {
      expect(issues.some((issue) => issue.message.includes(name))).toBe(true);
    }
  });

  it("accepts documented contracts without demanding schemas or callback comments", () => {
    const issues = code.inspect(
      `
      /** Cleanup capability borrowed by one request. */
      interface Lease {
        /** Join release without closing the caller's shared transport. */
        close(): Promise<void>;
      }
      /** Millisecond delay checked where configuration enters the application. */
      const DelaySchema = z.object({
        /** Nonnegative delay between attempts; zero retries immediately. */
        milliseconds: z.number().nonnegative(),
      });
      const accepted = values.filter((value) => value > 0);
    `,
      "ts",
    );
    expect(issues).toEqual([]);
  });

  it("accepts a description that the value carries, and only one with text", () => {
    const issues = code.inspect(
      `
      export const ChoiceSchema = z.object({
        topic: z.string().describe("What the message is about.").optional(),
        label: z.string().describe(""),
        channel: z.string().meta({ description: "How it arrives, such as email." }),
        enabled: z.boolean().describe(text),
        description: z.string(),
      }).describe("One switch on the settings page.");
      export const ReadChoices = endpoint.get({
        path: "/choices",
        description: "List the switches of the person who asks.",
      });
      export const SaveChoices = endpoint.patch({ path: "/choices" });
    `,
      "ts",
    );
    expect(issues.map((issue) => issue.message.split(" with ")[0])).toEqual([
      "Document schema field label",
      "Document schema field enabled",
      "Document schema field description",
      "Document SaveChoices",
    ]);
  });

  it("does not accept a neighboring comment or empty doc as a function contract", () => {
    const issues = code.inspect(
      `
      /** The limit belongs to the test scenario. */
      const limit = 2;
      function open() {}
      /** */
      function close() {}
    `,
      "ts",
    );
    expect(issues).toHaveLength(2);
    expect(issues.every((issue) => issue.rule === "documentation")).toBe(true);
    expect(issues.some((issue) => issue.message.includes("open"))).toBe(true);
    expect(issues.some((issue) => issue.message.includes("close"))).toBe(true);
  });

  it("catches malformed JSX even when the author labels a counterexample", () => {
    const issues = code.inspect(
      "function Form() { return <input>; }",
      "tsx",
      true,
    );
    expect(issues.some((issue) => issue.rule === "syntax")).toBe(true);
    expect(issues.some((issue) => issue.rule === "documentation")).toBe(false);
  });

  it("requires explanation for exceptions and preserves source locations", () => {
    const source = [
      "# Example",
      "",
      "This counterexample hides the lifetime contract.",
      "",
      "```ts example=counterexample",
      "function close() {}",
      "```",
      "",
      "This incomplete declaration deliberately has invalid syntax.",
      "",
      "```ts example=invalid",
      "function broken(",
      "```",
      "",
      "This fragment omits the application's imported types.",
      "",
      "```ts example=fragment",
      "interface Store { read(): Promise<Value>; }",
      "```",
    ].join("\n");
    const report = documentation.inspect("guide.md", source);
    expect(report.examples).toBe(3);
    expect(report.counterexamples).toBe(1);
    expect(report.invalidExamples).toBe(1);
    expect(report.issues.map((issue) => [issue.line, issue.rule])).toEqual([
      [18, "documentation"],
      [18, "documentation"],
    ]);
    const unexplained = documentation.inspect(
      "bad.md",
      "```ts example=invalid\nconst =\n```\n",
    );
    expect(unexplained.issues.some((issue) => issue.rule === "example-context"))
      .toBe(true);
  });

  it("checks quoted fences, accurate languages and heading/list separation", () => {
    const source = [
      "# Examples",
      "Missing separation.",
      "- First item",
      "",
      "> ```ts",
      "> function close() {}",
      "> ```",
      "",
      "```",
      "unlabeled",
      "```",
    ].join("\n");
    const report = documentation.inspect("guide.md", source);
    expect(report.issues.map((issue) => issue.rule)).toEqual([
      "spacing",
      "spacing",
      "documentation",
      "language",
    ]);
  });

  it("treats empty quote lines as separation while checking quoted lists", () => {
    const source = [
      "> # Examples",
      ">",
      "> Choose a task.",
      ">",
      "> - Read the contract.",
      "",
      "> Missing separation.",
      "> - Read the implementation.",
    ].join("\n");
    const report = documentation.inspect("quoted.md", source);
    expect(report.issues.map((issue) => [issue.line, issue.rule])).toEqual([
      [8, "spacing"],
    ]);
  });

  it("selects explicit layouts and fails when a required resource owner is missing", async () => {
    const root = await Deno.makeTempDir({ prefix: "documentation-layout-" });
    const paths = [
      "guides/topic.md",
      "handbook/topic.md",
      "references/topic.md",
      "skills/topic.md",
    ];
    try {
      await Deno.writeTextFile(
        join(root, "START.md"),
        "# Start\n\nRead the guide.\n",
      );
      for (const path of paths) {
        await Deno.mkdir(join(root, path.split("/")[0]));
        await Deno.writeTextFile(
          join(root, path),
          "# Topic\n\nKeep ownership clear.\n",
        );
      }
      await Deno.mkdir(join(root, "standard"));
      for (const directory of ["guides", "handbook", "references", "skills"]) {
        await Deno.rename(
          join(root, directory),
          join(root, "standard", directory),
        );
      }
      await Deno.rename(
        join(root, "START.md"),
        join(root, "standard/START.md"),
      );
      const installed = join(root, "standard");
      await Deno.mkdir(join(root, "docs"));
      await Deno.writeTextFile(
        join(root, "docs/decision.md"),
        "# Decision\n\n```ts\nfunction close() {}\n```\n",
      );
      const tooling = [
        "evals/README.md",
        "skillopt/README.md",
        "skillopt/adapter-contract.md",
        "skillopt/benchmark-contract.md",
      ];
      for (const path of tooling) {
        await Deno.mkdir(join(root, path.split("/")[0]), { recursive: true });
        await Deno.writeTextFile(
          join(root, path),
          "# Tooling\n\n```ts\nfunction close() {}\n```\n",
        );
      }
      for (const directory of ["evals/fixtures", "skillopt/reports"]) {
        await Deno.mkdir(join(root, directory), { recursive: true });
        await Deno.writeTextFile(
          join(root, directory, "preserved.md"),
          "# Preserved\n\n```ts\nfunction close() {}\n```\n",
        );
      }

      expect(await documentation.documents(installed, "installed")).toEqual([
        "START.md",
        ...paths,
      ]);
      expect((await documentation.check(installed, "installed")).issues)
        .toEqual([]);
      expect(await documentation.documents(root)).toEqual([
        "standard/START.md",
        ...paths.map((path) => `standard/${path}`),
        "docs/decision.md",
        ...tooling,
      ].sort());
      expect((await documentation.check(root)).issues).toEqual(
        ["docs/decision.md", ...tooling].map((path) =>
          expect.objectContaining({ path, line: 4, rule: "documentation" })
        ),
      );

      await Deno.writeTextFile(
        join(installed, "START.md"),
        "# Start\n\n[Guide][guide]\n\n[guide]: guides/topic.md\n",
      );
      expect((await documentation.check(installed, "installed")).issues)
        .toEqual([]);
      await Deno.writeTextFile(
        join(installed, "START.md"),
        "# Start\n\n[Guide][guide]\n\n[guide]: guides/missing.md\n",
      );
      expect((await documentation.check(installed, "installed")).issues)
        .toEqual([
          expect.objectContaining({ path: "START.md", rule: "link" }),
        ]);
      await Deno.writeTextFile(join(installed, "START.md"), "# Start\n");

      await Deno.remove(join(root, "evals/README.md"));
      await expect(documentation.check(root)).rejects.toBeInstanceOf(
        Deno.errors.NotFound,
      );
      await Deno.symlink(
        join(root, "docs/decision.md"),
        join(root, "evals/README.md"),
      );
      await expect(documentation.check(root)).rejects.toThrow(
        "non-file tooling document",
      );
      await Deno.remove(join(root, "evals/README.md"));
      await Deno.writeTextFile(
        join(root, "evals/README.md"),
        "# Evaluations\n\nKeep frozen fixtures unchanged.\n",
      );

      await Deno.remove(join(root, "docs"), { recursive: true });
      await expect(documentation.check(root)).rejects.toBeInstanceOf(
        Deno.errors.NotFound,
      );
      expect((await documentation.check(installed, "installed")).issues)
        .toEqual([]);
      await Deno.remove(join(installed, "guides"), { recursive: true });
      await expect(documentation.check(installed, "installed")).rejects
        .toBeInstanceOf(
          Deno.errors.NotFound,
        );
    } finally {
      await Deno.remove(root, { recursive: true });
    }
  });
});
