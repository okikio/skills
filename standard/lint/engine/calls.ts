/** Find out what a call really calls.
 * @module
 * `useQuery`, `useQuery as query` and `Query.useQuery` are one function. A name alone
 * does not tell: a project can have its own `useQuery`. The import does.
 */
import type { Context, ESTree, Node } from "./rule.ts";
import { isFixed, variableOf } from "./scopes.ts";
import { keyOf, outer, propertyOf } from "./tree.ts";

/** An imported name, and the module that it comes from. */
export interface Imported {
  /** The module as the file names it, such as `react` or `@tanstack/react-query`. */
  module: string;
  /** Its name in that module. A default import is `default`. */
  name: string;
}

/** Leave out what only the type checker reads: `(rows as Row[])!` is `rows`. */
export function bare(node: Node): Node {
  let at = node;
  for (;;) {
    switch (at.type) {
      case "ChainExpression":
      case "ParenthesizedExpression":
      case "TSAsExpression":
      case "TSInstantiationExpression":
      case "TSNonNullExpression":
      case "TSSatisfiesExpression":
      case "TSTypeAssertion":
        at = at.expression;
        break;
      default:
        return at;
    }
  }
}

/** Return the call that calls a node: `a.b()` for the `a.b` in it, also in `a?.b()`. */
export function callOf(node: Node): ESTree.CallExpression | undefined {
  let at = node;
  let around = outer(at);
  while (
    around?.type === "ChainExpression" || around?.type === "TSNonNullExpression"
  ) {
    at = around;
    around = outer(at);
  }
  if (around?.type === "CallExpression" && around.callee === at) return around;
}

/** Return the name in `{ a as b }`, also for `{ "a" as b }`. */
const exportedName = (node: ESTree.ModuleExportName): string =>
  node.type === "Literal" ? String(node.value) : node.name;

/** Return the module and the name behind a value, or nothing when the file declares it
 * itself. `import type` brings no value, so it does not count.
 *
 * Give `isWanted` when a rule knows its library. A name of another module then gets its
 * answer from the imports, and nobody has to read the scopes of the file. */
export function importOf(
  context: Context,
  value: Node | null | undefined,
  isWanted: (module: string) => boolean = () => true,
): Imported | undefined {
  if (!value) return;
  const node = bare(value);
  if (node.type === "MemberExpression") {
    const space = specifierOf(context, node.object, isWanted);
    const name = propertyOf(node);
    const isWhole = space?.type === "ImportNamespaceSpecifier" ||
      space?.type === "ImportDefaultSpecifier";
    if (!isWhole || !name) return;
    return { module: moduleOf(space), name };
  }
  const found = specifierOf(context, node, isWanted);
  if (!found) return;
  const module = moduleOf(found);
  if (found.type === "ImportSpecifier") {
    return { module, name: exportedName(found.imported) };
  }
  return { module, name: "default" };
}

type Specifier = ESTree.ImportDeclaration["specifiers"][number];

/** Each name that the imports of a file bring in, with its module. */
const imported = new WeakMap<object, ReadonlyMap<string, string>>();

/** Return the module that an import names for this name. It reads only the imports, so
 * it cannot know that an inner variable hides the name. */
function sourceOf(
  { sourceCode: { ast } }: Context,
  name: string,
): string | undefined {
  let names = imported.get(ast);
  if (!names) {
    names = new Map(
      ast.body.flatMap((item) =>
        item.type === "ImportDeclaration"
          ? item.specifiers.map(({ local }) => [local.name, item.source.value])
          : []
      ),
    );
    imported.set(ast, names);
  }
  return names.get(name);
}

function specifierOf(
  context: Context,
  value: Node,
  isWanted: (module: string) => boolean,
): Specifier | undefined {
  const node = bare(value);
  if (node.type !== "Identifier" && node.type !== "JSXIdentifier") return;
  const module = sourceOf(context, node.name);
  if (module === undefined || !isWanted(module)) return;
  const [name] = variableOf(context, node)?.declarations ?? [];
  const found = name && outer(name);
  switch (found?.type) {
    case "ImportDefaultSpecifier":
    case "ImportNamespaceSpecifier":
    case "ImportSpecifier": {
      const source = outer(found);
      const isType = source?.type === "ImportDeclaration" &&
        source.importKind === "type";
      const isOwnType = found.type === "ImportSpecifier" &&
        found.importKind === "type";
      if (isType || isOwnType) return;
      return found;
    }
    default:
  }
}

const moduleOf = (specifier: Specifier): string => {
  const around = outer(specifier);
  return around?.type === "ImportDeclaration" ? around.source.value : "";
};

/** Whether a file imports a module that passes a test. It reads only the imports, so a
 * rule can ask it first and leave every other file alone. */
export const hasImport = (
  { sourceCode: { ast } }: Context,
  isWanted: (module: string) => boolean,
): boolean =>
  ast.body.some((item) =>
    item.type === "ImportDeclaration" && item.importKind !== "type" &&
    isWanted(item.source.value)
  );

/** Whether a call calls one of these names of a module. */
export function calls(
  context: Context,
  node: Node | null | undefined,
  isWanted: (module: string) => boolean,
  names: ReadonlySet<string>,
): node is ESTree.CallExpression {
  if (node?.type !== "CallExpression") return false;
  const found = importOf(context, node.callee, isWanted);
  return !!found && names.has(found.name);
}

/** Return the value that a name keeps: the function for `load` after
 * `const load = () => …`. A name that changes has no single value. */
export function valueOf(context: Context, value: Node): Node {
  const node = bare(value);
  if (node.type !== "Identifier") return node;
  const variable = variableOf(context, node);
  if (!variable || !isFixed(variable)) return node;
  const [name] = variable.declarations;
  const declaration = name && outer(name);
  if (!name || !declaration) return node;
  if (declaration.type === "FunctionDeclaration") return declaration;
  const isWhole = declaration.type === "VariableDeclarator" &&
    declaration.id === name;
  if (!isWhole || !declaration.init) return node;
  return valueOf(context, declaration.init);
}

/** One property of an object, with its place. */
type Property = Extract<ESTree.ObjectPropertyKind, { type: "Property" }>;

/** Return a property of an object by its name. A spread can hide one, so ask
 * `hasSpread` before you say that a property is missing. */
export const propertyIn = (
  object: ESTree.ObjectExpression,
  name: string,
): Property | undefined =>
  object.properties.findLast((item): item is Property =>
    item.type === "Property" && keyOf(item) === name
  );

/** Whether an object takes properties from another one, or computes a name. */
export const hasSpread = (object: ESTree.ObjectExpression): boolean =>
  object.properties.some((item) =>
    item.type !== "Property" || keyOf(item) === undefined
  );
