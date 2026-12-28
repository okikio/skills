/** Rules for imports: by name, from the package root, and never around an export.
 * @module
 */
import { existsSync, statSync } from "node:fs";
import { dirname, relative, resolve, sep } from "node:path";
import { own, owner } from "./owners.js";
import { outer } from "./report.js";

/** @typedef {Deno.lint.RuleContext} Context */

/** Visit every place that names a module, `import type` and `import()` included.
 * @param {(source: Deno.lint.StringLiteral) => void} check
 * @returns {Deno.lint.LintVisitor} */
export const each = (check) => ({
  ImportDeclaration: ({ source }) => check(source),
  ExportAllDeclaration: ({ source }) => check(source),
  ExportNamedDeclaration({ source }) {
    if (source) check(/** @type {Deno.lint.StringLiteral} */ (source));
  },
  ImportExpression({ source }) {
    if (source.type === "Literal" && typeof source.value === "string") {
      check(/** @type {Deno.lint.StringLiteral} */ (source));
    }
  },
});

/** Keep the quotes of the file in a new import.
 * @param {Deno.lint.StringLiteral} source
 * @param {string} name */
const quoted = (source, name) => {
  const quote = source.raw[0] ?? '"';
  return `${quote}${name}${quote}`;
};

/** Keep application imports independent of an agent's local installation.
 * @type {Deno.lint.Rule} */
export const noSkillImport = {
  create(context) {
    return each((source) => {
      if (
        /(?:^|\/)\.(?:agents|claude)\/skills\//.test(
          source.value.replaceAll("\\", "/"),
        )
      ) {
        context.report({
          node: source,
          message:
            "Use a declared project dependency instead of importing from an installed skill.",
        });
      }
    });
  },
};

const code = [".ts", ".tsx", ".mts", ".js", ".jsx", ".mjs"];

/** Write the real file in a relative import: `./rows.ts`, not `./rows` or
 * `./rows.js`. Deno, Node and a bundler then find the same file without a search.
 * @type {Deno.lint.Rule} */
