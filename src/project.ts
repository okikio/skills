import { isAbsolute, join, posix, relative, resolve, sep } from "node:path";
import type { ProjectConfigType, ProjectIssue } from "./project_config.ts";
import { excluded } from "./project_config.ts";
import { projectChanges, projectText } from "./project_git.ts";
import {
  inspectScript,
  packageOwner,
  packageOwners,
  SCRIPT,
} from "./project_imports.ts";

/** A check result separates enforced facts from review advice and explicit waivers. */
export interface ProjectReport {
  /** Maintained Git changes, before dependency or policy changes widen the scan. */
  readonly changed: readonly string[];
  /** Source paths whose content or absence was inspected by applicable rules. */
  readonly checked: readonly string[];
  /** Unchanged consumers inspected only for imports after a manifest change. */
  readonly importOnly: readonly string[];
  /** Unwaived violations cause the command to fail. */
  readonly issues: readonly ProjectIssue[];
  /** Reviewed exceptions remain visible rather than disappearing as green checks. */
  readonly waived: readonly (ProjectIssue & {
    readonly reason: string;
    readonly expiresOn?: string;
  })[];
  /** Informational review notes; file-count targets are never quotas. */
  readonly notes: readonly string[];
}

/** Source selection inputs belong to the caller's actual repository and policy. */
export interface ProjectOptions {
  /** Exact comparison base; the default HEAD includes local uncommitted work. */
  readonly base?: string;
  /** Selected policy file, absolute or relative to root; defaults to project.json. */
  readonly configPath?: string;
}

/** File families with a defined line-count policy; binary assets are not decoded. */
const sourceExtension =
  /\.(?:md|mdx|[cm]?[jt]sx?|py|rs|go|css|scss|html|vue|svelte|astro)$/;

/** Manifest changes can invalidate unchanged consumers of a public package path. */
const packageManifest = /(?:^|\/)(?:package\.json|deno\.jsonc?)$/;

/** Keep role suffixes such as `.test.ts` separate from the file's domain name. */
const naming = {
  "kebab-case": /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
  snake_case: /^[a-z0-9]+(?:_[a-z0-9]+)*$/,
};

/**
 * Inspect placement without decoding binary outputs. A deleted file can
 * remain in the index even when a directory has replaced it locally.
 */
async function artifactLocation(
  root: string,
  path: string,
  artifacts: ProjectConfigType["artifacts"],
): Promise<ProjectIssue | undefined> {
  const match = artifacts.find(({ suffix }) => path.endsWith(suffix));
  if (!match || path.startsWith(`${match.directory}/`)) return;
  try {
    if ((await Deno.lstat(join(root, path))).isDirectory) return;
  } catch (error) {
    if (error instanceof Deno.errors.NotFound) return;
    throw error;
  }
  return {
    path,
    rule: "artifact-location",
    message:
      `Configure the generator to write ${match.suffix} outputs under ${match.directory}/.`,
  };
}

/**
 * Resolve the policy's declared and real paths without requiring an on-disk file
 * for callers that supply validated configuration directly. A policy outside the
 * Git root has no comparable repository history, so its full scope is checked.
 * Tracking both paths also catches a changed symlink selecting unchanged content.
 */
async function policySource(
  root: string,
  selected = ".config/guidance/project.json",
): Promise<{ paths: string[]; external: boolean }> {
  const absolute = resolve(root, selected);
  const candidates = [{ root, path: absolute }];
  try {
    candidates.push({
      root: await Deno.realPath(root),
      path: await Deno.realPath(absolute),
    });
  } catch (error) {
    if (!(error instanceof Deno.errors.NotFound)) throw error;
  }
  let external = false;
  const paths = new Set<string>();
  for (const candidate of candidates) {
    const path = relative(candidate.root, candidate.path);
    if (isAbsolute(path) || path === ".." || path.startsWith(`..${sep}`)) {
      external = true;
    } else paths.add(path.split(sep).join("/"));
  }
  return { paths: [...paths].sort(), external };
}

/** Colocated families include common JS/TS and Deno test/benchmark conventions. */
const companionSuffix =
  /(?:\.(?:test|spec|bench|benchmark)|_(?:test|bench))\.(?:[cm]?[jt]sx?)$/;

/**
 * Map a source to conventional colocated and mirrored test directories. Only an
 * existing family in the base tree is mandatory; this check never creates tests
 * merely because a file exists or guesses arbitrary descriptive test names.
 */
