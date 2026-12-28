/** Rules for names: exact, short, and in the case that tells what they are.
 * @module
 */
import { outer } from "./report.js";

/** @typedef {Deno.lint.RuleContext} Context */

/** Roles that hide what the thing is. */
const roles = /(?:Manager|Helpers?|Utils?|Processor|Thing|Stuff|Misc)$/;
/** Shortened names that make the reader look up. */
const locals =
  /^(?:res|resp|tmp|obj|arr|str|val|cb|tx|txn|foo|stuff|thing)\d*$/;

/** Count the words of a name. An acronym and a product name are one word each, and
 * a role suffix is free.
 * @param {string} name */
const count = (name) =>
  name.replace(/(?:Schema|Type|Error|Options)$/, "").replace(
    /(Open|Click|Git|Log|Post|Type|Java)(Api|House|Telemetry|Hub|Tape|Hog|Script)/g,
    (_, first, last) => first + last.toLowerCase(),
  ).match(
    /[A-Z]+(?![a-z])|[A-Z]?[a-z]+|\d+/g,
  )?.length ?? 0;

/** Whether the declaration is exported where it stands.
 * @param {Deno.lint.Node} node */
const exported = (node) => outer(node)?.type.startsWith("Export") ?? false;

/** Report a name that needs its implementation to be understood. A verb such as
 * `run` is fine: the module that exports it is its namespace, as in `workflow.run`.
 * @type {Deno.lint.Rule} */
export const exactName = {
  create(context) {
    /** @param {Deno.lint.Identifier} id
     * @param {string} message */
    const report = (id, message) => context.report({ node: id, message });
    /** @param {{ id?: Deno.lint.Identifier | null }} node */
    function type({ id }) {
      if (!id) return;
      const role = roles.exec(id.name)?.[0];
      if (role) {
        report(
          id,
          `Name the concrete thing. "${role}" does not say what it owns or does.`,
        );
      } else if (/^I[A-Z][a-z]/.test(id.name)) {
        report(id, `Leave out the "I". The reader sees that it is a type.`);
      }
    }
    /** @param {Deno.lint.Node} id */
    const local = (id) => {
      if (id.type === "Identifier" && locals.test(id.name)) {
        report(id, `Write what "${id.name}" holds.`);
      }
    };
    /** @param {{ params: unknown[] }} node */
    const parameters = ({ params }) =>
      params.forEach((item) => local(/** @type {Deno.lint.Node} */ (item)));
    return {
      ClassDeclaration: type,
      TSInterfaceDeclaration: type,
      TSTypeAliasDeclaration: type,
      VariableDeclarator: ({ id }) => local(id),
      ArrowFunctionExpression: parameters,
      FunctionDeclaration: parameters,
      FunctionExpression: parameters,
    };
  },
};

/** Report an exported name of more than four words. One is best, and three is the
 * point to look again. The package, the file and the namespace already tell the
 * rest: `storage.open`, not `openStorageDatabase`.
 * @type {Deno.lint.Rule} */
export const shortName = {
  create(context) {
    /** @param {Deno.lint.Node | null | undefined} id */
    function check(id) {
      if (id?.type !== "Identifier" || /^[A-Z0-9_]+$/.test(id.name)) return;
      const words = count(id.name);
      if (words > 4) {
        context.report({
          node: id,
          message:
            `${words} words. Let the file and the import namespace carry the context, or split the responsibility.`,
        });
      }
    }
    /** @param {Deno.lint.Node & { id?: Deno.lint.Node | null }} node */
    const own = (node) => exported(node) && check(node.id);
    return {
      FunctionDeclaration: own,
      ClassDeclaration: own,
      TSInterfaceDeclaration: own,
      TSTypeAliasDeclaration: own,
      VariableDeclaration(node) {
        if (exported(node)) node.declarations.forEach(({ id }) => check(id));
      },
    };
  },
};

/** Whether a value is the result of work: a function, an awaited value, or a call
 * that reads or builds something.
 * @param {Deno.lint.Node | null} node
 * @returns {boolean} */
