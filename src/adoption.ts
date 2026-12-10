import { dirname, join } from "node:path";
import { walkFiles } from "./files.ts";
import { physicalDirectory, sourceFile } from "./guidance.ts";
import * as hash from "./hash.ts";
import { materializeInstallation } from "./installation.ts";
import { verifyInstallation } from "./installation_integrity.ts";
import {
  END_MARKER,
  INSTALLATION_MANIFEST,
  type InstallationType,
  START_MARKER,
  startupBlock,
} from "./installation_schema.ts";
import { containsPath } from "./paths.ts";
import { ProjectConfigSchema } from "./project_config.ts";
import { git } from "./project_git.ts";

/** A missing digest means the path is absent on that side of the update. */
interface Change {
  /** Only builder paths and verified old inventory entries can change. */
  path: string;
  /** Compare before replacement to catch edits made since planning. */
  before?: string;
  /** Remove during rollback only while this digest still matches. */
  after?: string;
}

/** A clean checkout supplies the recorded commit, including for detached HEAD. */
async function revision(source: string): Promise<string> {
  const [root, head, status, extra] = await Promise.all([
    git(source, ["rev-parse", "--show-toplevel"]),
    git(source, ["rev-parse", "--verify", "HEAD^{commit}"]),
    git(source, ["status", "--porcelain", "--untracked-files=all"]),
    // The builder copies entire resource trees, including Git-ignored files.
    git(source, [
      "ls-files",
      "--others",
      "--",
      "guides",
      "handbook",
      "skills",
      "references",
    ]),
  ]);
  if (await Deno.realPath(root.trimEnd()) !== source || status || extra) {
    throw new Error(
      "Use a clean guidance checkout without extra resource files",
    );
  }
  return head.trim();
}

/** Missing is safe to create. Symlinks, permissions and wrong file types fail. */
async function digest(root: string, path: string): Promise<string | undefined> {
  try {
    return await hash.file(await sourceFile(root, path));
  } catch (error) {
    if (error instanceof Deno.errors.NotFound) return undefined;
    throw error;
  }
}

/** First adoption reserves both native catalogs. Never absorb a foreign tree. */
async function checkCatalogs(root: string): Promise<void> {
  for (const name of [".agents", ".claude"]) {
    try {
      for await (const path of walkFiles(join(root, name))) {
        throw new Error(`Unmanaged native file: ${path}`);
      }
    } catch (error) {
      if (!(error instanceof Deno.errors.NotFound)) throw error;
    }
  }
}

/** Preserve all local UTF-8 bytes, including the byte order mark and line endings. */
async function mergeStartup(
  current: string,
  candidate: string,
  expected?: string,
): Promise<string> {
  const local = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true })
    .decode(await Deno.readFile(current));
  const generated = await Deno.readTextFile(candidate);
  let merged: string;
  if (expected) {
    const previous = startupBlock(local);
    if (await hash.text(previous) !== expected) {
      throw new Error(`Startup guidance changed: ${current}`);
    }
    merged = local.replace(previous, () => startupBlock(generated));
  } else {
    if (local.includes(START_MARKER) || local.includes(END_MARKER)) {
      throw new Error(`Startup markers without an installation: ${current}`);
    }
    merged = local ? local + "\n\n" + generated : generated;
  }
  await Deno.writeTextFile(candidate, merged);
  const mode = (await Deno.stat(current)).mode;
  if (mode !== null) await Deno.chmod(candidate, mode & 0o777);
  return await hash.text(merged);
}

/** Compare project choices and managed bytes separately. Publish provenance last. */
async function plan(
  root: string,
  stage: string,
  manifest: InstallationType,
) {
  const changes: Change[] = [];
  const review: string[] = [];
  const before = await digest(root, INSTALLATION_MANIFEST);
  const old = before ? await verifyInstallation(root) : undefined;
  if (!old) await checkCatalogs(root);
  if (old && old.profile !== manifest.profile) {
    throw new Error("Keep the installed profile when updating guidance");
  }
  const prior = new Map(old?.files.map((entry) => [entry.path, entry]));
  for (const { path, ownership, digest: generated } of manifest.files) {
    const previous = prior.get(path);
    prior.delete(path);
    const existing = await digest(root, path);
    const current = join(root, path);
    let after = generated;
    if (ownership === "guidance") {
      if (existing !== previous?.digest) {
        throw new Error(`Unexpected guidance: ${path}`);
      }
    } else if (existing && ownership === "project") {
      if (path === ".config/guidance/project.json") {
        const config = ProjectConfigSchema.parse(
          JSON.parse(await Deno.readTextFile(current)),
        );
        if (config.profile !== manifest.profile) {
          throw new Error("Project profile differs");
        }
      }
      if (existing !== generated) review.push(path);
      continue;
    } else if (ownership === "startup") {
      const candidate = join(stage, path);
      after = existing
        ? await mergeStartup(current, candidate, previous?.digest)
        : await hash.file(candidate);
    }
    if (existing !== after) changes.push({ path, before: existing, after });
  }
  for (const entry of prior.values()) {
    if (entry.ownership === "guidance") {
      changes.push({ path: entry.path, before: entry.digest });
    }
  }
  const after = await hash.file(join(stage, INSTALLATION_MANIFEST));
  if (before !== after) {
    changes.push({ path: INSTALLATION_MANIFEST, before, after });
  }
  return { changes, review, previous: old?.sourceRef };
}

