/** Rules that keep a test and a benchmark to one job each.
 * @module
 */

/** @typedef {Deno.lint.RuleContext} Context */

/** Packages whose only purpose is to check a result. */
const checkers =
  /^(?:(?:node:)?(?:assert|test)(?:\/.*)?|(?:jsr:)?@std\/(?:assert|expect|testing)(?:[@/].*)?|bun:test|chai|expect)$/;

/** Keep a benchmark to measuring. A check in it is a test that no test command
 * runs, and it changes the code that V8 measures.
 * @type {Deno.lint.Rule} */
export const benchmarkOnly = {
  create(context) {
    if (!/\.bench\.[cm]?[jt]sx?$/.test(context.filename)) return {};
    let mitata = false;
    /** @param {Deno.lint.Node} node */
    const report = (node) =>
      context.report({
        node,
        message:
          "A benchmark only measures. Check the result in a test of the same operation, and give the benchmark no check mode.",
      });
    return {
      ImportDeclaration(node) {
        const { value } = node.source;
        if (checkers.test(value)) report(node);
        else if (value === "mitata") {
          mitata = node.specifiers.some(({ local }) => local.name === "run");
        } else if (value === "vitest") {
          for (const item of node.specifiers) {
            if (
              item.type === "ImportSpecifier" &&
              item.imported.type === "Identifier" &&
              /^(?:expect|assert)$/.test(item.imported.name)
            ) report(item);
          }
        }
      },
      Literal(node) {
        if (node.value === "--check") report(node);
      },
      MemberExpression(node) {
        if (context.sourceCode.getText(node) === "Deno.bench") {
          context.report({
            node,
            message:
              "Use bench from mitata. The same file then runs on Deno, Node and Bun.",
          });
        }
      },
      CallExpression(node) {
        // Without `throw`, Mitata prints the error of a broken benchmark and exits with 0.
        if (
          !mitata || node.callee.type !== "Identifier" ||
          node.callee.name !== "run"
        ) return;
        const [options] = node.arguments;
        if (options && options.type !== "ObjectExpression") return;
        if (
          options &&
          /\bthrow\b|\.\.\./.test(context.sourceCode.getText(options))
        ) {
          return;
        }
        context.report({
          node,
          message:
            "Write run({ throw: true }). Without it, a benchmark that fails exits with 0.",
          fix(fixer) {
            const text = context.sourceCode.getText(node);
            return options
              ? fixer.insertTextBeforeRange(
                [options.range[0] + 1, options.range[0] + 1],
                options.properties.length ? " throw: true," : " throw: true ",
              )
              : fixer.replaceText(
                node,
                text.replace(/\(\s*\)$/, "({ throw: true })"),
              );
          },
        });
      },
    };
  },
};

/** Hooks and calls that `@std/testing/bdd` and `node:test` spell the same. */
const shared = new Set(["describe", "it", "test", "beforeEach", "afterEach"]);

/** Write a test with `node:test` and `@std/expect`, so Deno, Node and Bun run the
 * same file.
 * @type {Deno.lint.Rule} */
export const portableTest = {
  create(context) {
    if (!/\.test\.[cm]?[jt]sx?$|_test\.[cm]?[jt]sx?$/.test(context.filename)) {
      return {};
    }
    let imported = /import \{[^}]*\btest\b[^}]*\} from ['"]node:test['"]/.test(
      context.sourceCode.text,
    );
    return {
      ImportDeclaration(node) {
        const { value, raw } = node.source;
        if (/^(?:jsr:)?@std\/testing(?:@[^/]+)?\/bdd$/.test(value)) {
          const same = node.specifiers.every((item) =>
            item.type === "ImportSpecifier" &&
            item.imported.type === "Identifier" &&
            shared.has(item.imported.name)
          );
          context.report({
            node: node.source,
            message:
              "Import describe and it from node:test. beforeAll is before there, and afterAll is after.",
            fix: same
              ? (fixer) =>
                fixer.replaceText(node.source, `${raw[0]}node:test${raw[0]}`)
              : undefined,
          });
        } else if (
          /^(?:(?:jsr:)?@std\/assert|(?:node:)?assert|chai|bun:test|@jest\/globals)(?:[@/].*)?$/
            .test(value)
        ) {
          context.report({
            node: node.source,
            message:
              "Use expect from @std/expect, and describe and it from node:test.",
          });
        }
      },
      CallExpression(node) {
        const { callee } = node;
        if (context.sourceCode.getText(callee) !== "Deno.test") return;
        // The options object of Deno has no equal in Node. Leave it to a person.
        const simple = node.arguments.length === 2;
        const add = simple && !imported;
        if (simple) imported = true;
        context.report({
          node: callee,
          message: "Use test from node:test, so that every runtime can run it.",
          fix: simple
            ? (fixer) => [
              ...(add
                ? [fixer.insertTextBeforeRange(
                  [0, 0],
                  'import { test } from "node:test";\n',
                )]
                : []),
              fixer.replaceText(callee, "test"),
            ]
            : undefined,
        });
      },
    };
  },
};
