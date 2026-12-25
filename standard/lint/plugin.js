/** Shared visitor surface for Deno lint and ESLint-compatible JS plugins.
 * @module
 * The module performs no I/O. Only the consuming project enables its rules.
 */
/** @typedef {Deno.lint.RuleContext} Context */

/**
 * Resolve local exports before inspecting declarations. A later export list
 * can make an earlier declaration public, including a destructured variable.
 * @param {Context} context
 * @returns {Deno.lint.LintVisitor}
 */
function documentation(context) {
  if (/\.d\.[cm]?ts$/.test(context.filename)) return {};
  const names = new Set();
  /** @param {Deno.lint.Node} node */
  function check(node) {
    const comment = context.sourceCode.getCommentsBefore(node).at(-1);
    if (comment?.type === "Block" && comment.value.startsWith("*")) {
      const prose = comment.value.replace(/^\s*\*+\s?/gm, "").trim();
      // A blank line separates a file note from the declaration it precedes.
      const gap = context.sourceCode.text.slice(
        comment.range[1],
        node.range[0],
      );
      if (prose && !prose.startsWith("@") && !/\r?\n[ \t]*\r?\n/.test(gap)) {
        return;
      }
    }
    context.report({
      node,
      message:
        "Explain this export’s public contract in an attached TSDoc comment.",
    });
  }
  /**
   * @param {Deno.lint.Node} node
   * @returns {boolean}
   */
  function exported(node) {
    switch (node.type) {
      case "Identifier":
        return names.has(node.name);
      case "AssignmentPattern":
        return exported(node.left);
      case "RestElement":
        return exported(node.argument);
      case "ArrayPattern":
        return node.elements.some((element) => element && exported(element));
      case "ObjectPattern":
        return node.properties.some((property) =>
          exported(property.type === "Property" ? property.value : property)
        );
      default:
        return false;
    }
  }
  return {
    Program(program) {
      for (const node of program.body) {
        if (node.type === "ExportNamedDeclaration" && !node.source) {
          for (const specifier of node.specifiers) {
            if (specifier.local.type === "Identifier") {
              names.add(specifier.local.name);
            }
          }
        }
        if (
          node.type === "ExportDefaultDeclaration" &&
          node.declaration.type === "Identifier"
        ) {
          names.add(node.declaration.name);
        }
      }
      for (const node of program.body) {
        if (node.type === "ExportNamedDeclaration") {
          if (node.declaration) check(node);
        } else if (node.type === "ExportDefaultDeclaration") {
          if (node.declaration.type !== "Identifier") check(node);
        } else if (node.type === "VariableDeclaration") {
          if (node.declarations.some((item) => exported(item.id))) check(node);
        } else if (
          node.type.endsWith("Declaration") && "id" in node && node.id &&
          exported(node.id)
        ) {
          check(node);
        }
      }
    },
  };
}

/** Keep application imports independent of an agent's local installation. */
/** @param {Context} context
 * @returns {Deno.lint.LintVisitor} */
function imports(context) {
  /** @param {Deno.lint.Node} node */
  function check(node) {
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
/** @param {Context} context
 * @returns {Deno.lint.LintVisitor} */
function size(context) {
  return {
    Program(node) {
      const lines =
        context.sourceCode.text.replace(/\r?\n$/, "").split(/\r?\n/).length;
      if (lines > 500) {
        context.report({
          node,
          message: lines +
            " lines exceed 500. Split by responsibility.",
        });
      }
    },
  };
}

/** Packages whose only purpose is to check a result. */
const checkers =
  /^(?:(?:node:)?(?:assert|test)(?:\/.*)?|(?:jsr:)?@std\/(?:assert|expect|testing)(?:[@/].*)?|bun:test|chai|expect)$/;

/** Keep a benchmark to one job. A check in it is a test that no test command runs. */
/** @param {Context} context
 * @returns {Deno.lint.LintVisitor} */
function benchmark(context) {
  if (!/\.bench\.[cm]?[jt]sx?$/.test(context.filename)) return {};
  /** @param {Deno.lint.Node} node */
  function report(node) {
    context.report({
      node,
      message:
        "A benchmark only measures. Check the result in a test of the same operation, and give the benchmark no check mode.",
    });
  }
  return {
    ImportDeclaration(node) {
      if (checkers.test(node.source.value)) report(node);
      else if (node.source.value === "vitest") {
        for (const item of node.specifiers) {
          if (
            item.type === "ImportSpecifier" &&
            item.imported.type === "Identifier" &&
            /^(?:expect|assert)$/.test(item.imported.name)
          ) report(item);
        }
      }
    },
    Literal(node) {
      if (node.value === "--check") report(node);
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
    "benchmark-only": { create: benchmark },
  },
};
export default plugin;
