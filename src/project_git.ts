import { join, resolve } from "node:path";
import { RelativePathSchema } from "./paths.ts";

/** Exact before/after file identity reported by Git's rename detection. */
export interface Rename {
  /** Source path at the selected base revision. */
  readonly before: string;
  /** Current path after the rename. */
  readonly after: string;
}

/** Git facts keep deleted files, untracked work and submodule entries distinct. */
export interface ProjectChanges {
  /** Tracked and unignored untracked files in this superproject only. */
  readonly files: readonly string[];
  /** Existing and deleted paths changed from the selected base. */
  readonly changed: readonly string[];
  /** All ordinary paths in the selected base tree, used to trace companions. */
  readonly previous: readonly string[];
  /** Git-detected rename pairs; arbitrary moves still need consumer review. */
  readonly renames: readonly Rename[];
  /** Gitlinks are reported for separate owner validation, never traversed. */
  readonly submodules: readonly string[];
}

/** Execute Git directly with argument boundaries; never interpolate shell text. */
export async function git(root: string, args: string[]): Promise<string> {
  const output = await new Deno.Command("git", {
    cwd: root,
    args,
    stdout: "piped",
    stderr: "piped",
  }).output();
  if (!output.success) {
    throw new Error(
      `git ${args[0]} failed: ${
        new TextDecoder().decode(output.stderr).trim()
      }`,
    );
  }
  return new TextDecoder("utf-8", { fatal: true }).decode(output.stdout);
}

/** Decode Git's NUL-delimited names so spaces and line breaks are not separators. */
function records(value: string): string[] {
  return value.split("\0").filter(Boolean);
}

/**
 * Observe a real repository without walking into submodules or ignored caches.
 * A missing base fails explicitly. A required CI check must supply its PR base;
 * local default HEAD includes staged, unstaged and untracked changes only.
 */
export async function projectChanges(
  root: string,
  base = "HEAD",
): Promise<ProjectChanges> {
  root = resolve(root);
  const top = (await git(root, ["rev-parse", "--show-toplevel"])).trim();
  if (await Deno.realPath(top) !== await Deno.realPath(root)) {
    throw new Error("Pass the repository root, not a nested package");
  }
  const commit =
    (await git(root, ["rev-parse", "--verify", `${base}^{commit}`])).trim();
  const previousTree = records(
    await git(root, ["ls-tree", "-r", "-z", commit]),
  );
  const previous = previousTree.filter((row) => row.startsWith("100")).map((
    row,
  ) => row.slice(row.indexOf("\t") + 1));
  const index = records(await git(root, ["ls-files", "--stage", "-z"]));
  const submodules = index.filter((row) => row.startsWith("160000 ")).map((
    row,
  ) => row.slice(row.indexOf("\t") + 1));
  const untracked = records(
    await git(root, ["ls-files", "--others", "--exclude-standard", "-z"]),
  );
  const files = [
    ...new Set([
      ...index.filter((row) => row.startsWith("100")).map((row) =>
        row.slice(row.indexOf("\t") + 1)
      ),
      ...untracked,
    ]),
  ].sort();
  const diff = records(
    await git(root, [
      "diff",
      "--name-status",
      "--find-renames",
      "-z",
      commit,
      "--",
    ]),
  );
  const changed = new Set(untracked);
  const renames: Rename[] = [];
  for (let index = 0; index < diff.length;) {
    const status = diff[index++];
    const path = diff[index++];
    if (!path) throw new Error("Incomplete Git change record");
    changed.add(path);
    if (status.startsWith("R") || status.startsWith("C")) {
      const after = diff[index++];
      if (!after) throw new Error("Incomplete Git rename record");
      changed.add(after);
      if (status.startsWith("R")) renames.push({ before: path, after });
    }
  }
  for (const path of [...files, ...previous]) RelativePathSchema.parse(path);
  return { files, previous, changed: [...changed].sort(), renames, submodules };
}

/**
 * Refuse symbolic files and parents before reading project source. A Git index
 * can disagree with the working tree; the current filesystem must be inspected.
 * Missing paths are deletions, not empty files that would pass a source check.
 */
export async function projectText(
  root: string,
  path: string,
): Promise<string | undefined> {
  RelativePathSchema.parse(path);
  let cursor = resolve(root);
  try {
    for (const part of path.split("/")) {
      cursor = join(cursor, part);
      const info = await Deno.lstat(cursor);
      if (info.isSymlink) {
        throw new Error(`Refusing symbolic project source: ${path}`);
      }
    }
    const info = await Deno.lstat(cursor);
    if (!info.isFile) {
      throw new Error(`Project source is not an ordinary file: ${path}`);
    }
    if (info.size > 8 * 1024 * 1024) {
      throw new Error(`Project source exceeds 8 MiB: ${path}`);
    }
    return new TextDecoder("utf-8", { fatal: true }).decode(
      await Deno.readFile(cursor),
    );
  } catch (error) {
    if (error instanceof Deno.errors.NotFound) return undefined;
    throw error;
  }
}
