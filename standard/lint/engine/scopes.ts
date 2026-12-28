/** Find the declaration that a name belongs to.
 * @module
 * Deno lint gives a rule no scopes, and Oxlint does. So this reads them from the tree,
 * and both linters get one answer. It follows the rules of the language: `var` belongs
 * to its function, `let` to its block, and a parameter hides a name outside.
 *
 * A name without a declaration in the file is a global, or it comes from syntax that
 * is newer than this file. A rule cannot tell which one, so it must then be silent.
 */
import { isLabel } from "./labels.ts";
import type { Context, Identifier, Node } from "./rule.ts";
import { outer } from "./tree.ts";
import { childrenOf } from "./walk.ts";

/** A node that is a name in the code. */
export type Named = Identifier | Extract<Node, { type: "JSXIdentifier" }>;

/** One declared name with everything that uses it. */
export interface Variable {
  readonly name: string;
  /** The name at its declaration. TypeScript can declare one name more than once. */
  readonly declarations: readonly Node[];
  /** Each other place that reads or writes it, in the order of the file. */
  readonly uses: readonly Named[];
  /** The node that the name lives in: a block, a function or the program. */
  readonly scope: Node;
}

/** A variable while the file is read. */
interface Draft extends Variable {
  declarations: Node[];
  uses: Named[];
}

/** The names of one block, and the way to the block around it. */
interface Scope {
  node: Node;
  /** `var` goes to the nearest function or program. */
  isFunction: boolean;
  around: Scope | undefined;
  names: Map<string, Draft>;
}

/** What each name of a file belongs to. */
type Owners = ReadonlyMap<Node, Variable>;

/** The tree of a file is one object for all rules, and it goes away with the file. */
const files = new WeakMap<object, Owners>();

/** Nodes with names of their own. A node with `params` has them too. */
const scoped = new Set<string>([
  "BlockStatement",
  "CatchClause",
  "ClassDeclaration",
  "ClassExpression",
  "ForInStatement",
  "ForOfStatement",
  "ForStatement",
  "Program",
  "StaticBlock",
  "SwitchStatement",
  "TSConditionalType",
  "TSInterfaceDeclaration",
  "TSMappedType",
  "TSModuleBlock",
  "TSTypeAliasDeclaration",
]);

/** Declarations that name something in the block around them. */
const named = new Set<string>([
  "ClassDeclaration",
  "FunctionDeclaration",
  "TSDeclareFunction",
  "TSEnumDeclaration",
  "TSImportEqualsDeclaration",
  "TSInterfaceDeclaration",
  "TSModuleDeclaration",
  "TSTypeAliasDeclaration",
]);

/** Expressions that can use their own name inside themselves. */
const ownName = new Set<string>(["ClassExpression", "FunctionExpression"]);

const parametersOf = (node: Node): readonly Node[] | undefined => {
  // `Map<Row, Entry>` has `params` too, and they are uses.
  if (node.type === "TSTypeParameterInstantiation") return;
  if (node.type === "TSTypeParameterDeclaration") return;
  if ("params" in node && Array.isArray(node.params)) return node.params;
};

/** List the names that a pattern such as `{ a, b: [c] }` declares. */
export function* bindingsOf(
  node: Node | null | undefined,
): Generator<Identifier> {
  switch (node?.type) {
    case "Identifier":
      yield node;
      return;
    case "AssignmentPattern":
      return yield* bindingsOf(node.left);
    case "RestElement":
      return yield* bindingsOf(node.argument);
    case "TSParameterProperty":
      return yield* bindingsOf(node.parameter);
    case "ArrayPattern":
      for (const item of node.elements) yield* bindingsOf(item);
      return;
    case "ObjectPattern":
      for (const item of node.properties) {
        yield* bindingsOf(item.type === "Property" ? item.value : item);
      }
      return;
    default:
  }
}

/** Whether a name is a use: `ui` in `<ui.Button>`, and not `title` in `<div title>`. */
function isUse(node: Node): node is Named {
  if (node.type === "Identifier") return !isLabel(node);
  if (node.type !== "JSXIdentifier") return false;
  const around = outer(node);
  return around?.type === "JSXMemberExpression"
    ? around.object === node
    : around?.type === "JSXOpeningElement" ||
      around?.type === "JSXClosingElement";
}

/** Whether a name stands where only a type can: `Row` in `Row[]`, not in `typeof Row`. */
function isTypePlace(node: Named): boolean {
  let around = outer(node);
  // The first name of `ts.Node` in a type is a namespace.
  while (around?.type === "TSQualifiedName") around = outer(around);
  return around?.type === "TSTypeReference";
}

/** The declarations that make a type or a namespace, and those that can bring one. */
const types = new Set<string>([
  "ClassDeclaration",
  "ClassExpression",
  "ImportDefaultSpecifier",
  "ImportNamespaceSpecifier",
  "ImportSpecifier",
  "TSEnumDeclaration",
  "TSImportEqualsDeclaration",
  "TSInterfaceDeclaration",
  "TSMappedType",
  "TSModuleDeclaration",
  "TSTypeAliasDeclaration",
  "TSTypeParameter",
]);

/** Whether a declaration makes a value and no type. */
const isValue = (name: Node): boolean => !types.has(outer(name)?.type ?? "");

/** `<div>` names an element of the page, and `<Row>` a variable. */
function isElement(node: Named): boolean {
  if (node.type !== "JSXIdentifier") return false;
  if (outer(node)?.type === "JSXMemberExpression") return false;
  const [first = ""] = node.name;
  return first >= "a" && first <= "z";
}

