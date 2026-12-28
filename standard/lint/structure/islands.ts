/** Check the islands of an Astro site: which component starts in the browser, and what it
 * receives there.
 * @module
 * Oxlint and Deno lint read only the script of an `.astro` file. The template needs the
 * compiler of Astro, which gives the same tree as for any other file. It is a native
 * module, so this loads it only for a project that has templates.
 *
 * The rules about `set:html` come from eslint-plugin-astro. The others follow the
 * documentation of Astro and our guide about renderers; no public lint has them.
 */
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import type { ESTree, Node } from "../engine/rule.ts";
import { keyOf } from "../engine/tree.ts";
import { below, childrenOf } from "../engine/walk.ts";
import type { Options } from "./mod.ts";
import { find, type Finding } from "./project.ts";
import { lineAt } from "./source.ts";

/** A node of the compiler. It has a start in place of a range. */
type Placed = Node & { start: number };

/** What a template imports or declares under a name. */
interface Names {
  /** The module of each imported name. */
  modules: ReadonlyMap<string, string>;
  /** Names of functions. */
  functions: ReadonlySet<string>;
}

/** One attribute with its whole name, such as `client:only`. */
interface Attribute {
  name: string;
  node: ESTree.JSXAttribute;
}

/** Return `client:only` for a name with or without a namespace of its own. */
function nameOf({ name }: ESTree.JSXAttribute): string {
  return name.type === "JSXNamespacedName"
    ? `${name.namespace.name}:${name.name.name}`
    : name.name;
}

const attributesOf = (
  { attributes }: ESTree.JSXOpeningElement,
): Attribute[] =>
  attributes.flatMap((node) =>
    node.type === "JSXAttribute" ? [{ name: nameOf(node), node }] : []
  );

/** Return the first name of a tag: `Panel` for `<Panel>` and `<Panel.Row>`. */
function rootOf(name: Node): string | undefined {
  if (name.type === "JSXIdentifier") return name.name;
  return name.type === "JSXMemberExpression" ? rootOf(name.object) : undefined;
}

function namesOf(program: Node | undefined): Names {
  const modules = new Map<string, string>();
  const functions = new Set<string>();
  for (const step of program ? childrenOf(program) : []) {
    if (step.type === "ImportDeclaration") {
      for (const { local } of step.specifiers) {
        modules.set(local.name, step.source.value);
      }
    }
    if (step.type === "FunctionDeclaration" && step.id) {
      functions.add(step.id.name);
    }
    if (step.type !== "VariableDeclaration") continue;
    for (const { id, init } of step.declarations) {
      const isFunction = init?.type === "ArrowFunctionExpression" ||
        init?.type === "FunctionExpression";
      if (id.type === "Identifier" && isFunction) functions.add(id.name);
    }
  }
  return { modules, functions };
}

/** Return the value of an attribute, without its braces. */
const valueOf = (node: ESTree.JSXAttribute): Node | undefined =>
  node.value?.type === "JSXExpressionContainer"
    ? node.value.expression
    : node.value ?? undefined;

/** Whether a value is a function, or an object with one in it. */
function hasFunction(value: Node | undefined, names: Names): boolean {
  switch (value?.type) {
    case "ArrowFunctionExpression":
    case "FunctionExpression":
      return true;
    case "Identifier":
      return names.functions.has(value.name);
    case "ObjectExpression":
      return value.properties.some((item) =>
        item.type === "Property" && keyOf(item) !== undefined &&
        hasFunction(item.value, names)
      );
    default:
      return false;
  }
}

/** Whether an element shows something in the place of an island. */
const hasFallback = ({ children }: ESTree.JSXElement): boolean =>
  children.some((child) =>
    child.type === "JSXElement" &&
    attributesOf(child.openingElement).some(({ name, node }) => {
      const value = valueOf(node);
      return name === "slot" && value?.type === "Literal" &&
        value.value === "fallback";
    })
  );

/** Whether an element has content of its own. */
const hasContent = ({ children }: ESTree.JSXElement): boolean =>
  children.some((child) => child.type !== "JSXText" || !!child.value.trim());

/** One problem before it has a file. */
type Problem = Pick<Finding, "isWarning" | "message" | "rule"> & { at: Node };

