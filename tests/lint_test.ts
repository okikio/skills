/** Run every lint rule on wrong and right code, and compare each repair. */
import { join } from "node:path";
import { test } from "node:test";
import { expect } from "@std/expect";
import engineering from "@okikio/engineering-lint";
import type { Context } from "@okikio/engineering-lint/engine";
import { cases } from "./lint_cases.ts";
import { write } from "./lint_project.ts";

// The rules use the tree types of Oxlint. Deno has its own for the same tree.
const plugin = engineering as unknown as Deno.lint.Plugin;

/** The plugin with each suggestion as a repair. Deno has no suggestions, and leaves them
 * out of what it finds. */
const suggesting: Deno.lint.Plugin = {
  ...plugin,
  rules: Object.fromEntries(
    Object.entries(engineering.rules).map(([name, rule]) => [
      name,
      {
        create: (context) =>
          rule.create({
            filename: context.filename,
            sourceCode: context.sourceCode as unknown as Context["sourceCode"],
            report: ({ node, suggest, fix, message }) =>
              context.report({
                range: node.range,
                message,
                fix: fix ?? suggest?.[0]?.fix,
              }),
          }) as Deno.lint.LintVisitor,
      } satisfies Deno.lint.Rule,
    ]),
  ),
};

/** Replace the parts that a rule repairs, from the end to the start. */
function repair(source: string, found: Deno.lint.Diagnostic[]): string {
  return found.flatMap(({ fix }) => fix ?? [])
    .sort((left, right) =>
      right.range[0] - left.range[0] || right.range[1] - left.range[1]
    )
    .reduce(
      (text, { range: [start, end], text: next }) =>
        text.slice(0, start) + (next ?? "") + text.slice(end),
      source,
    );
}

test("each lint rule has a case, and a place in the preset", async () => {
  const rules = Object.keys(plugin.rules).sort();
  expect([...new Set(cases.map(({ rule }) => rule))].sort()).toEqual(rules);
  const preset = JSON.parse(
    await Deno.readTextFile("standard/lint/oxlint.json"),
  );
  expect(Object.keys(preset.rules).sort()).toEqual(
    rules.map((rule) => `okikio/${rule}`),
  );
});

test("a mistake is an error, and taste is a warning", async () => {
  const preset = JSON.parse(
    await Deno.readTextFile("standard/lint/oxlint.json"),
  );
  for (const [name, { meta }] of Object.entries(engineering.rules)) {
    const level = meta.type === "problem" ? "error" : "warn";
    expect([name, preset.rules[`okikio/${name}`]]).toEqual([name, level]);
  }
});

test("a preset names each rule, so it turns on nothing else", async () => {
  // A category reaches the plugins of every other preset in `all.json`, and a program
  // that a project does not have stops the whole run.
  for (const name of ["oxlint", "strict", "react", "pages"]) {
    const preset = JSON.parse(
      await Deno.readTextFile(`standard/lint/${name}.json`),
    );
    expect([name, preset.categories, preset.options])
      .toEqual([name, undefined, undefined]);
  }
});

test("the lint reference lists each rule, and says which ones repair", async () => {
  const text = await Deno.readTextFile("standard/references/tools/lint.md");
  const rows = text.split("\n").filter((line) => line.startsWith("| `"));
  for (const [name, { meta }] of Object.entries(engineering.rules)) {
    const row = rows.find((line) => line.startsWith(`| \`${name}\` |`));
    expect([name, row?.includes("**fix**")]).toEqual([name, !!meta.fixable]);
    expect([name, row?.includes("**suggestion**")])
      .toEqual([name, !!meta.hasSuggestions]);
  }
});

test("each lint rule reports wrong code, repairs it, and accepts right code", async (t) => {
  await using folder = {
    path: await Deno.makeTempDir(),
    [Symbol.asyncDispose]() {
      return Deno.remove(this.path, { recursive: true });
    },
  };
  await write(folder.path);
  for (const [index, item] of cases.entries()) {
    await t.test(`${item.rule} ${index}`, () => {
      const id = `okikio/${item.rule}`;
      /** Run the whole plugin and keep the findings of this rule. */
      const run = (
        kind: string,
        path: string,
        source: string,
        rules = plugin,
      ) =>
        Deno.lint.runPlugin(
          rules,
          join(folder.path, kind, `${index}-${item.rule}`, path),
          source,
        ).filter((found) => found.id === id);
      const found = run("bad", item.path, item.bad);
      expect(found).toHaveLength(1);
      expect(repair(item.bad, found)).toBe(item.fixed ?? item.bad);
      if (item.fixed) expect(run("bad", item.path, item.fixed)).toEqual([]);
      const offered = run("bad", item.path, item.bad, suggesting);
      expect(repair(item.bad, offered))
        .toBe(item.suggested ?? item.fixed ?? item.bad);
      if (item.suggested) {
        // It says what changes, so a reader can decide without a try.
        expect(found[0]?.hint).toBeTruthy();
        expect(run("bad", item.path, item.suggested)).toEqual([]);
      }
      if (item.good !== undefined) {
        expect(run("good", item.goodPath ?? item.path, item.good)).toEqual([]);
      }
    });
  }
});
