import { specifierOf } from "../../engine/imports.ts";
import { report } from "../../engine/report.ts";
import type { Identifier, Node, Rule } from "../../engine/rule.ts";

/** Functions of Zod that build a schema. */
const builders = new Set([
  "array",
  "codec",
  "custom",
  "discriminatedUnion",
  "email",
  "enum",
  "int",
  "iso",
  "lazy",
  "literal",
  "looseObject",
  "map",
  "number",
  "object",
  "record",
  "set",
  "strictObject",
  "string",
  "templateLiteral",
  "tuple",
  "union",
  "url",
  "uuid",
  "xor",
]);
/** Methods that end a schema and give a value. */
const parsers = new Set(["parse", "parseAsync", "safeParse", "safeParseAsync"]);
/** Types of Zod that read a schema. */
const readers = new Set(["infer", "input", "output"]);
const typeRoles = ["Type", "Input", "Output"];

/** Return the names of a chain from its start: `z.string().min(1)` gives `z`,
 * `string` and `min`. A function inside the chain has its own names. */
function chainOf(node: Node | null): string[] {
  switch (node?.type) {
    case "Identifier":
      return [node.name];
    case "CallExpression":
      return chainOf(node.callee);
    case "MemberExpression":
      if (node.property.type !== "Identifier") return [];
      return [...chainOf(node.object), node.property.name];
    default:
      return [];
  }
}

/** Return the builder of a schema, or nothing for another value. */
function builderOf(node: Node | null, zod: string): string | undefined {
  const [start, builder, ...rest] = chainOf(node);
  if (start !== zod || !builder || !builders.has(builder)) return;
  if (rest.some((name) => parsers.has(name))) return;
  return builder;
}

/** Name a Zod schema `…Schema` and the type that comes from it `…Type`, so both
 * have one owner and an import shows its role. Report an interface that writes the
 * shape of a schema a second time. */
export const schemaName: Rule = {
  meta: { type: "suggestion" },
  create(context) {
    /** What this file calls Zod. */
    let zod = "";
    const shapes: Identifier[] = [];
    const schemas = new Set<string>();
    return {
      ImportDeclaration({ source, specifiers }) {
        if (specifierOf(source.value).name !== "zod") return;
        zod = specifiers.find(({ local }) => local.name === "z")?.local.name ??
          specifiers[0]?.local.name ?? "";
      },
      TSInterfaceDeclaration: ({ id }) => void shapes.push(id),
      VariableDeclarator({ id, init }) {
        if (!zod || id.type !== "Identifier" || !init) return;
        if (id.name.endsWith("Schema")) {
          // An annotation such as `z.ZodType<Row>` needs the shape by name.
          if (!id.typeAnnotation) schemas.add(id.name.slice(0, -6));
          return;
        }
        const builder = builderOf(init, zod);
        if (!builder) return;
        if (builder === "codec" && id.name.endsWith("Codec")) return;
        report(context, {
          at: id,
          message: "End the name of a schema with Schema, in PascalCase.",
        });
      },
      TSTypeAliasDeclaration({ id, typeAnnotation: type }) {
        if (!zod || type.type !== "TSTypeReference") return;
        const { typeName, typeArguments } = type;
        if (typeName.type !== "TSQualifiedName") return;
        if (typeName.left.type !== "Identifier") return;
        if (typeName.left.name !== zod) return;
        if (!readers.has(typeName.right.name)) return;
        const [query] = typeArguments?.params ?? [];
        if (query?.type !== "TSTypeQuery") return;
        if (query.exprName.type !== "Identifier") return;
        if (typeRoles.some((role) => id.name.endsWith(role))) return;
        report(context, {
          at: id,
          message: "End the type of a schema with Type.",
        });
      },
      "Program:exit"() {
        if (!zod) return;
        for (const id of shapes) {
          const { name } = id;
          const shape = name.endsWith("Type") ? name.slice(0, -4) : name;
          if (!schemas.has(shape)) continue;
          report(context, {
            at: id,
            message:
              "The schema already has this shape. Write z.infer<typeof …Schema>, so the two cannot differ.",
          });
        }
      },
    };
  },
};
