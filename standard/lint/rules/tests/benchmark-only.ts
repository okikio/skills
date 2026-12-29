import { isBenchmark } from "../../engine/files.ts";
import { specifierOf } from "../../engine/imports.ts";
import { report } from "../../engine/report.ts";
import type { ESTree, Node, Rule } from "../../engine/rule.ts";
import { keyOf, pathOf } from "../../engine/tree.ts";

/** Packages whose only purpose is to check a result. */
const checkers = new Set([
  "@std/assert",
  "@std/expect",
  "@std/testing",
  "assert",
  "bun:test",
  "chai",
  "expect",
  "test",
]);
const checks = new Set(["assert", "expect"]);

/** Whether the options say what happens to an error, or come from another place. */
const saysThrow = ({ properties }: ESTree.ObjectExpression): boolean =>
  properties.some((item) =>
    item.type === "SpreadElement" || keyOf(item) === "throw"
  );

/** Keep a benchmark to measuring. A check in it is a test that no test command
 * runs, and it changes the code that V8 measures. */
export const benchmarkOnly: Rule = {
  meta: { type: "problem", hasSuggestions: true },
  create(context) {
    if (!isBenchmark(context.filename)) return {};
    let isMitata = false;
    const add = (at: Node) =>
      report(context, {
        at,
        message:
          "A benchmark only measures. Check the result in a test of the same operation, and give the benchmark no check mode.",
      });
    return {
      ImportDeclaration(node) {
        const { value } = node.source;
        if (checkers.has(value) || checkers.has(specifierOf(value).name)) {
          add(node);
        } else if (value === "mitata") {
          isMitata = node.specifiers.some(({ local }) => local.name === "run");
        } else if (value === "vitest") {
          node.specifiers.filter((item) =>
            item.type === "ImportSpecifier" &&
            item.imported.type === "Identifier" &&
            checks.has(item.imported.name)
          ).forEach(add);
        }
      },
      Literal(node) {
        if (node.value === "--check") add(node);
      },
      MemberExpression(node) {
        if (pathOf(node) !== "Deno.bench") return;
        report(context, {
          at: node,
          message:
            "Use bench from mitata. The same file then runs on Deno, Node and Bun.",
        });
      },
      CallExpression(node) {
        // Without `throw`, Mitata prints the error of a broken benchmark and exits with 0.
        if (!isMitata || pathOf(node.callee) !== "run") return;
        const [options] = node.arguments;
        if (options && options.type !== "ObjectExpression") return;
        if (options && saysThrow(options)) return;
        const place = options ? options.range[0] + 1 : node.range[1] - 1;
        const comma = options?.properties.length ? "," : " ";
        const text = options ? ` throw: true${comma}` : "{ throw: true }";
        report(context, {
          at: node,
          message:
            "Write run({ throw: true }). Without it, a benchmark that fails exits with 0.",
          edits: [{ range: [place, place], text }],
          changes:
            "Add `throw: true`. A benchmark that fails then stops the command.",
        });
      },
    };
  },
};
