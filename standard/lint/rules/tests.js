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

/** Use the result of a synchronous benchmark. Mitata calls the function and drops
 * what it returns, so V8 may remove the whole call and report half a nanosecond.
 * @type {Deno.lint.Rule} */
export const keptResult = {
  create(context) {
    if (!/\.bench\.[cm]?[jt]sx?$/.test(context.filename)) return {};
    let mitata = false;
    /** Mitata awaits a promise, so a call of an async function of this file is fine. @type {Set<string>} */
    const promised = new Set();
    /** @type {Deno.lint.Expression[]} */
    const dropped = [];
    /** @param {Deno.lint.Node | null | undefined} node */
    function check(node) {
      if (
        !mitata || node?.type !== "ArrowFunctionExpression" || node.async ||
        node.body.type === "BlockStatement"
      ) return;
      if (
        /^\(?(?:void\b|do_not_optimize\()/.test(
          context.sourceCode.getText(node.body),
        )
      ) return;
      dropped.push(node.body);
    }
    return {
      FunctionDeclaration({ async, id }) {
        if (async && id) promised.add(id.name);
      },
      VariableDeclarator({ id, init }) {
        if (
          id.type === "Identifier" && init && "async" in init && init.async
        ) promised.add(id.name);
      },
      "Program:exit"() {
        for (const node of dropped) {
          if (
            node.type === "CallExpression" &&
            node.callee.type === "Identifier" && promised.has(node.callee.name)
          ) continue;
          context.report({
            node,
            message:
              "Mitata drops this result, so V8 can remove the work. Write do_not_optimize(…), or async () => await … for a promise.",
          });
        }
      },
      ImportDeclaration(node) {
        if (node.source.value === "mitata") mitata = true;
      },
      CallExpression({ callee, arguments: list }) {
        if (callee.type === "Identifier" && callee.name === "bench") {
          check(list.at(-1));
        }
      },
      YieldExpression({ argument }) {
        if (argument?.type !== "ObjectExpression") return check(argument);
        for (const item of argument.properties) {
          if (
            item.type === "Property" && item.key.type === "Identifier" &&
            item.key.name === "bench"
          ) check(item.value);
        }
      },
    };
  },
};

/** Values that `@std/expect` sees as empty objects, so all of them are equal. */
const blind =
  /\bTemporal\.\w+\.(?:from|instant|\w+ISO)\(|\bnew (?:Response|Request|Blob|File)\(|\bnew Uint8Array\([^)]*\)\.buffer\b/;

/** Report `expect(date).toEqual(Temporal.PlainDate.from("2026-01-01"))`. It passes
 * for every date, because the values have no field that a program can list.
 * @type {Deno.lint.Rule} */
export const blindEqual = {
  create(context) {
    let std = false;
    return {
      ImportDeclaration({ source }) {
        if (/^(?:jsr:)?@std\/expect\b/.test(source.value)) std = true;
      },
      CallExpression(node) {
        const { callee } = node;
        if (
          !std || callee.type !== "MemberExpression" ||
          callee.property.type !== "Identifier" ||
          !/^to(?:Strict)?Equal$|^toMatchObject$|^toContainEqual$/.test(
            callee.property.name,
          )
        ) return;
        const expected = node.arguments.map((item) =>
          context.sourceCode.getText(item)
        ).join();
        // `expect(await read(new Response(text)))` compares what `read` returns.
        if (
          !blind.test(expected) ||
          context.sourceCode.text.includes("addEqualityTesters")
        ) return;
        context.report({
          node: callee.property,
          message:
            "This passes for different values. Compare their text, such as String(date), or their fields.",
        });
      },
    };
  },
};

/** Hooks and calls that `@std/testing/bdd` and `node:test` spell the same. */
const shared = new Set(["describe", "it", "test", "beforeEach", "afterEach"]);

/** Report a second assertion library in a test. Two of them compare the same values in two ways.
 * @type {Deno.lint.Rule} */
export const stdExpect = {
  create(context) {
    if (!/[._]test\.[cm]?[jt]sx?$/.test(context.filename)) return {};
    return {
      ImportDeclaration({ source }) {
        if (
          !/^(?:(?:jsr:)?@std\/assert|(?:node:)?assert|chai)(?:[@/].*)?$/.test(
            source.value,
          )
        ) return;
        context.report({
          node: source,
          message: "Use expect from @std/expect.",
        });
      },
    };
  },
};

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
        } else if (value === "bun:test" || value === "@jest/globals") {
          context.report({
            node: node.source,
            message:
              "Import test from node:test, so that every runtime can run it.",
          });
        }
      },
      CallExpression(node) {
        const { callee } = node;
        const name = context.sourceCode.getText(callee);
        if (/^(?:test|it|describe|suite|Deno\.test)\.only$/.test(name)) {
          context.report({
            node: callee,
            message:
              "Remove only. Deno then skips every other test, and the command still succeeds.",
          });
        }
        if (name !== "Deno.test") return;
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
