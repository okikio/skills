/** Read the places that name a module, and the name itself.
 * @module
 */
import { importOf } from "./calls.ts";
import { usesOf } from "./names.ts";
import type { Context, Edit, ESTree, Visitor } from "./rule.ts";

/** Visit every place that names a module, `import type` and `import()` included. */
export const eachImport = (
  check: (source: ESTree.StringLiteral) => void,
): Visitor => ({
  ImportDeclaration: ({ source }) => check(source),
  ExportAllDeclaration: ({ source }) => check(source),
  ExportNamedDeclaration({ source }) {
    if (source) check(source);
  },
  ImportExpression({ source }) {
    if (source.type === "Literal" && typeof source.value === "string") {
      check(source as ESTree.StringLiteral);
    }
  },
});

/** A name with the quotes that the file has. */
export function quoted({ raw }: ESTree.StringLiteral, name: string): string {
  const quote = raw?.[0] ?? '"';
  return `${quote}${name}${quote}`;
}

/** What an import names: `npm:@std/expect@1/fn` has all four parts. */
export interface Specifier {
  /** `npm:`, `jsr:`, `node:`, `https:`, or nothing for a bare name. */
  scheme: string;
  /** Package name with its scope. */
  name: string;
  version: string;
  /** What follows the package, such as `/fn`. */
  path: string;
}

/** Read the name of a module. A relative path has a `path` and no `name`. */
export function specifierOf(value: string): Specifier {
  if (value.startsWith(".") || value.startsWith("#") || value.startsWith("/")) {
    return { scheme: "", name: "", version: "", path: value };
  }
  const colon = value.indexOf(":");
  const scheme = value.slice(0, colon + 1);
  let rest = value.slice(colon + 1);
  if (scheme === "http:" || scheme === "https:") {
    return { scheme, name: "", version: "", path: rest };
  }
  // Both `jsr:@std/expect` and `jsr:/@std/expect` are right.
  if (rest.startsWith("/")) rest = rest.slice(1);
  const [first = "", second = "", ...more] = rest.split("/");
  const isScoped = first.startsWith("@");
  const own = isScoped ? `${first}/${second}` : first;
  const below = isScoped ? more : [second, ...more].filter(Boolean);
  const at = own.indexOf("@", 1);
  return {
    scheme,
    name: at < 0 ? own : own.slice(0, at),
    version: at < 0 ? "" : own.slice(at + 1),
    path: below.map((part) => `/${part}`).join(""),
  };
}

/** Return the edits that make a name of a module available, or nothing when the file
 * uses the name for something else. The list is empty when the import is there. */
export function addImport(
  context: Context,
  module: string,
  name: string,
): Edit[] | undefined {
  const own = usesOf(context, name);
  if (own.length > 0) {
    const isSame = own.every((use) => {
      const found = importOf(context, use);
      return found?.module === module && found.name === name;
    });
    return isSame ? [] : undefined;
  }
  const { ast } = context.sourceCode;
  const imports = ast.body.filter((item) => item.type === "ImportDeclaration");
  const list = imports.find((item) =>
    item.source.value === module && item.importKind !== "type" &&
    item.specifiers.at(-1)?.type === "ImportSpecifier"
  );
  const last = list?.specifiers.at(-1);
  if (last) {
    return [{ range: [last.range[1], last.range[1]], text: `, ${name}` }];
  }
  const [first] = imports;
  if (!first) return;
  const quote = first.source.raw?.[0] ?? '"';
  return [{
    range: [first.range[0], first.range[0]],
    text: `import { ${name} } from ${quote}${module}${quote};\n`,
  }];
}
