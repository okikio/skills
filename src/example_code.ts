import ts from "typescript";

/** A concrete syntax or documentation defect in one JavaScript-family example. */
export interface CodeIssue {
  /** One-based line within the fenced code, independent of the Markdown file. */
  readonly line: number;
  /** Stable category for tests and reporting; it does not rate semantic quality. */
  readonly rule: "syntax" | "documentation";
  /** Actionable diagnostic naming the declaration or rejected syntax. */
  readonly message: string;
}

/** Parser modes owned by TypeScript; unlisted languages need their own tooling. */
const languages = new Map<string, ts.ScriptKind>([
  ["ts", ts.ScriptKind.TS],
  ["typescript", ts.ScriptKind.TS],
  ["tsx", ts.ScriptKind.TSX],
  ["js", ts.ScriptKind.JS],
  ["javascript", ts.ScriptKind.JS],
  ["jsx", ts.ScriptKind.JSX],
]);

/** Accept a nonempty TSDoc description attached to the actual declaration. */
function documented(node: ts.Node): boolean {
  return ts.getJSDocCommentsAndTags(node).some((part) => {
    if (!ts.isJSDoc(part)) return false;
    const description = typeof part.comment === "string"
      ? part.comment
      : part.comment?.map((piece) => piece.text).join("");
    return Boolean(description?.trim());
  });
}

/** Whether an expression is literal text with words in it. */
function hasWords(node: ts.Expression | undefined): boolean {
  if (node && ts.isBinaryExpression(node)) {
    return hasWords(node.left) || hasWords(node.right);
  }
  return node !== undefined && ts.isStringLiteralLike(node) &&
    node.text.trim() !== "";
}

/**
 * Accept a value that carries its own description: `.describe("…")` in the chain
 * of a schema, or `description` in an object that a call receives. That text
 * reaches a client, so a comment that repeats it would only get old.
 */
function described(value: ts.Expression | undefined): boolean {
  if (!value || !ts.isCallExpression(value)) return false;
  const callee = value.expression;
  const chained = ts.isPropertyAccessExpression(callee);
  if (chained && callee.name.text === "describe") {
    return hasWords(value.arguments[0]);
  }
  const labeled = value.arguments.some((argument) =>
    ts.isObjectLiteralExpression(argument) &&
    argument.properties.some((property) =>
      ts.isPropertyAssignment(property) &&
      property.name.getText() === "description" &&
      hasWords(property.initializer)
    )
  );
  return labeled || chained && described(callee.expression);
}

/** Recognize named schema declarations without inferring a validator's behavior. */
function schema(node: ts.VariableDeclaration): boolean {
  return ts.isIdentifier(node.name) && node.name.text.endsWith("Schema");
}

/**
 * Check examples without executing them or resolving undeclared application
 * context. Counterexamples still receive syntax checks. Fragments receive the
 * same checks as complete snippets; omitted imports are not syntax errors.
 * Callers alone may exclude an explicitly explained invalid-syntax example.
 */
export function inspect(
  source: string,
  language: string,
  counterexample = false,
): CodeIssue[] {
  const kind = languages.get(language.toLowerCase());
  if (kind === undefined) return [];
  const file = ts.createSourceFile(
    `example.${language}`,
    source,
    ts.ScriptTarget.Latest,
    true,
    kind,
  );
  const issues: CodeIssue[] = [];
  /** Convert parser-relative UTF-16 offsets into human-readable line numbers. */
  function line(position: number): number {
    return file.getLineAndCharacterOfPosition(position).line + 1;
  }
  // A parser-only program exposes syntactic diagnostics through the public API.
  const host = ts.createCompilerHost({ noLib: true, noResolve: true });
  host.getSourceFile = (name) => name === file.fileName ? file : undefined;
  host.fileExists = (name) => name === file.fileName;
  host.readFile = (name) => name === file.fileName ? source : undefined;
  const program = ts.createProgram([file.fileName], {
    noLib: true,
    noResolve: true,
    allowJs: true,
    jsx: ts.JsxEmit.Preserve,
  }, host);
  for (const diagnostic of program.getSyntacticDiagnostics(file)) {
    issues.push({
      line: line(diagnostic.start ?? 0),
      rule: "syntax",
      message: ts.flattenDiagnosticMessageText(diagnostic.messageText, " "),
    });
  }
  if (counterexample) return issues;

  /** Require the description on the owner, not on an unrelated previous node. */
  function requireDoc(node: ts.Node, name: string): void {
    if (documented(node)) return;
    issues.push({
      line: line(node.getStart(file)),
      rule: "documentation",
      message: `Document ${name} with its purpose, contract or ownership.`,
    });
  }

  /** Check the field shape passed to a schema builder, including nested shapes. */
  function shape(node: ts.Node): void {
    if (
      ts.isCallExpression(node) &&
      ts.isPropertyAccessExpression(node.expression) &&
      ["object", "strictObject", "looseObject"].includes(
        node.expression.name.text,
      )
    ) {
      const argument = node.arguments[0];
      if (argument && ts.isObjectLiteralExpression(argument)) {
        for (const field of argument.properties) {
          if (
            ts.isPropertyAssignment(field) && !described(field.initializer) ||
            ts.isShorthandPropertyAssignment(field)
          ) {
            requireDoc(field, `schema field ${field.name.getText(file)}`);
          }
        }
      }
    }
    ts.forEachChild(node, shape);
  }

  /** Visit authored contracts while leaving trivial local values and callbacks alone. */
  function visit(node: ts.Node): void {
    if (
      ts.isFunctionDeclaration(node) || ts.isClassDeclaration(node) ||
      ts.isInterfaceDeclaration(node) || ts.isTypeAliasDeclaration(node)
    ) {
      requireDoc(node, node.name?.getText(file) ?? "the default export");
    } else if (
      ts.isPropertySignature(node) || ts.isMethodSignature(node) ||
      ts.isPropertyDeclaration(node) || ts.isMethodDeclaration(node) ||
      ts.isGetAccessorDeclaration(node) || ts.isSetAccessorDeclaration(node)
    ) {
      requireDoc(node, `member ${node.name.getText(file)}`);
    } else if (ts.isVariableDeclaration(node)) {
      const initializer = node.initializer;
      const statement = node.parent.parent;
      const exported = ts.isVariableStatement(statement) &&
        statement.modifiers?.some((modifier) =>
          modifier.kind === ts.SyntaxKind.ExportKeyword
        );
      if (
        !described(initializer) && (exported || schema(node)) ||
        initializer &&
          (ts.isArrowFunction(initializer) ||
            ts.isFunctionExpression(initializer))
      ) {
        requireDoc(statement, node.name.getText(file));
      }
      if (schema(node) && initializer) shape(initializer);
    }
    ts.forEachChild(node, visit);
  }
  visit(file);
  return issues;
}