export const fileExtension = {
  create(context) {
    return each((source) => {
      const { value } = source;
      if (!/^\.{1,2}(?:\/|$)/.test(value) || /[?#]/.test(value)) return;
      const path = resolve(dirname(context.filename), value);
      if (existsSync(path) && !statSync(path).isDirectory()) return;
      const plain = value.replace(/\.[cm]?jsx?$/, "").replace(/\/$/, "");
      const base = resolve(dirname(context.filename), plain);
      const end = [...code, ...code.map((item) => `/index${item}`)]
        .find((item) => existsSync(base + item));
      // A file that does not exist is for the type checker to report.
      if (!end) return;
      context.report({
        node: source,
        message: `Write the real file name: ${plain}${end}`,
        fix: (fixer) => fixer.replaceText(source, quoted(source, plain + end)),
      });
    });
  },
};

/** Rewrite `../resources/rows.ts` as `#/resources/rows.ts` inside a package. The
 * reader sees where the file is, and it can move without a change to its imports.
 * The manifest names the root: `#/*`, or `#src/*` for Bun, which does not read `#/`.
 * Without such a name, one step up may stay.
 * @type {Deno.lint.Rule} */
export const rootImport = {
  create(context) {
    return each((source) => {
      if (!source.value.startsWith("../")) return;
      const folder = dirname(context.filename);
      const from = owner(folder);
      const path = resolve(folder, source.value);
      if (!from || owner(dirname(path)) !== from) return;
      const name = own(from, path);
      if (!name && !source.value.startsWith("../../")) return;
      const rest = relative(from.root, path).replaceAll("\\", "/");
      context.report({
        node: source,
        message: name
          ? `Import it from the package root: ${name}`
          : `Map "#/*" to "./*" in the imports of ${
            from.name || "this package"
          }, and import #/${rest}.`,
        fix: name
          ? (fixer) => fixer.replaceText(source, quoted(source, name))
          : undefined,
      });
    });
  },
};

/** Rewrite a relative path into another package as that package's import name.
 * @type {Deno.lint.Rule} */
export const packageImport = {
  create(context) {
    return each((source) => {
      if (!source.value.startsWith(".")) return;
      const folder = dirname(context.filename);
      const path = resolve(folder, source.value);
      const to = owner(dirname(path));
      const from = owner(folder);
      if (!to || !from || to === from || !to.name) return;
      // A member may read the config of the workspace around it.
      if (from.root.startsWith(to.root + sep)) return;
      const name = to.exported.get(path);
      context.report({
        node: source,
        message: name
          ? `Import the package by its name: ${name}`
          : `${to.name} does not export this file. Export it there, or import what it exports.`,
        fix: name
          ? (fixer) => fixer.replaceText(source, quoted(source, name))
          : undefined,
      });
    });
  },
};

/** Report `new URL("../../other/file", import.meta.url)` when it leaves the package.
 * @type {Deno.lint.Rule} */
export const packageUrl = {
  create(context) {
    return {
      NewExpression(node) {
        const [path, base] = node.arguments;
        if (
          node.callee.type !== "Identifier" || node.callee.name !== "URL" ||
          path?.type !== "Literal" || typeof path.value !== "string" ||
          !path.value.startsWith(".") || !base ||
          context.sourceCode.getText(base) !== "import.meta.url"
        ) return;
        const folder = dirname(context.filename);
        const from = owner(folder);
        const target = resolve(folder, path.value);
        // The root of the package, and of the workspace around it, is a place to start.
        if (!from || `${from.root}${sep}`.startsWith(target + sep)) return;
        if (owner(target) === from) return;
        context.report({
          node,
          message:
            "This path leaves the package. Import what you need from the package that owns the file.",
        });
      },
    };
  },
};

/** Keep versions in the manifest. `npm:zod@4` in one file and `zod` in another can
 * load two copies of one library.
 * @type {Deno.lint.Rule} */
export const bareImport = {
  create(context) {
    return each((source) => {
      const found = /^(?:npm:|jsr:)\/?((?:@[^/@]+\/)?[^/@]+)(?:@[^/]+)?(\/.*)?$/
        .exec(source.value);
      if (!found && !/^https?:/.test(source.value)) return;
      // A script with a shebang is a program of its own, so it names its versions.
      if (context.sourceCode.text.startsWith("#!")) return;
      const [, name = "", path = ""] = found ?? [];
      const known = owner(dirname(context.filename))?.dependencies.has(name);
      context.report({
        node: source,
        message:
          "Write the bare name. The manifest or the catalog owns the version.",
        fix: known
          ? (fixer) => fixer.replaceText(source, quoted(source, name + path))
          : undefined,
      });
    });
  },
};

/** Rewrite `import * as pool from "./pool.ts"; export { pool }` as one public
 * `export * as pool from "./pool.ts"`, so the decision is visible in one line.
 * @type {Deno.lint.Rule} */
export const namespaceExport = {
  create(context) {
    /** @type {Map<string, Deno.lint.ImportDeclaration>} */
    const spaces = new Map();
    /** @param {string} name */
    const uses = (name) =>
      context.sourceCode.text.match(new RegExp(`\\b${name}\\b`, "g"))?.length ??
        0;
    return {
      ImportDeclaration(node) {
        const [first] = node.specifiers;
        if (first?.type === "ImportNamespaceSpecifier") {
          spaces.set(first.local.name, node);
        }
      },
      ExportNamedDeclaration(node) {
        const [only, ...others] = node.specifiers;
        if (node.source || only?.local.type !== "Identifier") return;
        const from = spaces.get(only.local.name);
        if (!from) return;
        const name = context.sourceCode.getText(only.exported);
        const source = context.sourceCode.getText(from.source);
        const simple = others.length === 0 && name === only.local.name &&
          // The import, the export and the module path say the name.
          uses(name) - (source.match(new RegExp(`\\b${name}\\b`, "g"))
                  ?.length ?? 0) === 2;
        context.report({
          node,
          message:
            `Write export * as ${name} from ${source}. It shows that the whole module becomes public.`,
          fix: simple
            ? (fixer) => [
              fixer.removeRange([
                from.range[0],
                from.range[1] +
                (context.sourceCode.text[from.range[1]] === "\n" ? 1 : 0),
              ]),
              fixer.replaceText(node, `export * as ${name} from ${source};`),
            ]
            : undefined,
        });
      },
    };
  },
};

/** Everybody reads `z.ZodType` and `React.ReactNode`. */
const conventional = new Set(["react", "zod", "fast-check"]);

/** The name behind `import * as name`.
 * @param {Deno.lint.ImportDeclaration} node */
const alias = ({ specifiers: [first] }) =>
  first?.type === "ImportNamespaceSpecifier" ? first.local.name : undefined;

/** Rewrite `storage.Store` as `Store`, with an import of its own. A type or a
 * schema has a role in its name, so the namespace adds nothing. `storage.open()`
 * stays. It reports a name that the file already has, because a person must choose
 * the new one.
 * @type {Deno.lint.Rule} */
export const namedTypes = {
  create(context) {
    /** @typedef {{ name: string, node: Deno.lint.Node }} Use */
    /** @type {Map<string, { from: Deno.lint.ImportDeclaration, uses: Use[] }>} */
    const namespaces = new Map();
    /** @type {Map<string, Deno.lint.ImportDeclaration>} */
    const direct = new Map();
    const code = context.sourceCode.text.replace(
      /\/\*[\s\S]*?\*\/|\/\/.*$/gm,
      "",
    );
    /** How often does the file say this name by itself?
     * @param {string} name */
    const count = (name) =>
      code.match(
        new RegExp(
          `(?<!(?:^|[^.])\\.)(?<![\\w$'"/-])${name}\\b(?!\\s*:)`,
          "g",
        ),
      )?.length ?? 0;
    /** @param {Deno.lint.Node | undefined} space
     * @param {string} name
     * @param {Deno.lint.Node} node */
    const use = (space, name, node) => {
      if (space?.type === "Identifier") {
        namespaces.get(space.name)?.uses.push({ name, node });
      }
    };
    return {
      ImportDeclaration(node) {
        const name = alias(node);
        if (name && !conventional.has(node.source.value)) {
          namespaces.set(name, { from: node, uses: [] });
        } else if (node.importKind === "type" && !name) {
          direct.set(node.source.value, node);
        }
      },
      TSQualifiedName(node) {
        // `typeof storage.open` asks for a value. `typeof storage.RowSchema` is a type all the same.
        /** @type {Deno.lint.Node | undefined} */
        let up = node.parent;
        while (up?.type === "TSQualifiedName") up = up.parent;
        const isValue = up?.type === "TSTypeQuery";
        if (isValue && !/^[A-Z]\w*Schema$/.test(node.right.name)) return;
        if (/^[A-Z]/.test(node.right.name)) {
          use(node.left, node.right.name, node);
        }
      },
      MemberExpression(node) {
        if (node.computed || node.property.type !== "Identifier") return;
        const { name } = node.property;
        if (/^[A-Z]\w*Schema$/.test(name)) use(node.object, name, node);
      },
      "Program:exit"() {
        for (const [space, { from, uses }] of namespaces) {
          const [first] = uses;
          if (!first) continue;
          const names = [...new Set(uses.map(({ name }) => name))].sort();
          const clash = names.filter((name) => count(name) > 0);
          const values = new Set(
            uses.filter(({ node }) =>
              node.type === "MemberExpression" ||
              outer(node)?.type === "TSTypeQuery"
            ).map(({ name }) => name),
          );
          const existing = values.size
            ? undefined
            : direct.get(from.source.value);
          const last = existing?.specifiers.at(-1);
          const source = context.sourceCode.getText(from.source);
          const listed = names.map((name) => {
            const isMarked = values.size > 0 && !values.has(name);
            return isMarked ? `type ${name}` : name;
          });
          const added = `import ${values.size ? "" : "type "}{ ${
            listed.join(", ")
          } } from ${source};`;
          /** @param {Deno.lint.Fixer} fixer */
          const addImport = (fixer) => {
            if (last) {
              const more = names.map((name) => `, ${name}`).join("");
              return fixer.insertTextAfter(last, more);
            }
            // The import itself is the first use. Without another one, the namespace can go.
            if (count(space) === uses.length + 1) {
              return fixer.replaceText(from, added);
            }
            return fixer.insertTextAfter(from, `\n${added}`);
          };
          context.report({
            node: first.node,
            message: clash.length
              ? `Import ${
                clash.join(", ")
              } by name, not through \`${space}\`. This file uses the name already, so choose another: \`${
                clash[0]
              } as …\`.`
              : `Import ${names.join(", ")} by name, not through \`${space}\`.`,
            fix: clash.length ? undefined : (fixer) => [
              addImport(fixer),
              ...uses.map(({ node, name }) => fixer.replaceText(node, name)),
            ],
          });
        }
      },
    };
  },
};