function read(root: Node): Owners {
  const owners = new Map<Node, Draft>();
  const waiting: { name: Named; scope: Scope }[] = [];
  /** Names at their declaration. The walk meets them again, and they are no uses. */
  const declared = new Set<Node>();

  function declare(scope: Scope, name: Node | null | undefined) {
    if (name?.type !== "Identifier") return;
    let variable = scope.names.get(name.name);
    if (!variable) {
      variable = {
        name: name.name,
        declarations: [],
        uses: [],
        scope: scope.node,
      };
      scope.names.set(name.name, variable);
    }
    variable.declarations.push(name);
    owners.set(name, variable);
    declared.add(name);
  }

  function hoisted(scope: Scope): Scope {
    let at = scope;
    while (!at.isFunction && at.around) at = at.around;
    return at;
  }

  /** Declare what a node adds to the scope around it, or to its own scope. */
  function enter(node: Node, around: Scope | undefined): Scope {
    // `declare global { … }` adds to the global names. It makes none called `global`.
    const isGlobal = "kind" in node && node.kind === "global";
    if (around && named.has(node.type) && "id" in node && !isGlobal) {
      declare(around, node.id as Node | null);
    }
    const parameters = parametersOf(node);
    // The body of a function is a block of its own: a parameter cannot see its names.
    const isOwn = !around || scoped.has(node.type) ||
      parameters !== undefined ||
      // `<Row>(rows: Row[]) => Row` in an interface. Deno lists the field in each node.
      ("typeParameters" in node && !!node.typeParameters);
    const scope: Scope = isOwn
      ? {
        node,
        isFunction: !around || parameters !== undefined ||
          node.type === "StaticBlock" || node.type === "TSModuleBlock",
        around,
        names: new Map(),
      }
      : around;
    if (ownName.has(node.type) && "id" in node) {
      declare(scope, node.id as Node | null);
    }
    for (const item of parameters ?? []) {
      for (const name of bindingsOf(item)) declare(scope, name);
    }
    switch (node.type) {
      case "CatchClause":
        for (const name of bindingsOf(node.param)) declare(scope, name);
        break;
      case "VariableDeclaration": {
        const target = node.kind === "var" ? hoisted(scope) : scope;
        for (const { id } of node.declarations) {
          for (const name of bindingsOf(id)) declare(target, name);
        }
        break;
      }
      case "ImportSpecifier":
      case "ImportDefaultSpecifier":
      case "ImportNamespaceSpecifier":
        declare(scope, node.local);
        break;
      case "TSTypeParameter": {
        // `infer Row` belongs to the whole question, also inside a function type.
        let target = scope;
        if (outer(node)?.type === "TSInferType") {
          while (target.node.type !== "TSConditionalType" && target.around) {
            target = target.around;
          }
        }
        declare(target, node.name as Node);
        break;
      }
      case "TSMappedType":
        if ("key" in node) declare(scope, node.key as Node);
        break;
      default:
    }
    return scope;
  }

  function visit(node: Node, around: Scope | undefined) {
    const scope = enter(node, around);
    if (isUse(node) && !declared.has(node) && !isElement(node)) {
      waiting.push({ name: node, scope });
    }
    for (const child of childrenOf(node)) visit(child, scope);
  }
  visit(root, undefined);

  // `let` and functions can be used above their declaration, so this comes last.
  for (const { name, scope } of waiting) {
    // A type parameter is read before the walk meets its declaration.
    if (declared.has(name)) continue;
    const isType = isTypePlace(name);
    let at: Scope | undefined = scope;
    let variable: Draft | undefined;
    while (at && !variable) {
      variable = at.names.get(name.name);
      // `Record<string, Row>` is no use of a component `Record`.
      if (isType && variable?.declarations.every(isValue)) variable = undefined;
      at = at.around;
    }
    if (!variable) continue;
    variable.uses.push(name);
    owners.set(name, variable);
  }
  return owners;
}

function ownersOf({ sourceCode: { ast } }: Context): Owners {
  const known = files.get(ast);
  if (known) return known;
  const owners = read(ast);
  files.set(ast, owners);
  return owners;
}

/** Return the variable that a name belongs to, or nothing for a global.
 *
 * The first call reads the whole file. Ask for it after a cheap check, so a file that
 * has nothing for a rule costs nothing. */
export const variableOf = (
  context: Context,
  node: Node | null | undefined,
): Variable | undefined => node ? ownersOf(context).get(node) : undefined;

/** Return every variable of a file once. */
export const variablesOf = (context: Context): ReadonlySet<Variable> =>
  new Set(ownersOf(context).values());

/** Whether a use gives a variable a new value: `a = 1`, `a++`, `[a] = pair` or
 * `for (a of rows)`. */
export function isWrite(node: Node): boolean {
  let at = node;
  for (let around = outer(at); around; around = outer(at)) {
    switch (around.type) {
      case "AssignmentExpression":
      case "ForInStatement":
      case "ForOfStatement":
        return around.left === at;
      case "UpdateExpression":
        return true;
      case "AssignmentPattern":
        if (around.left !== at) return false;
        break;
      case "Property":
        if (around.value !== at || outer(around)?.type !== "ObjectPattern") {
          return false;
        }
        break;
      case "ArrayPattern":
      case "ObjectPattern":
      case "RestElement":
      case "TSAsExpression":
      case "TSNonNullExpression":
      case "TSSatisfiesExpression":
        break;
      default:
        return false;
    }
    at = around;
  }
  return false;
}

/** Whether a variable keeps the value of its declaration. */
export const isFixed = ({ declarations, uses }: Variable): boolean =>
  declarations.length === 1 && !uses.some(isWrite);
