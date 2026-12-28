/** Find each use of a name in a file.
 * @module
 * Deno lint gives a rule no scopes, so a rule collects the names itself. `row` in
 * `{ row: 1 }`, in `x.row` and in a string is not a use of the variable `row`.
 */
import type { Context, Identifier, Node } from "./rule.ts";
import { outer } from "./tree.ts";

/** A node that is a name. */
type Named = Identifier | Extract<Node, { type: "JSXIdentifier" }>;

/** The declarations whose `id` is a new name. */
const declarations = new Set<Node["type"]>([
  "ClassDeclaration",
  "ClassExpression",
  "FunctionDeclaration",
  "FunctionExpression",
  "TSDeclareFunction",
  "TSEnumDeclaration",
  "TSImportEqualsDeclaration",
  "TSInterfaceDeclaration",
  "TSModuleDeclaration",
  "TSTypeAliasDeclaration",
  "VariableDeclarator",
]);

/** Whether a name only says which part of something: `b` in `a.b` and in `{ b: 1 }`. */
function isLabel(node: Node): boolean {
  const around = outer(node);
  switch (around?.type) {
    case "MemberExpression":
      return around.property === node && !around.computed;
    case "MethodDefinition":
    case "Property":
    case "PropertyDefinition":
    case "TSAbstractMethodDefinition":
    case "TSAbstractPropertyDefinition":
    case "TSMethodSignature":
    case "TSPropertySignature":
      return around.key === node && !around.computed;
    case "TSQualifiedName":
      return around.right === node;
    case "ImportSpecifier":
    case "ExportSpecifier":
      return around.local !== node;
    case "BreakStatement":
    case "ContinueStatement":
    case "ExportAllDeclaration":
    case "LabeledStatement":
    case "MetaProperty":
    case "TSEnumMember":
    case "TSNamedTupleMember":
      return true;
    default:
      return false;
  }
}

/** Whether a name is new at its place. */
function isBinding(node: Node): boolean {
  const around = outer(node);
  switch (around?.type) {
    case "ImportSpecifier":
    case "ImportDefaultSpecifier":
    case "ImportNamespaceSpecifier":
    case "TSFunctionType":
    case "TSParameterProperty":
    case "TSTypeParameter":
      return true;
    // Inside a pattern, the place of the pattern decides.
    case "ArrayPattern":
    case "ObjectPattern":
    case "RestElement":
      return isBinding(around);
    case "Property":
      return outer(around)?.type === "ObjectPattern" && isBinding(around);
    case "AssignmentPattern":
      return around.left === node && isBinding(around);
    case "CatchClause":
      return around.param === node;
    default:
  }
  if (!around) return false;
  if ("params" in around && Array.isArray(around.params)) {
    const isParameter = around.params.some((item: unknown) => item === node);
    // `Map<Row, Entry>` has `params` too, and they are uses.
    if (isParameter) return around.type !== "TSTypeParameterInstantiation";
  }
  return declarations.has(around.type) && "id" in around && around.id === node;
}

/** Every declaration and every use of each name in a file. */
type Names = ReadonlyMap<string, readonly Node[]>;

const isNode = (value: unknown): value is Node =>
  typeof value === "object" && value !== null && "type" in value;

/** Visit a node and everything below it. The two linters have different lists of
 * child fields, so this reads each field. `parent` leads back up. */
function* below(node: Node): Generator<Node> {
  yield node;
  for (const field in node) {
    if (field === "parent" || field === "comments" || field === "tokens") {
      continue;
    }
    const value: unknown = node[field as keyof Node];
    for (const item of Array.isArray(value) ? value : [value]) {
      if (isNode(item)) yield* below(item);
    }
  }
}

/** Whether a node uses a name. `<ui.Button>` reads `ui`, and `<div title>` reads
 * nothing. */
function isUse(node: Node): node is Named {
  if (node.type === "Identifier") return !isLabel(node);
  if (node.type !== "JSXIdentifier") return false;
  const around = outer(node);
  return around?.type === "JSXMemberExpression"
    ? around.object === node
    : around?.type === "JSXOpeningElement";
}

/** The tree of a file is one object for all rules, and it goes away with the file. */
const files = new WeakMap<object, Names>();

function read({ sourceCode: { ast } }: Context): Names {
  const known = files.get(ast);
  if (known) return known;
  const names = new Map<string, Node[]>();
  for (const node of below(ast)) {
    if (!isUse(node)) continue;
    const list = names.get(node.name);
    if (list) list.push(node);
    else names.set(node.name, [node]);
  }
  files.set(ast, names);
  return names;
}

/** Return every declaration and every use of a name, in the order of the file.
 *
 * The first call reads the whole tree. Call it after a rule found something, so a
 * file without a finding costs nothing. */
export const usesOf = (context: Context, name: string): readonly Node[] =>
  read(context).get(name) ?? [];

/** Whether the file declares a name more than once. A parameter `row` hides the
 * import `row`, and this does not know where. */
export const isShadowed = (context: Context, name: string): boolean =>
  usesOf(context, name).filter(isBinding).length > 1;