/** Check one element. */
function* checkElement(
  node: ESTree.JSXElement,
  names: Names,
  isInList: boolean,
): Generator<Problem> {
  const { openingElement: opening } = node;
  const attributes = attributesOf(opening);
  const get = (name: string) =>
    attributes.find((item) => item.name === name)?.node;

  const html = get("set:html");
  const text = get("set:text");
  if (html && text) {
    yield {
      rule: "island-content",
      at: text,
      message: "`set:html` and `set:text` write the same place. Keep one.",
    };
  } else if ((html || text) && hasContent(node)) {
    yield {
      rule: "island-content",
      at: html ?? text ?? node,
      message:
        "This replaces the content between the tags. Remove one of them.",
    };
  }

  const module = names.modules.get(rootOf(opening.name) ?? "") ?? "";
  const start = attributes.find(({ name }) => name.startsWith("client:"));
  const isAstro = module.endsWith(".astro");
  const later = get("server:defer");
  if (later && module && !isAstro) {
    yield {
      rule: "island-directive",
      at: later,
      message:
        "`server:defer` works for an Astro component only. Put this one inside an `.astro` file.",
    };
  }
  if (later && isAstro && !hasFallback(node)) {
    yield {
      rule: "island-fallback",
      isWarning: true,
      at: later,
      message:
        'The page has a hole until the server answers. Add an element with `slot="fallback"` of the same size.',
    };
  }
  if (!start) return;
  if (isAstro) {
    yield {
      rule: "island-directive",
      at: start.node,
      message:
        `An Astro component has no script for the browser, so \`${start.name}\` does nothing. Put it on the component inside.`,
    };
    return;
  }
  if (start.name === "client:only") {
    if (!start.node.value) {
      yield {
        rule: "island-directive",
        at: start.node,
        message:
          'Astro cannot tell who draws this. Name it: `client:only="react"`.',
      };
    }
    if (!hasFallback(node)) {
      yield {
        rule: "island-fallback",
        isWarning: true,
        at: start.node,
        message:
          'The page is empty here until the script runs. Add an element with `slot="fallback"`.',
      };
    }
  }
  if (isInList) {
    yield {
      rule: "island-list",
      isWarning: true,
      at: start.node,
      message:
        "Each row starts its own island. Make one island that gets the whole list.",
    };
  }
  for (const { name, node: item } of attributes) {
    if (!hasFunction(valueOf(item), names)) continue;
    yield {
      rule: "island-props",
      at: item,
      message:
        `A function cannot travel to the browser, so \`${name}\` arrives empty. Make it inside the island.`,
    };
  }
}

/** Methods that draw something for each row. */
const lists = new Set(["flatMap", "map"]);

/** Check one template. */
function* checkTree(tree: Node, names: Names): Generator<Problem> {
  function* visit(node: Node, isInList: boolean): Generator<Problem> {
    if (node.type === "JSXElement") yield* checkElement(node, names, isInList);
    const isList = node.type === "CallExpression" &&
      node.callee.type === "MemberExpression" &&
      node.callee.property.type === "Identifier" &&
      lists.has(node.callee.property.name);
    for (const child of childrenOf(node)) {
      yield* visit(child, isInList || isList);
    }
  }
  yield* visit(tree, false);
}

/** Return every finding in the templates of a repository. It writes nothing, and it does
 * nothing when there is no `.astro` file.
 * @throws {Error} When the compiler cannot start. It needs `--allow-ffi` in Deno. */
export async function checkIslands(
  root: string,
  { off = [] }: Options = {},
): Promise<Finding[]> {
  const paths = find(resolve(root), "**/*.astro");
  if (paths.length === 0) return [];
  const { parse } = await import("@astrojs/compiler-rs").catch(
    (cause: unknown) => {
      throw new Error(
        "The compiler of Astro did not start. Give Deno `--allow-ffi`, or leave out the templates.",
        { cause },
      );
    },
  );
  return paths.flatMap((path) => {
    const text = readFileSync(join(resolve(root), path), "utf8");
    // Astro itself reports a template that it cannot read.
    const tree = parse(text).ast as unknown as Node;
    const program = [...below(tree, ({ type }) => !type.startsWith("JSX"))]
      .find(({ type }) => type === "Program");
    return [...checkTree(tree, namesOf(program))]
      .filter(({ rule }) => !off.includes(rule))
      .map(({ at, ...problem }) => ({
        ...problem,
        path,
        line: lineAt(text, (at as Placed).start),
      }));
  });
}
