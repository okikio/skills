import { bare, callOf, propertyIn, valueOf } from "../../../engine/calls.ts";
import { functionAround, isFunction } from "../../../engine/components.ts";
import { report } from "../../../engine/report.ts";
import type { Context, ESTree, Node, Rule } from "../../../engine/rule.ts";
import { isWrite, type Variable, variableOf } from "../../../engine/scopes.ts";
import { usesQuery } from "../../../engine/tanstack.ts";
import { type AnyFunction, outer, pathOf } from "../../../engine/tree.ts";
import { below } from "../../../engine/walk.ts";

/** Return the longest path that starts at a name: `props.filter.id` for the `props` in
 * it. The method of a call is not a part of the value. */
function pathFrom(name: Node): string {
  let at = name;
  for (let around = outer(at); around; around = outer(at)) {
    if (
      around.type === "TSNonNullExpression" || around.type === "ChainExpression"
    ) {
      at = around;
      continue;
    }
    if (around.type !== "MemberExpression" || around.object !== at) break;
    if (callOf(around) || pathOf(around) === undefined) break;
    at = around;
  }
  return pathOf(at) ?? "";
}

/** Whether a parameter is a function, such as `load: typeof fetch`. */
function hasFunctionType(declaration: Node): boolean {
  if (!("typeAnnotation" in declaration)) return false;
  const around = declaration.typeAnnotation as ESTree.TSTypeAnnotation | null;
  const type = around?.typeAnnotation.type;
  return type === "TSFunctionType" || type === "TSTypeQuery";
}

/** Whether a name can change between two renders. A function, an import and a name at the
 * top of the file cannot. */
function canChange(context: Context, name: Node, run: AnyFunction): boolean {
  // A type is no input, and a value that the function writes is a result.
  if (outer(name)?.type === "TSTypeReference" || isWrite(name)) return false;
  const variable = variableOf(context, name);
  const [declaration] = variable?.declarations ?? [];
  if (!variable || !declaration || !functionAround(declaration)) return false;
  if (hasFunctionType(declaration)) return false;
  // What the function declares itself is not an input.
  for (let at = outer(declaration); at; at = outer(at)) {
    if (at === run) return false;
  }
  const value = valueOf(context, name);
  if (isFunction(value) || value.type === "Literal") return false;
  return !callOf(name);
}

/** Whether a name only has a method called: `api` in `api.load(id)`. That is a tool, and
 * no input. */
function isTool(name: Node): boolean {
  const member = outer(name);
  return member?.type === "MemberExpression" && member.object === name &&
    !!callOf(member);
}

/** The parts of each variable that a piece of code reads. */
type Paths = Map<Variable, Set<string>>;

/** List what a piece of code reads. Two variables can have one name, so the variable
 * decides. */
function pathsIn(
  context: Context,
  code: Node,
  isWanted: (name: Node) => boolean,
): Paths {
  const paths: Paths = new Map();
  for (const node of below(code)) {
    if (node.type !== "Identifier") continue;
    const variable = variableOf(context, node);
    if (!variable || !isWanted(node)) continue;
    const list = paths.get(variable) ?? new Set();
    paths.set(variable, list.add(pathFrom(node)));
  }
  return paths;
}

/** Whether the key has an input: itself, the object that it is in, or a part that tells
 * which one it is, such as `item.id` for `item`. */
const isCovered = (input: string, keys: ReadonlySet<string>): boolean =>
  [...keys].some((key) =>
    key === input || input.startsWith(`${key}.`) || key.startsWith(`${input}.`)
  );

/** Ask for every input of a query in its key. Without it, TanStack Query gives the answer
 * for one account to another account.
 *
 * From `exhaustive-deps` of @tanstack/eslint-plugin-query. It reports and repairs nothing,
 * because a person decides if the value belongs in the key or out of the function. */
export const queryKey: Rule = {
  meta: { type: "problem" },
  create(context) {
    if (!usesQuery(context)) return {};
    return {
      ObjectExpression(node) {
        const key = propertyIn(node, "queryKey");
        const run = propertyIn(node, "queryFn")?.value;
        if (!key || !run) return;
        const choice = bare(run);
        // `id ? () => load(id) : skipToken`.
        const loads = choice.type === "ConditionalExpression"
          ? [bare(choice.consequent), bare(choice.alternate)]
          : [choice];
        // A key factory such as `keys.detail(id)` counts for what it receives.
        const keys = pathsIn(context, valueOf(context, key.value), () => true);
        const missing = new Set<string>();
        for (const load of loads.filter(isFunction)) {
          const inputs = pathsIn(
            context,
            load,
            (name) => !isTool(name) && canChange(context, name, load),
          );
          for (const [variable, paths] of inputs) {
            const known = keys.get(variable) ?? new Set<string>();
            for (const path of paths) {
              if (!isCovered(path, known)) missing.add(path);
            }
          }
        }
        if (missing.size === 0) return;
        report(context, {
          at: key,
          message: `The answer depends on ${
            [...missing].map((name) => `\`${name}\``).join(", ")
          }, and the key does not. Add it, or two callers share one answer.`,
        });
      },
    };
  },
};