const worked = (node) =>
  node?.type === "AwaitExpression" ||
  node?.type === "ArrowFunctionExpression" ||
  (node?.type === "CallExpression" &&
    node.callee.type === "MemberExpression" &&
    node.callee.property.type === "Identifier" &&
    /^(?:parse|create|load|read|get|open|connect)(?:Sync|Async)?$/.test(
      node.callee.property.name,
    ));

/** Keep one case for each kind of name: `camelCase` for values, `PascalCase` for
 * types and schemas, and `UPPER_CASE` only for a fixed constant.
 * @type {Deno.lint.Rule} */
export const nameCase = {
  create(context) {
    /** @param {Deno.lint.Node | null | undefined} id */
    function value(id) {
      if (id?.type !== "Identifier" || !/[a-z]_[a-z]/.test(id.name)) return;
      context.report({
        node: id,
        message:
          `Use camelCase. Keep the spelling of an outside format at the place that reads it.`,
      });
    }
    /** @param {{ id?: Deno.lint.Node | null }} node */
    function type({ id }) {
      if (id?.type === "Identifier" && !/^[A-Z][A-Za-z0-9]*$/.test(id.name)) {
        context.report({ node: id, message: "Use PascalCase for a type." });
      }
    }
    return {
      ClassDeclaration: type,
      TSInterfaceDeclaration: type,
      TSTypeAliasDeclaration: type,
      FunctionDeclaration: ({ id }) => value(id),
      VariableDeclarator({ id, init }) {
        value(id);
        if (
          id.type === "Identifier" && /^[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+$/.test(
            id.name,
          ) && worked(init)
        ) {
          context.report({
            node: id,
            message:
              "Use camelCase. UPPER_CASE says that the value is a fixed constant.",
          });
        }
      },
    };
  },
};

/** Calls of Zod that build a schema. */
const schema =
  /^z\.(?:strictObject|looseObject|object|discriminatedUnion|union|enum|array|record|tuple|string|number|int|literal|iso|url|email|uuid|codec|custom|lazy|map|set|xor|templateLiteral)\b/;

/** Name a Zod schema `…Schema` and the type that comes from it `…Type`, so both
 * have one owner and an import shows its role. Report an interface that writes the
 * shape of a schema a second time.
 * @type {Deno.lint.Rule} */
export const schemaName = {
  create(context) {
    let zod = false;
    /** @type {Deno.lint.Identifier[]} */
    const shapes = [];
    /** @type {Set<string>} */
    const schemas = new Set();
    return {
      TSInterfaceDeclaration: ({ id }) => void shapes.push(id),
      "Program:exit"() {
        for (const id of shapes) {
          if (!zod || !schemas.has(id.name.replace(/Type$/, ""))) continue;
          context.report({
            node: id,
            message:
              "The schema already has this shape. Write z.infer<typeof …Schema>, so the two cannot differ.",
          });
        }
      },
      ImportDeclaration(node) {
        if (/^(?:npm:)?zod\b/.test(node.source.value)) zod = true;
      },
      VariableDeclarator({ id, init }) {
        if (!zod || !init || id.type !== "Identifier") return;
        if (id.name.endsWith("Schema")) {
          // An annotation such as `z.ZodType<Row>` needs the shape by name.
          if (!id.typeAnnotation) schemas.add(id.name.slice(0, -6));
          return;
        }
        const text = context.sourceCode.getText(init);
        if (id.name.endsWith("Codec") && /^z\.codec\(/.test(text)) return;
        // `.parse(…)` at the end gives a value, not a schema.
        if (schema.test(text) && !/\.(?:safeP|p)arse(?:Async)?\(/.test(text)) {
          context.report({
            node: id,
            message: "End the name of a schema with Schema, in PascalCase.",
          });
        }
      },
      TSTypeAliasDeclaration(node) {
        const text = context.sourceCode.getText(node.typeAnnotation);
        if (
          /^z\.(?:output|infer|input)<typeof \w+>$/.test(text) &&
          !/(?:Type|Input|Output)$/.test(node.id.name)
        ) {
          context.report({
            node: node.id,
            message: "End the type of a schema with Type.",
          });
        }
      },
    };
  },
};
