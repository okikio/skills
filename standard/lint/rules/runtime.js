/** Rules for what a module may do, and when.
 * @module
 */
import { basename } from "node:path";
import { file, support } from "./report.js";

/** @typedef {Deno.lint.RuleContext} Context */

/** Files that start work on purpose: a program, a script, a config. */
const programs =
  /\/(?:hosts|bin|cli|clis|scripts|tools|examples|\.mise)\/|\/(?:main|cli|server|worker)\.[cm]?[jt]sx?$|\.(?:config|worker)\.[cm]?[jt]s$/;

/** Calls that reach outside the program. */
const effects =
  /^(?:Deno\.(?:serve|connect|listen|open|env\b|read|write|stat|Command)|process\.env\b|fetch$|setInterval$)/;

/** Keep a module inert: importing it must not read a setting, open a connection or
 * start a timer. The program that needs the work starts it, and can stop it.
 * @type {Deno.lint.Rule} */
export const inertModule = {
  create(context) {
    const path = context.filename.replaceAll("\\", "/");
    if (
      support(path) || programs.test(path) ||
      context.sourceCode.text.startsWith("#!") ||
      context.sourceCode.text.includes("import.meta.main")
    ) return {};
    let depth = 0;
    const enter = () => void depth++;
    const leave = () => void depth--;
    /** @param {Deno.lint.Node} node
     * @param {Deno.lint.Node} callee */
    function check(node, callee) {
      if (depth > 0) return;
      const name = context.sourceCode.getText(callee);
      if (!effects.test(name)) return;
      context.report({
        node,
        message:
          `Importing this module runs ${name}. Move it into the operation, or into the program that owns it.`,
      });
    }
    return {
      // Deno does not know the short selector `:function`.
      FunctionDeclaration: enter,
      "FunctionDeclaration:exit": leave,
      FunctionExpression: enter,
      "FunctionExpression:exit": leave,
      ArrowFunctionExpression: enter,
      "ArrowFunctionExpression:exit": leave,
      PropertyDefinition: enter,
      "PropertyDefinition:exit": leave,
      CallExpression: (node) => check(node, node.callee),
      MemberExpression(node) {
        // `process.env.PORT` has no call.
        if (context.sourceCode.getText(node) === "process.env") {
          check(node, node);
        }
      },
      NewExpression(node) {
        if (
          depth === 0 && node.callee.type === "Identifier" &&
          /^(?:Worker|WebSocket|EventSource|BroadcastChannel)$/.test(
            node.callee.name,
          )
        ) {
          context.report({
            node,
            message:
              `Importing this module starts a ${node.callee.name}. Let the caller create it, and close it.`,
          });
        }
      },
    };
  },
};

/** Report an `enum`. It adds code that no type checker can remove, and a value from
 * JSON does not fit it. An object with `as const` gives the names and the type.
 * @type {Deno.lint.Rule} */
export const noEnum = {
  create(context) {
    return {
      TSEnumDeclaration(node) {
        context.report({
          node,
          message:
            "Use an object with `as const`, and `(typeof Name)[keyof typeof Name]` for its type.",
        });
      },
    };
  },
};

/** Report code that starts another program. A library call has types, errors and
 * cancellation; a command line has text. A task starts programs.
 * @type {Deno.lint.Rule} */
export const noProgram = {
  create(context) {
    /** @param {Deno.lint.Node} node */
    const report = (node) =>
      context.report({
        node,
        message:
          "TypeScript does not start programs. Call the library, or let a Mise task run the command.",
      });
    return {
      ImportDeclaration(node) {
        if (
          /^(?:(?:node:)?child_process|execa|tinyexec|cross-spawn|zx|dax)$|\/dax$/
            .test(node.source.value)
        ) report(node.source);
      },
      MemberExpression(node) {
        if (context.sourceCode.getText(node) === "Deno.Command") report(node);
      },
    };
  },
};

/** Report `new Promise((resolve) => setTimeout(resolve, 10))`. It cannot be stopped.
 * @type {Deno.lint.Rule} */
export const delay = {
  create(context) {
    return {
      NewExpression(node) {
        const [run] = node.arguments;
        if (
          node.callee.type !== "Identifier" || node.callee.name !== "Promise" ||
          run?.type !== "ArrowFunctionExpression"
        ) return;
        const [resolve] = run.params;
        if (resolve?.type !== "Identifier") return;
        if (
          new RegExp(`^\\{?\\s*(?:return )?setTimeout\\(${resolve.name},`).test(
            context.sourceCode.getText(run.body),
          )
        ) {
          context.report({
            node,
            message:
              "Use a wait that takes a signal, such as setTimeout from node:timers/promises or delay from @okikio/context. It stops when its work stops.",
          });
        }
      },
    };
  },
};

/** Report a JavaScript file. Nothing checks its types.
 * @type {Deno.lint.Rule} */
export const typescript = {
  create(context) {
    return {
      Program() {
        if (/\.[cm]?jsx?$/.test(context.filename)) {
          file(
            context,
            `Write ${
              basename(context.filename).replace(/\.[cm]?js(x?)$/, ".ts$1")
            }. Deno, Node and Vite run TypeScript as it is.`,
          );
        }
      },
    };
  },
};
