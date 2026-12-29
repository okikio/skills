import { isTest } from "../../engine/files.ts";
import { quoted, specifierOf } from "../../engine/imports.ts";
import { usesOf } from "../../engine/names.ts";
import { report } from "../../engine/report.ts";
import type { Edit, ESTree, Rule } from "../../engine/rule.ts";
import { pathOf } from "../../engine/tree.ts";

/** Hooks and calls that `@std/testing/bdd` and `node:test` spell the same. */
const shared = new Set(["afterEach", "beforeEach", "describe", "it", "test"]);
const runners = new Set(["bun:test", "@jest/globals"]);
const focused = new Set([
  "Deno.test.only",
  "describe.only",
  "it.only",
  "suite.only",
  "test.only",
]);

const changes =
  "Use node:test. A test that calls `Deno.exit()` then ends the run, and does not fail.";

/** Whether every name of an import has the same meaning in `node:test`. */
const isShared = ({ specifiers }: ESTree.ImportDeclaration): boolean =>
  specifiers.every((item) =>
    item.type === "ImportSpecifier" && item.imported.type === "Identifier" &&
    shared.has(item.imported.name)
  );

/** Return the edit that imports `test`, and nothing when the file has it. */
function addTest(body: ESTree.Program["body"]): Edit[] {
  const known = body.find((node) =>
    node.type === "ImportDeclaration" && node.source.value === "node:test" &&
    node.specifiers.at(-1)?.type === "ImportSpecifier"
  );
  const last = known?.type === "ImportDeclaration" && known.specifiers.at(-1);
  if (last) return [{ range: [last.range[1], last.range[1]], text: ", test" }];
  // Before the first statement. A shebang and a comment about the file stay on top.
  const start = body[0]?.range[0] ?? 0;
  const text = 'import { test } from "node:test";\n';
  return [{ range: [start, start], text }];
}

/** Write a test with `node:test` and `@std/expect`, so Deno, Node and Bun run the
 * same file. */
export const portableTest: Rule = {
  meta: { type: "suggestion", hasSuggestions: true },
  create(context) {
    if (!isTest(context.filename)) return {};
    const calls: ESTree.CallExpression[] = [];
    let isImported = false;

    /** Report each call that needs a person, and all the others as one problem. They
     * share one import, and Oxlint repairs a file only once in a run. */
    function replaceAll() {
      const message =
        "Use test from node:test, so that every runtime can run it.";
      const isFree = isImported || usesOf(context, "test").length === 0;
      // The options object of Deno has no equal in Node.
      const isSafe = (node: ESTree.CallExpression) =>
        isFree && node.arguments.length === 2;
      const safe = calls.filter(isSafe).map(({ callee }) => callee);
      for (const node of calls) {
        if (!isSafe(node)) report(context, { at: node.callee, message });
      }
      const [first] = safe;
      if (!first) return;
      report(context, {
        at: first,
        message,
        edits: [
          ...(isImported ? [] : addTest(context.sourceCode.ast.body)),
          ...safe.map(({ range }) => ({ range, text: "test" })),
        ],
        changes,
      });
    }
    return {
      ImportDeclaration(node) {
        const { source, specifiers } = node;
        const { name, path } = specifierOf(source.value);
        if (source.value === "node:test") {
          isImported ||= specifiers.some(({ local }) => local.name === "test");
        } else if (name === "@std/testing" && path === "/bdd") {
          report(context, {
            at: source,
            message:
              "Import describe and it from node:test. beforeAll is before there, and afterAll is after.",
            edits: isShared(node)
              ? [{ range: source.range, text: quoted(source, "node:test") }]
              : undefined,
            changes,
          });
        } else if (runners.has(source.value)) {
          report(context, {
            at: source,
            message:
              "Import test from node:test, so that every runtime can run it.",
          });
        }
      },
      CallExpression(node) {
        const path = pathOf(node.callee);
        if (path === "Deno.test") calls.push(node);
        if (!path || !focused.has(path)) return;
        report(context, {
          at: node.callee,
          message:
            "Remove only. Deno then skips every other test, and the command still succeeds.",
        });
      },
      "Program:exit": replaceAll,
    };
  },
};
