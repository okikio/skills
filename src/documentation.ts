import { join, relative } from "node:path";
import type { Nodes, Parent } from "mdast";
import { z } from "zod";
import * as code from "./example_code.ts";
import { walkFiles } from "./files.ts";
import { missingDocumentLinks } from "./document_links.ts";
import { markdown } from "./guidance_markdown.ts";

/** A source location that fails a mechanically checkable documentation rule. */
export interface DocumentIssue {
  /** Path relative to the selected collection or installed guidance root. */
  readonly path: string;
  /** One-based source line suitable for an editor or CI annotation. */
  readonly line: number;
  /** Rule family; passing it does not establish semantic or writing quality. */
  readonly rule: string;
  /** Specific correction needed at this location. */
  readonly message: string;
}

/** Coverage and findings for one inspection, including intentionally bad examples. */
export interface DocumentReport {
  /** Number of maintained Markdown files examined. */
  documents: number;
  /** Number of actual fenced or indented code nodes, across all languages. */
  examples: number;
  /** Number of explicitly labeled examples that teach a rejected approach. */
  counterexamples: number;
  /** Number of explained syntax failures, excluded from positive code checks. */
  invalidExamples: number;
  /** Deterministic failures; prose meaning and runtime behavior need review. */
  issues: DocumentIssue[];
}

/** Explicit document layouts keep required roots from disappearing through autodetection. */
export const LayoutSchema = z.enum(["collection", "installed"]);

/** The collection adds source-only decisions and tooling docs to installed guidance. */
export type LayoutType = z.infer<typeof LayoutSchema>;

/** Both layouts require every core resource owner; missing directories are failures. */
const roots = ["guides", "references", "handbook", "skills"];

/** Active tooling contracts are required individually so frozen fixtures and reports stay excluded. */
const tooling = [
  "evals/README.md",
  "skillopt/README.md",
  "skillopt/adapter-contract.md",
  "skillopt/benchmark-contract.md",
];

/** Collect maintained documents under an explicit layout, including root Markdown. */
export async function documents(
  root: string,
  layout: LayoutType = "collection",
): Promise<string[]> {
  const selected = LayoutSchema.parse(layout);
  const paths: string[] = [];
  for await (const entry of Deno.readDir(root)) {
    if (entry.isFile && entry.name.endsWith(".md")) paths.push(entry.name);
  }
  for (
    const directory of selected === "collection" ? ["standard", "docs"] : roots
  ) {
    for await (const path of walkFiles(join(root, directory))) {
      if (path.endsWith(".md")) {
        paths.push(relative(root, path).replaceAll("\\", "/"));
      }
    }
  }
  if (selected === "collection") {
    for (const directory of roots) {
      const info = await Deno.lstat(join(root, "standard", directory));
      if (!info.isDirectory) {
        throw new Error(`Missing guidance directory: ${directory}`);
      }
    }
    for (const path of tooling) {
      const info = await Deno.lstat(join(root, path));
      if (!info.isFile || info.isSymlink) {
        throw new Error(
          `Refusing to inspect non-file tooling document: ${path}`,
        );
      }
      paths.push(path);
    }
  }
  return paths.sort();
}

/** Flatten explanatory prose while retaining code spans and link labels. */
function prose(node: Nodes | undefined): string {
  if (!node) return "";
  if ("value" in node) return String(node.value);
  return "children" in node ? node.children.map(prose).join(" ") : "";
}

/**
 * Inspect Markdown structure and JavaScript-family code fences. Explicit
 * counterexamples keep their intended defects visible; invalid syntax requires
 * a nearby explanation. No language label or annotation establishes a passing
 * type check, executable program, useful name or complete documentation.
 */
export function inspect(path: string, source: string): DocumentReport {
  const report: DocumentReport = {
    documents: 1,
    examples: 0,
    counterexamples: 0,
    invalidExamples: 0,
    issues: [],
  };
  const lines = source.split(/\r?\n/);
  /** A quote marker alone still separates Markdown blocks with a blank line. */
  function blank(line: string | undefined): boolean {
    return line === undefined || /^(?:\s*>\s*)*\s*$/u.test(line);
  }
  /** Preserve the authored source line when reporting a nested syntax node. */
  function issue(node: Nodes, rule: string, message: string, offset = 0): void {
    report.issues.push({
      path,
      line: (node.position?.start.line ?? 1) + offset,
      rule,
      message,
    });
  }
  /** Visit nested blocks so list/quote examples receive the same code checks. */
  function visit(node: Nodes, parent?: Parent, index = 0): void {
    const start = node.position?.start.line ?? 1;
    if (node.type === "heading" && start < lines.length) {
      const next = node.position?.end.line ?? start;
      if (!blank(lines[next])) {
        issue(node, "spacing", "Leave a blank line after the heading.");
      }
    }
    if (
      node.type === "list" &&
      (parent?.type === "root" || parent?.type === "blockquote") && start > 1
    ) {
      if (!blank(lines[start - 2])) {
        issue(node, "spacing", "Leave a blank line before the list.");
      }
    }
    if (node.type === "code") {
      report.examples++;
      if (!node.lang) {
        issue(
          node,
          "language",
          "Give the code fence an accurate language, such as text.",
        );
      }
      const marker = /(?:^|\s)example=(\S+)/.exec(node.meta ?? "")?.[1];
      if (
        marker && !["counterexample", "fragment", "invalid"].includes(marker)
      ) {
        issue(node, "example-kind", `Unknown example marker: ${marker}.`);
      }
      const previous = parent?.children[index - 1];
      const explanation = previous?.type === "paragraph"
        ? prose(previous).trim()
        : "";
      if (marker && !explanation) {
        issue(
          node,
          "example-context",
          "Introduce the marked example in a preceding paragraph.",
        );
      }
      if (marker === "counterexample") report.counterexamples++;
      if (marker === "invalid") {
        report.invalidExamples++;
        if (!/invalid|syntax|incomplete|parse|malformed/i.test(explanation)) {
          issue(
            node,
            "example-context",
            "Explain the intentional syntax error before this example.",
          );
        }
      } else {
        for (
          const finding of code.inspect(
            node.value,
            node.lang ?? "",
            marker === "counterexample",
          )
        ) {
          issue(node, finding.rule, finding.message, finding.line);
        }
      }
    }
    if ("children" in node) {
      node.children.forEach((child, i) => visit(child, node, i));
    }
  }
  visit(markdown(source));
  return report;
}

/** Read canonical sources once and aggregate coverage without hiding any failures. */
export async function check(
  root: string,
  layout: LayoutType = "collection",
): Promise<DocumentReport> {
  const report: DocumentReport = {
    documents: 0,
    examples: 0,
    counterexamples: 0,
    invalidExamples: 0,
    issues: [],
  };
  for (const path of await documents(root, layout)) {
    const source = await Deno.readTextFile(join(root, path));
    const result = inspect(path, source);
    for (const target of await missingDocumentLinks(root, path, source)) {
      result.issues.push({
        path,
        line: 1,
        rule: "link",
        message: `Missing local target: ${target}`,
      });
    }
    report.documents += result.documents;
    report.examples += result.examples;
    report.counterexamples += result.counterexamples;
    report.invalidExamples += result.invalidExamples;
    report.issues.push(...result.issues);
  }
  return report;
}
