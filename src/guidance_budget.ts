import { sourceFile } from "./guidance.ts";

/** Oversized authored instructions need a responsibility split before publication. */
export interface DocumentBudgetIssue {
  /** Canonical source path, independent of generated host copies. */
  readonly source: string;
  /** Number of logical lines in the actual UTF-8 document. */
  readonly lines: number;
}

/**
 * Enforce the 500-line ceiling for supplied guidance documents. Smaller files
 * are valid. This checks delivery size, not semantic cohesion or comprehension;
 * the source review still owns those claims. Attributed guidance adapted for
 * active use follows the same size budget as every other maintained document.
 */
export async function documentBudgets(
  root: string,
  sources: readonly string[],
): Promise<DocumentBudgetIssue[]> {
  const issues: DocumentBudgetIssue[] = [];
  for (const source of [...new Set(sources)].sort()) {
    if (!source.endsWith(".md")) continue;
    const text = await Deno.readTextFile(await sourceFile(root, source));
    const lines = text === ""
      ? 0
      : text.replace(/\r?\n$/, "").split(/\r?\n/).length;
    if (lines > 500) issues.push({ source, lines });
  }
  return issues;
}
