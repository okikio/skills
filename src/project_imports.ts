import { posix } from "node:path";
import ts from "typescript";
import type { ProjectConfigType, ProjectIssue } from "./project_config.ts";
import { excluded } from "./project_config.ts";
import { projectText } from "./project_git.ts";

/** A named package owns imports below its manifest directory. */
export interface PackageOwner {
  /** Repository-relative directory; the root uses a single dot. */
  readonly directory: string;
  /** Actual manifest name, never reconstructed from its folder. */
  readonly name: string;
  /** Public export keys, or undefined when this manifest has no export map. */
  readonly exports?: Readonly<Record<string, unknown>>;
}

/** The supported JS/TS extensions share TypeScript's syntax parser. */
export const SCRIPT = /\.(?:[cm]?[jt]sx?)$/;

/** Read JSONC as data without importing or executing a package configuration. */
export function manifest(text: string, path: string): Record<string, unknown> {
  const result = ts.parseConfigFileTextToJson(path, text);
  if (result.error) {
    throw new Error(
      `${path}: ${
        ts.flattenDiagnosticMessageText(result.error.messageText, " ")
      }`,
    );
  }
  if (
    !result.config || typeof result.config !== "object" ||
    Array.isArray(result.config)
  ) throw new Error(`${path}: expected a manifest object`);
  return result.config;
}

/** Normalize npm conditional root exports and Deno subpath exports separately. */
function exportKeys(
  value: unknown,
): Readonly<Record<string, unknown>> | undefined {
  if (value === undefined) return undefined;
  if (typeof value === "string" || value === null || Array.isArray(value)) {
    return { ".": value };
  }
  if (typeof value !== "object") throw new Error("Invalid package exports map");
  const record = value as Record<string, unknown>;
  return Object.keys(record).some((key) => key.startsWith("."))
    ? record
    : { ".": record };
}

/**
 * Discover package ownership from manifests already in this repository. Both
 * manifests may coexist with different npm and JSR names. Each keeps its own
 * export contract while the shared directory remains one implementation owner.
 */
export async function packageOwners(
  root: string,
  files: readonly string[],
  config: ProjectConfigType,
): Promise<PackageOwner[]> {
  const grouped = new Map<
    string,
    {
      name: string;
      exports?: Readonly<Record<string, unknown>>;
      source: string;
    }[]
  >();
  for (const path of files) {
    if (
      excluded(path, config) ||
      !/(?:^|\/)(?:package\.json|deno\.jsonc?)$/.test(path)
    ) continue;
    const directory = posix.dirname(path);
    if (
      config.packageRoots.length && !config.packageRoots.includes(directory)
    ) continue;
    const text = await projectText(root, path);
    if (text === undefined) continue;
    const data = manifest(text, path);
    if (typeof data.name !== "string" || !data.name.trim()) continue;
    const values = grouped.get(directory) ?? [];
    values.push({
      name: data.name,
      exports: exportKeys(data.exports),
      source: path,
    });
    grouped.set(directory, values);
  }
  const owners: PackageOwner[] = [];
  for (const [directory, values] of grouped) {
    const names = [...new Set(values.map((value) => value.name))];
    for (const name of names) {
      const named = values.filter((value) => value.name === name);
      const selected = named.find((value) =>
        value.source.endsWith("package.json")
      ) ?? named[0];
      owners.push({
        directory,
        name,
        exports: selected.exports ??
          named.find((value) => value.exports)?.exports,
      });
    }
  }
  for (const directory of config.packageRoots) {
    if (!owners.some((owner) => owner.directory === directory)) {
      throw new Error(
        `No named package manifest for configured owner: ${directory}`,
      );
    }
  }
  const names = new Set<string>();
  for (const owner of owners) {
    if (names.has(owner.name)) {
      throw new Error(
        `Duplicate package name: ${owner.name}; narrow packageRoots to real owners`,
      );
    }
    names.add(owner.name);
  }
  for (const { from } of config.forbiddenDependencies) {
    if (!names.has(from)) {
      throw new Error(`Unknown forbiddenDependencies owner: ${from}`);
    }
  }
  // A one-letter package directory must outrank the root marker ".".
  return owners.sort((left, right) =>
    (right.directory === "." ? 0 : right.directory.length) -
    (left.directory === "." ? 0 : left.directory.length)
  );
}

/** The most deeply nested manifest controls a file's package ownership. */
export function packageOwner(
  path: string,
  owners: readonly PackageOwner[],
): PackageOwner | undefined {
  // Relative imports can leave the repository. Its root cannot own those paths.
  if (path === ".." || path.startsWith("../")) return;
  return owners.find((owner) =>
    owner.directory === "." || path === owner.directory ||
    path.startsWith(`${owner.directory}/`)
  );
}

