import { isSupport, nameOf, partsOf } from "../../engine/files.ts";
import { report } from "../../engine/report.ts";
import type { Node, Rule } from "../../engine/rule.ts";
import { pathOf } from "../../engine/tree.ts";

/** Folders and names of files that start work on purpose: a program, a script, a config. */
const programs = {
  folders: new Set([
    ".mise",
    "bin",
    "cli",
    "clis",
    "examples",
    "hosts",
    "scripts",
    "tools",
  ]),
  names: new Set(["cli", "main", "server", "worker"]),
  roles: new Set(["config", "worker"]),
};

function isProgram(path: string): boolean {
  const { stem, roles } = nameOf(path);
  if (roles.length === 0 && programs.names.has(stem)) return true;
  if (programs.roles.has(roles.at(-1) ?? "")) return true;
  return partsOf(path).slice(0, -1).some((part) => programs.folders.has(part));
}

/** Calls that reach outside the program. */
const calls = new Set(["fetch", "setInterval"]);
/** The start of each name in `Deno` that reads, writes, connects or asks. */
const deno = [
  "Command",
  "connect",
  "env",
  "listen",
  "open",
  "read",
  "serve",
  "stat",
  "write",
].map((name) => `Deno.${name}`);
const classes = new Set([
  "BroadcastChannel",
  "EventSource",
  "WebSocket",
  "Worker",
]);

const isEffect = (path: string): boolean =>
  calls.has(path) || path.startsWith("process.env.") ||
  deno.some((name) => path.startsWith(name));

/** Keep a module inert: importing it must not read a setting, open a connection or
 * start a timer. The program that needs the work starts it, and can stop it. */
export const inertModule: Rule = {
  meta: { type: "problem" },
  create(context) {
    const { filename, sourceCode } = context;
    if (isSupport(filename) || isProgram(filename)) return {};
    if (sourceCode.text.startsWith("#!")) return {};
    /** How many functions and fields are around the node. Their code runs later. */
    let depth = 0;
    /** Whether the file asks if it is the program. */
    let isMain = false;
    const found: { at: Node; message: string }[] = [];
    const enter = () => void depth++;
    const leave = () => void depth--;
    const add = (at: Node, path: string) =>
      void found.push({
        at,
        message:
          `Importing this module runs ${path}. Move it into the operation, or into the program that owns it.`,
      });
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
      CallExpression(node) {
        if (depth > 0) return;
        const path = pathOf(node.callee);
        if (path && isEffect(path)) add(node, path);
      },
      MemberExpression(node) {
        if (isMain || node.property.type !== "Identifier") return;
        const { name } = node.property;
        if (name === "main") isMain = pathOf(node) === "import.meta.main";
        // `process.env.PORT` has no call.
        if (name !== "env" || depth > 0) return;
        if (pathOf(node) === "process.env") add(node, "process.env");
      },
      NewExpression(node) {
        if (depth > 0) return;
        const name = pathOf(node.callee);
        if (!name || !classes.has(name)) return;
        found.push({
          at: node,
          message:
            `Importing this module starts a ${name}. Let the caller create it, and close it.`,
        });
      },
      "Program:exit"() {
        if (!isMain) found.forEach((problem) => report(context, problem));
      },
    };
  },
};