/** Record only directories created by this invocation, so rollback keeps existing ones. */
async function parents(
  root: string,
  path: string,
  created: string[],
): Promise<void> {
  let directory = root;
  for (const part of path.split("/").slice(0, -1)) {
    directory = join(directory, part);
    try {
      await Deno.mkdir(directory);
      created.push(directory);
    } catch (error) {
      if (!(error instanceof Deno.errors.AlreadyExists)) throw error;
      const info = await Deno.lstat(directory);
      if (!info.isDirectory || info.isSymlink) {
        throw new Error(`Unsafe directory: ${directory}`);
      }
    }
  }
}

/** Roll back only our writes. Leave the journal and originals for manual recovery on conflict. */
async function restore(
  root: string,
  backup: string,
  applied: Change[],
  directories: string[],
) {
  const failures: unknown[] = [];
  for (const { path, before, after } of applied.reverse()) {
    try {
      const target = join(root, path);
      if (await digest(root, path) !== after) {
        throw new Error(`Concurrent edit: ${path}`);
      }
      if (after) await Deno.remove(target);
      if (before) await Deno.link(join(backup, path), target);
    } catch (error) {
      failures.push(error);
    }
  }
  for (const directory of directories.reverse()) {
    try {
      await Deno.remove(directory);
    } catch (error) {
      failures.push(error);
    }
  }
  if (failures.length) {
    throw new AggregateError(failures, "Rollback incomplete");
  }
}

/**
 * Preview by default. Apply from an exclusive same-filesystem stage so a hard
 * link publishes complete bytes only into an absent path. The verified old
 * manifest authorizes removals. A failed verification rolls back in reverse.
 */
export async function adopt(
  source: string,
  root: string,
  profile: InstallationType["profile"],
  apply = false,
) {
  source = await physicalDirectory(source);
  root = await physicalDirectory(root);
  if (containsPath(root, source) || containsPath(source, root)) {
    throw new Error("Keep source and consumer roots separate");
  }
  const sourceRef = await revision(source);
  const lock = join(root, ".guidance-update");
  try {
    await Deno.lstat(lock);
    throw new Error(`Check an active or interrupted update at ${lock}`);
  } catch (error) {
    if (!(error instanceof Deno.errors.NotFound)) throw error;
  }
  const work = apply ? lock : await Deno.makeTempDir();
  if (apply) await Deno.mkdir(work, { mode: 0o700 });
  let recover = false;
  try {
    const stage = join(work, "next");
    const backup = join(work, "previous");
    const manifest = await materializeInstallation(source, stage, {
      sourceRef,
      profile,
    });
    const { changes, review, previous } = await plan(root, stage, manifest);
    if (await revision(source) !== sourceRef) {
      throw new Error("Source revision changed");
    }
    const report = {
      mode: apply ? "apply" : "preview",
      root,
      profile,
      previous,
      sourceRef,
      sourceDigest: manifest.sourceDigest,
      create: changes.filter((change) => !change.before).map((change) =>
        change.path
      ),
      update: changes.filter((change) => change.before && change.after).map((
        change,
      ) => change.path),
      remove: changes.filter((change) => !change.after).map((change) =>
        change.path
      ),
      review,
    };
    if (!apply || !changes.length) return report;
    await Deno.writeTextFile(
      join(work, "changes.json"),
      JSON.stringify(changes, null, 2),
    );
    const applied: Change[] = [];
    const directories: string[] = [];
    try {
      for (const { path, before, after } of changes) {
        const target = join(root, path);
        await parents(root, path, directories);
        const entry: Change = { path, before };
        if (before) {
          const original = join(backup, path);
          await Deno.mkdir(dirname(original), { recursive: true });
          await Deno.rename(target, original);
          applied.push(entry);
          if (await digest(backup, path) !== before) {
            throw new Error(`Concurrent edit: ${path}`);
          }
        }
        if (after) {
          await Deno.link(join(stage, path), target);
          entry.after = after;
          if (!before) applied.push(entry);
        }
      }
      await verifyInstallation(root);
    } catch (error) {
      try {
        await restore(root, backup, applied, directories);
      } catch (rollback) {
        recover = true;
        throw new AggregateError([error, rollback], `Recover from ${work}`);
      }
      throw error;
    }
    return report;
  } finally {
    if (!recover) await Deno.remove(work, { recursive: true });
  }
}