/** Collect actual module syntax, including type imports and literal dynamic imports. */
function imports(file: ts.SourceFile): ts.StringLiteralLike[] {
  const result: ts.StringLiteralLike[] = [];
  function visit(node: ts.Node): void {
    if (
      (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) &&
      node.moduleSpecifier && ts.isStringLiteralLike(node.moduleSpecifier)
    ) result.push(node.moduleSpecifier);
    if (
      ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument) &&
      ts.isStringLiteralLike(node.argument.literal)
    ) result.push(node.argument.literal);
    if (
      ts.isImportEqualsDeclaration(node) &&
      ts.isExternalModuleReference(node.moduleReference) &&
      node.moduleReference.expression &&
      ts.isStringLiteralLike(node.moduleReference.expression)
    ) result.push(node.moduleReference.expression);
    if (
      ts.isCallExpression(node) &&
      node.expression.kind === ts.SyntaxKind.ImportKeyword &&
      node.arguments[0] && ts.isStringLiteralLike(node.arguments[0])
    ) result.push(node.arguments[0]);
    ts.forEachChild(node, visit);
  }
  visit(file);
  return result;
}

/**
 * Remove a native Deno package protocol and version only for import policy.
 * This identity must not select a local workspace export map: the specifier can
 * resolve to a different published version with a different public contract.
 */
function packagePath(specifier: string): string | undefined {
  const match = /^(?:npm|jsr):((?:@[^/]+\/)?[^/@]+)(?:@[^/]+)?(\/.*)?$/
    .exec(specifier);
  return match ? match[1] + (match[2] ?? "") : undefined;
}

/** A package restriction includes its subpaths but leaves similarly named packages alone. */
function forbidden(
  specifier: string,
  restrictions: readonly string[],
): boolean {
  const native = packagePath(specifier);
  return restrictions.some((entry) =>
    [specifier, native].some((value) =>
      value === entry || value?.startsWith(`${entry}/`)
    )
  );
}

/**
 * Only an exact, unconditional file target identifies a candidate spelling.
 * Import maps, versions and dependency declarations still need native resolution
 * before anyone can safely apply the edit.
 */
function publicImports(
  target: string,
  owners: readonly PackageOwner[],
): string[] {
  const paths: string[] = [];
  for (const owner of owners) {
    const file = `./${posix.relative(owner.directory, target)}`;
    for (const [key, value] of Object.entries(owner.exports ?? {})) {
      if (value !== file || key.includes("*")) continue;
      if (key === ".") paths.push(owner.name);
      else if (key.startsWith("./")) paths.push(owner.name + key.slice(1));
    }
  }
  return paths;
}

/** Empty arrays/conditions and all-null branches cannot expose any public target. */
function hasExportTarget(value: unknown): boolean {
  if (typeof value === "string") return value.trim().length > 0;
  if (Array.isArray(value)) return value.some(hasExportTarget);
  if (value && typeof value === "object") {
    return Object.values(value).some(hasExportTarget);
  }
  return false;
}

/** Export patterns preserve blocked targets and exact-key precedence. */
function exported(
  exports: Readonly<Record<string, unknown>>,
  subpath: string,
): boolean {
  if (Object.hasOwn(exports, subpath)) return hasExportTarget(exports[subpath]);
  const matches = Object.keys(exports).filter((key) => {
    const star = key.indexOf("*");
    return star !== -1 && subpath.startsWith(key.slice(0, star)) &&
      subpath.endsWith(key.slice(star + 1)) && subpath.length >= key.length - 1;
  }).sort((a, b) => b.indexOf("*") - a.indexOf("*") || b.length - a.length);
  return matches.length > 0 && hasExportTarget(exports[matches[0]]);
}

/** Names in binding patterns still belong to the declaration that documents them. */
function bindingNames(name: ts.BindingName): string[] {
  if (ts.isIdentifier(name)) return [name.text];
  return name.elements.flatMap((element) =>
    ts.isBindingElement(element) ? bindingNames(element.name) : []
  );
}

/**
 * Find declarations made public by export modifiers, local export lists or a
 * default identifier. External re-exports retain their original documentation.
 */
