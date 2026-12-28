import { isShadowed, usesOf } from "../../engine/names.ts";
import { report } from "../../engine/report.ts";
import type { Edit, ESTree, Node, Rule } from "../../engine/rule.ts";
import { outer } from "../../engine/tree.ts";
import { isPascal } from "../../engine/words.ts";

/** Everybody reads `z.ZodType` and `React.ReactNode`. */
const conventional = new Set(["react", "zod", "fast-check"]);

/** One place that reads a type through its namespace. */
interface Use {
  name: string;
  node: Node;
  /** A schema, or `typeof` one, exists when the program runs. */
  isValue: boolean;
}

/** A namespace import, and the types that the file reads through it. */
interface Space {
  name: string;
  from: ESTree.ImportDeclaration;
  uses: Use[];
}

const isSchema = (name: string): boolean =>
  isPascal(name) && name.endsWith("Schema") && name !== "Schema";

/** Return what `import { Row as Entry }` calls the thing: here and in its module. */
function namedImports(node: ESTree.ImportDeclaration): Map<string, string> {
  return new Map(node.specifiers.flatMap((item) => {
    if (item.type !== "ImportSpecifier") return [];
    if (item.imported.type !== "Identifier") return [];
    return [[item.imported.name, item.local.name] as const];
  }));
}

/** Whether a qualified name belongs to `typeof storage.open`. */
function isAsked(node: Node): boolean {
  let around = outer(node);
  while (around?.type === "TSQualifiedName") around = outer(around);
  return around?.type === "TSTypeQuery";
}

/** Rewrite `storage.Store` as `Store`, with an import of its own. A type or a
 * schema has a role in its name, so the namespace adds nothing. `storage.open()`
 * stays. It reports a name that the file already has, because a person must choose
 * the new one. */
export const namedTypes: Rule = {
  meta: { type: "suggestion", fixable: "code" },
  create(context) {
    const { sourceCode } = context;
    const spaces = new Map<string, Space>();
    const imports: ESTree.ImportDeclaration[] = [];

    /** Write the import for the new names, or add them to one that exists. */
    function addImport(
      { name: space, from, uses }: Space,
      missing: readonly string[],
      values: ReadonlySet<string>,
    ): Edit[] {
      if (missing.length === 0) return [];
      const existing = values.size
        ? undefined
        : imports.find((node) =>
          node.importKind === "type" &&
          node.source.value === from.source.value &&
          node.specifiers.at(-1)?.type === "ImportSpecifier"
        );
      const last = existing?.specifiers.at(-1);
      if (last) {
        const more = missing.map((name) => `, ${name}`).join("");
        return [{ range: [last.range[1], last.range[1]], text: more }];
      }
      const listed = missing.map((name) => {
        const isMarked = values.size > 0 && !values.has(name);
        return isMarked ? `type ${name}` : name;
      }).join(", ");
      const kind = values.size ? "import" : "import type";
      const source = sourceCode.getText(from.source);
      const line = `${kind} { ${listed} } from ${source};`;
      // The import itself is the first use. Without another one, the namespace can go.
      const isDone = usesOf(context, space).length === uses.length + 1;
      if (isDone) return [{ range: from.range, text: line }];
      return [{ range: [from.range[1], from.range[1]], text: `\n${line}` }];
    }

    function check(space: Space) {
      // `(row) => row.RowSchema` reads its parameter. A type has no such parameter.
      const isHidden = space.uses.length > 0 && isShadowed(context, space.name);
      const uses = isHidden
        ? space.uses.filter(({ node }) => node.type === "TSQualifiedName")
        : space.uses;
      const [first] = uses;
      if (!first) return;
      const wanted = [...new Set(uses.map(({ name }) => name))].sort();
      const known = new Map(
        imports.filter(({ source }) => source.value === space.from.source.value)
          .flatMap((node) => [...namedImports(node)]),
      );
      const missing = wanted.filter((name) => !known.has(name));
      const taken = missing.filter((name) => usesOf(context, name).length > 0);
      const values = new Set(
        uses.filter(({ isValue }) => isValue).map(({ name }) => name),
      );
      // A type-only import of a schema gives no value.
      const isUnsure = isHidden || [...values].some((name) => known.has(name));
      if (taken.length) {
        const names = taken.join(", ");
        return report(context, {
          at: first.node,
          message:
            `Import ${names} by name, not through \`${space.name}\`. This file uses the name already, so choose another: \`${
              taken[0]
            } as …\`.`,
        });
      }
      report(context, {
        at: first.node,
        message: `Import ${
          wanted.join(", ")
        } by name, not through \`${space.name}\`.`,
        edits: isUnsure ? undefined : [
          ...addImport({ ...space, uses }, missing, values),
          ...uses.map(({ node, name }) => ({
            range: node.range,
            text: known.get(name) ?? name,
          })),
        ],
      });
    }
    return {
      ImportDeclaration(node) {
        const [first] = node.specifiers;
        if (first?.type !== "ImportNamespaceSpecifier") {
          imports.push(node);
        } else if (!conventional.has(node.source.value)) {
          const { name } = first.local;
          spaces.set(name, { name, from: node, uses: [] });
        }
      },
      TSQualifiedName(node) {
        if (node.left.type !== "Identifier") return;
        const { name } = node.right;
        const isValue = isAsked(node);
        // `typeof storage.open` asks for an operation, so the namespace stays.
        if (isValue ? !isSchema(name) : !isPascal(name)) return;
        spaces.get(node.left.name)?.uses.push({ name, node, isValue });
      },
      MemberExpression(node) {
        if (node.computed || node.object.type !== "Identifier") return;
        if (node.property.type !== "Identifier") return;
        const { name } = node.property;
        if (!isSchema(name)) return;
        spaces.get(node.object.name)?.uses.push({ name, node, isValue: true });
      },
      "Program:exit": () => spaces.forEach(check),
    };
  },
};