function companions(path: string, previous: readonly string[]): string[] {
  const extension = posix.extname(path);
  const stem = posix.basename(path, extension);
  const directories = new Set([posix.dirname(path)]);
  for (const name of ["test", "tests", "__tests__", "bench", "benchmarks"]) {
    directories.add(posix.join(posix.dirname(path), name));
    const parts = path.split("/");
    const src = parts.indexOf("src");
    if (src !== -1) {
      directories.add(
        [...parts.slice(0, src), name, ...parts.slice(src + 1, -1)].join("/") ||
          ".",
      );
    }
  }
  return previous.filter((candidate) => {
    const suffix = companionSuffix.exec(candidate);
    return suffix &&
      posix.basename(candidate.slice(0, suffix.index)) === stem &&
      directories.has(posix.dirname(candidate));
  });
}

/**
 * Check changed source against mechanically defined standards. Git ownership is
 * the selection authority; submodules are separate repositories, and their pins
 * produce a review note rather than an empty apparent source scan.
 */
export async function checkProject(
  root: string,
  config: ProjectConfigType,
  options: ProjectOptions = {},
): Promise<ProjectReport> {
  root = resolve(root);
  const changes = await projectChanges(root, options.base ?? "HEAD");
  const owners = await packageOwners(root, changes.files, config);
  const changed = changes.changed.filter((path) => !excluded(path, config));
  const policy = await policySource(root, options.configPath);
  const policyChanged = policy.paths.some((path) =>
    changes.changed.includes(path)
  );
  const fullPolicy = policy.external || policyChanged;
  const manifestChanges = changed.filter((path) => packageManifest.test(path));
  const full = new Set(
    (fullPolicy ? [...changed, ...changes.files] : changed).filter((path) =>
      !excluded(path, config) && !changes.submodules.includes(path) &&
      sourceExtension.test(path)
    ),
  );
  const needsImports = manifestChanges.length > 0 && !fullPolicy;
  const importCandidates = needsImports
    ? changes.files.filter((path) =>
      !full.has(path) && !excluded(path, config) &&
      !changes.submodules.includes(path) && SCRIPT.test(path)
    )
    : [];
  const checked: string[] = [];
  const importOnly: string[] = [];
  const issues: ProjectIssue[] = [];
  const notes: string[] = [];
  // Capture one date for the entire run. Expiration invalidates a waiver even
  // when Git shows no edits to the policy or the file it covers.
  const today = new Date().toISOString().slice(0, 10);
  const active = config.exceptions.filter(({ path, rule, expiresOn }) => {
    if (!expiresOn || expiresOn > today) return true;
    issues.push({
      path,
      rule: "expired-exception",
      message:
        `The ${rule} exception expired on ${expiresOn} UTC. Remove it or review the reason and expiry.`,
    });
    return false;
  });
  for (const path of new Set(config.requiredFiles)) {
    if (
      !changes.files.includes(path) ||
      await projectText(root, path) === undefined
    ) {
      issues.push({
        path,
        rule: "required-file",
        message: `Restore ${path} as a tracked or unignored project file.`,
      });
    }
  }
  if (config.artifacts.length) {
    // Match the longest suffix first, regardless of policy declaration order.
    const artifacts = config.artifacts.toSorted((a, b) =>
      b.suffix.length - a.suffix.length
    );
    for (const path of fullPolicy ? changes.files : changed) {
      if (excluded(path, config) || changes.submodules.includes(path)) continue;
      const issue = await artifactLocation(root, path, artifacts);
      if (issue) issues.push(issue);
    }
  }
  if (fullPolicy) {
    notes.push(
      policy.external
        ? "The selected checker configuration is outside this repository; Git cannot establish its changes. All maintained supported source is checked against the current policy."
        : `Checker configuration changed (${
          policy.paths.join(", ")
        }); all maintained supported source is checked against the current policy.`,
    );
  } else if (manifestChanges.length) {
    notes.push(
      `Package manifests changed (${
        manifestChanges.join(", ")
      }); literal-import checks also inspect unchanged maintained JS/TS consumers. Unchanged files do not acquire new size or documentation checks from this expansion.`,
    );
  }
  if (changed.length < 15 || changed.length > 20) {
    notes.push(
      `${changed.length} changed paths: a coherent PR often has 15–20 files. Review the complete behavior; do not pad a small fix or split a cohesive migration to meet a count.`,
    );
  }
  for (const path of changes.submodules) {
    if (changes.changed.includes(path)) {
      notes.push(
        `Submodule ${path} changed. Validate and publish its own commit before relying on the superproject pin.`,
      );
    }
  }
  for (const path of [...full].sort()) {
    const text = await projectText(root, path);
    checked.push(path);
    if (text === undefined) continue;
    const lines = text === ""
      ? 0
      : text.replace(/\r?\n$/, "").split(/\r?\n/).length;
    // Deno and Oxlint own script size. Keep the project threshold for other source formats.
    if (!SCRIPT.test(path) && lines > config.maxLines) {
      issues.push({
        path,
        rule: "file-size",
        message:
          `${lines} lines exceed ${config.maxLines}; split by responsibility or record a specific readability exception.`,
      });
    }
    const owner = packageOwner(path, owners);
    if (owner && config.maxPackageDepth !== undefined) {
      const directory = posix.dirname(path);
      const withinPackage = posix.relative(owner.directory, directory);
      const depth = withinPackage ? withinPackage.split("/").length : 0;
      if (depth > config.maxPackageDepth) {
        issues.push({
          path,
          rule: "package-depth",
          message:
            `${depth} nested folders inside ${owner.name} exceed ${config.maxPackageDepth}; simplify the package layout or record an exact exception.`,
        });
      }
    }
    if (SCRIPT.test(path)) {
      const style = config.scriptNaming;
      if (
        style &&
        !posix.basename(path).split(".").every((part) =>
          naming[style].test(part)
        )
      ) {
        issues.push({
          path,
          rule: "file-name",
          message: `Use ${style} for each segment of ${
            posix.basename(path)
          } and migrate its consumers.`,
        });
      }
      issues.push(...inspectScript(path, text, owners, config));
    }
  }
  for (const path of importCandidates) {
    const text = await projectText(root, path);
    if (text === undefined) continue;
    checked.push(path);
    importOnly.push(path);
    issues.push(...inspectScript(path, text, owners, config));
  }
  if (!checked.length) {
    notes.push(
      "No maintained supported source was inspected. This is an empty source scan, not a behavior test pass.",
    );
  }
  for (const rename of changes.renames) {
    if (
      excluded(rename.before, config) || !SCRIPT.test(rename.before) ||
      companionSuffix.test(rename.before)
    ) continue;
    const beforeOwner = packageOwner(rename.before, owners);
    const oldStem = posix.basename(rename.before, posix.extname(rename.before));
    const newStem = posix.basename(rename.after, posix.extname(rename.after));
    for (const companion of companions(rename.before, changes.previous)) {
      if (
        excluded(companion, config) ||
        packageOwner(companion, owners)?.directory !== beforeOwner?.directory
      ) continue;
      const remaining = await projectText(root, companion);
      const expectedName = newStem +
        posix.basename(companion).slice(oldStem.length);
      const candidates = companions(rename.after, changes.files).filter((
        item,
      ) => posix.basename(item) === expectedName);
      const replacements: string[] = [];
      for (const item of candidates) {
        if (await projectText(root, item) !== undefined) {
          replacements.push(item);
        }
      }
      const retained = replacements.includes(companion);
      if ((!retained && remaining !== undefined) || !replacements.length) {
        issues.push({
          path: rename.after,
          rule: "rename-companion",
          message:
            `Source ${rename.before} moved but associated ${companion} was not renamed with it. Migrate the test/benchmark and discovery, or explain its intentional retirement.`,
        });
      }
    }
  }
  // A rewritten or untracked destination can prevent Git from pairing a move.
  // Deletion and a surviving conventional companion are still observable facts;
  // report that orphan without inventing the replacement source's identity.
  const paired = new Set(changes.renames.map((rename) => rename.before));
  for (const removed of changed) {
    if (
      paired.has(removed) || !changes.previous.includes(removed) ||
      !SCRIPT.test(removed) || companionSuffix.test(removed) ||
      await projectText(root, removed) !== undefined
    ) continue;
    const owner = packageOwner(removed, owners);
    for (const companion of companions(removed, changes.previous)) {
      if (
        excluded(companion, config) ||
        packageOwner(companion, owners)?.directory !== owner?.directory ||
        await projectText(root, companion) === undefined
      ) continue;
      issues.push({
        path: companion,
        rule: "rename-companion",
        message:
          `Source ${removed} was removed but associated ${companion} remains. Migrate or retire this orphaned companion, or explain why its existing identity remains valid.`,
      });
    }
  }
  const waived: (ProjectIssue & { reason: string; expiresOn?: string })[] = [];
  const enforced = issues.filter((issue) => {
    const exception = active.find((entry) =>
      entry.rule === issue.rule && entry.path === issue.path
    );
    if (!exception) return true;
    waived.push({ ...issue, ...exception });
    return false;
  });
  notes.push(
    "AST checks cover literal ESM/type imports, re-exports and import-equals. Computed imports, resolver aliases, export conditions, dependency declarations, arbitrary rename families, internal comment quality and utility suitability still need the owning tools and review.",
  );
  return {
    changed,
    checked: checked.sort(),
    importOnly: importOnly.sort(),
    issues: enforced,
    waived,
    notes,
  };
}
