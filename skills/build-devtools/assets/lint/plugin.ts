/** Shared visitor surface for Deno lint and ESLint-compatible JS plugins.
 * The module performs no I/O. Only the consuming project enables its rules.
 */
type Context = Deno.lint.RuleContext;

/** Require a nonempty attached explanation on directly exported declarations.
 * Export lists and forwarded symbols inherit documentation from the owner.
 */
function documentation(context: Context): Deno.lint.LintVisitor {
  if (/\.d\.[cm]?ts$/.test(context.filename)) return {};
  function check(
    node: Deno.lint.ExportNamedDeclaration | Deno.lint.ExportDefaultDeclaration,
  ) {
    if (!node.declaration || !node.declaration.type.endsWith("Declaration")) {
      return;
    }
    const comment = context.sourceCode.getCommentsBefore(node).at(-1);
    if (
      comment?.type === "Block" && comment.value.startsWith("*") &&
      /[^*\s]/.test(comment.value)
    ) return;
    context.report({
      node,
      message:
        "Explain this export’s public contract in an attached TSDoc comment.",
    });
  }
  return { ExportNamedDeclaration: check, ExportDefaultDeclaration: check };
}

/** Keep application imports independent of an agent's local installation. */
function imports(context: Context): Deno.lint.LintVisitor {
  function check(node: Deno.lint.Node) {
    if (
      node.type === "Literal" && typeof node.value === "string" &&
      /(?:^|\/)\.(?:agents|claude)\/skills\//.test(
        node.value.replaceAll("\\", "/"),
      )
    ) {
      context.report({
        node,
        message:
          "Use a declared project dependency instead of importing from an installed skill.",
      });
    }
  }
  return {
    ImportDeclaration(node) {
      check(node.source);
    },
    ExportNamedDeclaration(node) {
      if (node.source) check(node.source);
    },
    ExportAllDeclaration(node) {
      check(node.source);
    },
    ImportExpression(node) {
      check(node.source);
    },
  };
}

/** Count logical source lines with the same terminal newline policy as the project check. */
function size(context: Context): Deno.lint.LintVisitor {
  return {
    Program(node) {
      const lines =
        context.sourceCode.text.replace(/\r?\n$/, "").split(/\r?\n/).length;
      if (lines > 500) {
        context.report({
          node,
          message: lines +
            " lines exceed 500. Split by responsibility or document a scoped exception.",
        });
      }
    },
  };
}

/** Both engines read the same visitors. Oxlint uses meta.name for the prefix. */
const plugin = {
  name: "okikio",
  meta: { name: "okikio" },
  rules: {
    "export-docs": { create: documentation },
    "no-skill-import": { create: imports },
    "file-size": { create: size },
  },
};
export default plugin;