function publicDeclarations(file: ts.SourceFile): ts.Statement[] {
  const names = new Set<string>();
  for (const statement of file.statements) {
    if (
      ts.isExportDeclaration(statement) && !statement.moduleSpecifier &&
      statement.exportClause && ts.isNamedExports(statement.exportClause)
    ) {
      for (const item of statement.exportClause.elements) {
        names.add((item.propertyName ?? item.name).text);
      }
    }
    if (
      ts.isExportAssignment(statement) &&
      ts.isIdentifier(statement.expression)
    ) names.add(statement.expression.text);
  }
  return file.statements.filter((statement) => {
    if (
      ts.isExportDeclaration(statement) || ts.isImportDeclaration(statement) ||
      ts.isImportEqualsDeclaration(statement)
    ) return false;
    if (ts.isExportAssignment(statement)) {
      return !ts.isIdentifier(statement.expression);
    }
    if (
      ts.canHaveModifiers(statement) &&
      ts.getModifiers(statement)?.some((modifier) =>
        modifier.kind === ts.SyntaxKind.ExportKeyword
      )
    ) return true;
    if (ts.isVariableStatement(statement)) {
      return statement.declarationList.declarations.some((declaration) =>
        bindingNames(declaration.name).some((name) => names.has(name))
      );
    }
    if (
      ts.isFunctionDeclaration(statement) || ts.isClassDeclaration(statement) ||
      ts.isInterfaceDeclaration(statement) ||
      ts.isTypeAliasDeclaration(statement) || ts.isEnumDeclaration(statement) ||
      ts.isModuleDeclaration(statement)
    ) return Boolean(statement.name && names.has(statement.name.text));
    return false;
  });
}

/**
 * Inspect import ownership and public documentation without matching source text.
 * Export-map membership does not prove condition resolution, file existence or
 * artifact compatibility; native type/build/consumer checks retain those jobs.
 */
export function inspectScript(
  path: string,
  text: string,
  owners: readonly PackageOwner[],
  config: ProjectConfigType,
): ProjectIssue[] {
  const file = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true);
  const issues: ProjectIssue[] = [];
  const current = packageOwner(path, owners);
  const source = current?.name ?? "unowned repository source";
  // Co-located npm and Deno manifests may name the same source owner differently.
  const restrictions = [...config.forbiddenImports];
  for (const { from, to } of config.forbiddenDependencies) {
    if (
      owners.some((item) =>
        item.directory === current?.directory && item.name === from
      )
    ) restrictions.push(to);
  }
  for (const node of imports(file)) {
    const specifier = node.text;
    const line = file.getLineAndCharacterOfPosition(node.getStart(file)).line +
      1;
    const blocked = forbidden(specifier, restrictions);
    if (blocked) {
      issues.push({
        path,
        line,
        rule: "forbidden-import",
        message:
          `${source} cannot import ${specifier}. Use a permitted dependency or move the caller to its owning package.`,
      });
    }
    if (specifier.startsWith(".")) {
      const [relative] = specifier.split(/[?#]/);
      const target = posix.normalize(
        posix.join(posix.dirname(path), relative),
      );
      const owner = packageOwner(target, owners);
      if (owner && current?.directory !== owner.directory) {
        const aliases = owners.filter((item) =>
          item.directory === owner.directory
        );
        const candidates = publicImports(target, aliases);
        const denied = [...aliases.map((item) => item.name), ...candidates]
          .find((name) => forbidden(name, restrictions));
        if (denied && !blocked) {
          issues.push({
            path,
            line,
            rule: "forbidden-import",
            message:
              `${source} cannot depend on ${denied} through ${specifier}. Move this dependency to an allowed owner.`,
          });
        }
        const advice = denied || blocked
          ? "Remove this dependency."
          : candidates.length === 1 && specifier === relative
          ? `Verify the dependency and resolver, then import "${
            candidates[0]
          }".`
          : "Choose a declared package export or add a reviewed public entrypoint.";
        issues.push({
          path,
          line,
          rule: "workspace-import",
          message:
            `Relative import ${specifier} crosses from ${source} to ${owner.name}. ${advice}`,
        });
      }
      continue;
    }
    const target = owners.find((owner) =>
      specifier === owner.name || specifier.startsWith(`${owner.name}/`)
    );
    if (!target?.exports) continue;
    const subpath = specifier === target.name
      ? "."
      : `.${specifier.slice(target.name.length)}`;
    if (!exported(target.exports, subpath)) {
      issues.push({
        path,
        line,
        rule: "package-export",
        message: `${target.name} does not expose ${subpath} in its export map.`,
      });
    }
  }
  if (config.requireExportDocs && !/\.d\.[cm]?ts$/.test(path)) {
    for (const statement of publicDeclarations(file)) {
      const documented = ts.getJSDocCommentsAndTags(statement).some((comment) =>
        ts.isJSDoc(comment) && Boolean(
          typeof comment.comment === "string"
            ? comment.comment.trim()
            : comment.comment?.length,
        )
      );
      if (!documented) {
        issues.push({
          path,
          rule: "export-docs",
          line:
            file.getLineAndCharacterOfPosition(statement.getStart(file)).line +
            1,
          message:
            "Explain this public declaration's purpose and relevant contract in useful TSDoc; direct re-exports inherit their owner's documentation.",
        });
      }
    }
  }
  return issues;
}
