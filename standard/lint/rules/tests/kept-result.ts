import { isBenchmark } from "../../engine/files.ts";
import { report } from "../../engine/report.ts";
import type { ESTree, Node, Rule } from "../../engine/rule.ts";
import { keyOf, pathOf } from "../../engine/tree.ts";

/** Whether the benchmark says what happens to its result. */
const isKept = (body: Node): boolean =>
  (body.type === "UnaryExpression" && body.operator === "void") ||
  (body.type === "CallExpression" &&
    pathOf(body.callee) === "do_not_optimize");

/** Use the result of a synchronous benchmark. Mitata calls the function and drops
 * what it returns, so V8 may remove the whole call and report half a nanosecond. */
export const keptResult: Rule = {
  meta: { type: "problem" },
  create(context) {
    if (!isBenchmark(context.filename)) return {};
    let isMitata = false;
    /** Mitata awaits a promise, so a call of an async function of this file is fine. */
    const promised = new Set<string>();
    const dropped: Node[] = [];
    function check(node: Node | null | undefined) {
      if (!isMitata || node?.type !== "ArrowFunctionExpression") return;
      if (node.async || node.body.type === "BlockStatement") return;
      if (!isKept(node.body)) dropped.push(node.body);
    }
    return {
      ImportDeclaration({ source }) {
        if (source.value === "mitata") isMitata = true;
      },
      FunctionDeclaration({ async, id }) {
        if (async && id) promised.add(id.name);
      },
      VariableDeclarator({ id, init }) {
        if (id.type !== "Identifier" || !init) return;
        if ("async" in init && init.async) promised.add(id.name);
      },
      CallExpression({ callee, arguments: values }) {
        if (pathOf(callee) === "bench") check(values.at(-1));
      },
      YieldExpression({ argument }: ESTree.YieldExpression) {
        if (argument?.type !== "ObjectExpression") return check(argument);
        for (const item of argument.properties) {
          if (item.type === "Property" && keyOf(item) === "bench") {
            check(item.value);
          }
        }
      },
      "Program:exit"() {
        for (const node of dropped) {
          const isPromise = node.type === "CallExpression" &&
            promised.has(pathOf(node.callee) ?? "");
          if (isPromise) continue;
          report(context, {
            at: node,
            message:
              "Mitata drops this result, so V8 can remove the work. Write do_not_optimize(…), or async () => await … for a promise.",
          });
        }
      },
    };
  },
};
