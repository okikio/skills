import { z } from "zod";

/** A textual observation to review against the repository's actual task owners. */
const AuditFindingSchema = z.object({
  /** Warning calls for investigation; neither level proves a defect. */
  level: z.enum(["info", "warning"]),
  /** Stable identifier for grouping repeated observations in automation. */
  code: z.string(),
  /** Plain-English observation with the limitation needed to interpret it. */
  message: z.string(),
});
/** Validated observation emitted by this audit's conservative heuristics. */
type AuditFindingType = z.infer<typeof AuditFindingSchema>;

/** Evidence inventory; manifest presence alone does not establish project ownership. */
const AuditReportSchema = z.object({
  /** Absolute real path of the inspected directory. */
  root: z.string(),
  /** Manifests present directly at root, independent of which owns execution. */
  manifestShape: z.enum(["deno-only", "package-only", "both", "none"]),
  /** Sorted matching paths found within the traversal depth and exclusions. */
  files: z.array(z.string()),
  /** Review prompts, including checks limited by filename or text matching. */
  findings: z.array(AuditFindingSchema),
});
/** Validated audit output consumed by a person or a JSON report reader. */
type AuditReportType = z.infer<typeof AuditReportSchema>;

/** Return false for missing paths; permission and I/O failures remain visible. */
async function exists(path: string): Promise<boolean> {
  try {
    await Deno.stat(path);
    return true;
  } catch (error) {
    if (error instanceof Deno.errors.NotFound) return false;
    throw error;
  }
}

/** Read optional manifest text without hiding permission or I/O failures. */
async function readText(path: string): Promise<string | undefined> {
  try {
    return await Deno.readTextFile(path);
  } catch (error) {
    if (error instanceof Deno.errors.NotFound) return undefined;
    throw error;
  }
}

/** Inspect four nested directory levels without following directory symlinks. */
async function walk(root: string, depth = 0): Promise<string[]> {
  if (depth > 4) return [];
  const output: string[] = [];
  for await (const entry of Deno.readDir(root)) {
    if (
      [".git", "node_modules", ".deno", "coverage", "dist", "build"].includes(
        entry.name,
      )
    ) {
      continue;
    }
    const path = `${root}/${entry.name}`;
    output.push(path);
    if (entry.isDirectory) output.push(...await walk(path, depth + 1));
  }
  return output.sort();
}

/** Classify root manifest presence without guessing task or package authority. */
function manifestShape(
  hasDeno: boolean,
  hasPackage: boolean,
): AuditReportType["manifestShape"] {
  if (hasDeno && hasPackage) return "both";
  if (hasDeno) return "deno-only";
  if (hasPackage) return "package-only";
  return "none";
}

/**
 * Inventory manifests and conventional verification files without modifying them.
 * Text and filename matches produce review prompts, not a parsed task graph.
 */
async function audit(root: string): Promise<AuditReportType> {
  const denoPath = `${root}/deno.json`;
  const denoJsoncPath = `${root}/deno.jsonc`;
  const packagePath = `${root}/package.json`;
  const hasDeno = await exists(denoPath) || await exists(denoJsoncPath);
  const hasPackage = await exists(packagePath);
  const files = await walk(root);
  const findings: AuditFindingType[] = [];
  const denoConfig = await readText(
    await exists(denoPath) ? denoPath : denoJsoncPath,
  );
  const packageJson = await readText(packagePath);

  if (!hasDeno && !hasPackage) {
    findings.push({
      level: "warning",
      code: "NO_MANIFEST",
      message: "No Deno or package.json manifest found.",
    });
  }
  if (hasDeno && !files.some((file) => file.endsWith("/deno.lock"))) {
    findings.push({
      level: "warning",
      code: "NO_DENO_LOCK",
      message: "No deno.lock was found; confirm the reproducibility policy.",
    });
  }
  if (denoConfig?.match(/(?:^|[\s\":])-A(?:$|[\s\"])/m)) {
    findings.push({
      level: "warning",
      code: "BROAD_PERMISSION",
      message:
        "A configured task appears to grant all permissions; review whether narrower access is possible.",
    });
  }
  if (
    denoConfig?.includes('"workspace"') && packageJson?.includes('"workspaces"')
  ) {
    findings.push({
      level: "info",
      code: "DUAL_WORKSPACE",
      message:
        "Both Deno and package workspace declarations exist; document which one owns membership.",
    });
  }
  if (
    !files.some((file) =>
      /(?:_test|\.test|\.spec)\.(?:ts|tsx|js|jsx)$/.test(file)
    )
  ) {
    findings.push({
      level: "warning",
      code: "NO_TESTS",
      message: "No conventional test files were found within the audit depth.",
    });
  }
  if (!files.some((file) => file.includes("/.github/workflows/"))) {
    findings.push({
      level: "info",
      code: "NO_GITHUB_CI",
      message:
        "No GitHub Actions workflow was found; another CI system may own verification.",
    });
  }

  return AuditReportSchema.parse({
    root,
    manifestShape: manifestShape(hasDeno, hasPackage),
    files: files.filter((file) =>
      /(?:deno\.jsonc?|package\.json|lock|_test\.|\.test\.|\.spec\.|\.github\/workflows)/
        .test(file)
    ),
    findings,
  });
}

if (import.meta.main) {
  const root = await Deno.realPath(Deno.args[0] ?? Deno.cwd());
  const report = await audit(root);
  console.log(JSON.stringify(report, null, 2));
}
