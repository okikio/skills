import { join } from "node:path";
import type { GuideRegistryType } from "./corpus.ts";

/** Require real directories so installers do not lose symlinked guide trees. */
async function directory(path: string): Promise<void> {
  if (!(await Deno.lstat(path)).isDirectory) {
    throw new Error(`${path}: guide directory must be a regular directory`);
  }
}

/** Read a regular guide file; symlinks would break independently copied skills. */
async function get(path: string): Promise<
  Readonly<{
    bytes: Uint8Array;
    text: string;
  }>
> {
  if (!(await Deno.lstat(path)).isFile) {
    throw new Error(`${path}: guide must be a regular file`);
  }
  const bytes = await Deno.readFile(path);
  return {
    bytes,
    text: new TextDecoder("utf-8", { fatal: true }).decode(bytes),
  };
}

/** Compare actual bytes, including a UTF-8 byte order mark if one was authored. */
function same(bytes: Uint8Array, other: Uint8Array | undefined): boolean {
  return other !== undefined && bytes.length === other.length &&
    bytes.every((byte, index) => byte === other[index]);
}

/**
 * Verify canonical ownership, closed local links, routing, and exact copy bytes.
 *
 * A skill copied away from this repository must retain every guide it uses.
 * The registry defines the expected file set; extra copies are rejected rather
 * than silently retained after a guide is moved to another owner.
 */
export async function check(
  root: string,
  registry: GuideRegistryType,
): Promise<string[]> {
  const errors: string[] = [];
  try {
    await directory(join(root, "guides"));
    await directory(join(root, "skills"));
  } catch (error) {
    return [`Cannot inspect portable guide directories: ${error}`];
  }
  const canonical = new Map<string, Awaited<ReturnType<typeof get>>>();
  const selected = new Map<string, Set<string>>();

  for (const guide of registry.guides) {
    if (canonical.has(guide.file)) {
      errors.push(`duplicate guide: ${guide.file}`);
    }
    try {
      canonical.set(guide.file, await get(join(root, "guides", guide.file)));
    } catch (error) {
      errors.push(`${guide.file}: cannot read canonical guide: ${error}`);
    }
    const owners = new Set<string>();
    for (const use of guide.uses) {
      if (owners.has(use.skill)) {
        errors.push(`${guide.file}: duplicate owner ${use.skill}`);
      }
      owners.add(use.skill);
      const files = selected.get(use.skill) ?? new Set<string>();
      files.add(guide.file);
      selected.set(use.skill, files);
    }
  }

  for await (const entry of Deno.readDir(join(root, "guides"))) {
    if (entry.name.endsWith(".md") && !canonical.has(entry.name)) {
      errors.push(`${entry.name}: unregistered canonical guide`);
    }
  }

  for (const [skill, files] of selected) {
    const skillRoot = join(root, "skills", skill);
    let document: string;
    try {
      await directory(skillRoot);
      await directory(join(skillRoot, "guides"));
    } catch (error) {
      errors.push(
        `${skill}: cannot inspect portable guide directory: ${error}`,
      );
      continue;
    }
    try {
      document = await Deno.readTextFile(join(skillRoot, "SKILL.md"));
    } catch {
      errors.push(`${skill}: guide owner has no SKILL.md`);
      continue;
    }
    for (const file of files) {
      if (!document.includes(`](guides/${file})`)) {
        errors.push(`${skill}: does not route guides/${file}`);
      }
      const source = canonical.get(file);
      try {
        if (
          !same(
            (await get(join(skillRoot, "guides", file))).bytes,
            source?.bytes,
          )
        ) {
          errors.push(`${skill}/guides/${file}: differs from canonical guide`);
        }
      } catch (error) {
        errors.push(`${skill}/guides/${file}: cannot read copy: ${error}`);
      }
      for (
        const match of (source?.text ?? "").matchAll(/\[[^\]]+\]\(([^)]+)\)/g)
      ) {
        const target = match[1];
        if (/^(?:https?:|#)/.test(target)) continue;
        const local = target.replace(/^\.\//, "").split("#")[0];
        if (!files.has(local)) {
          errors.push(
            `${skill}/guides/${file}: unbundled guide link ${target}`,
          );
        }
      }
    }
  }

  for await (const skill of Deno.readDir(join(root, "skills"))) {
    if (!skill.isDirectory) continue;
    try {
      for await (
        const entry of Deno.readDir(join(root, "skills", skill.name, "guides"))
      ) {
        if (!entry.isFile || !selected.get(skill.name)?.has(entry.name)) {
          errors.push(
            `${skill.name}/guides/${entry.name}: unregistered guide copy`,
          );
        }
      }
    } catch (error) {
      if (!(error instanceof Deno.errors.NotFound)) throw error;
    }
  }
  return errors;
}

/**
 * Materialize only registered copies, preserving canonical bytes exactly.
 *
 * Read all sources before writing so a missing canonical file cannot produce a
 * partial sync. Unexpected copies are left for explicit removal and `check()`
 * rejects them. Neither this function nor the CLI promotes optimizer output.
 */
export async function sync(
  root: string,
  registry: GuideRegistryType,
): Promise<void> {
  await directory(join(root, "guides"));
  await directory(join(root, "skills"));
  const prepared = await Promise.all(registry.guides.map(async (guide) => ({
    guide,
    content: await get(join(root, "guides", guide.file)),
  })));
  for (const { guide } of prepared) {
    for (const use of guide.uses) {
      const skillRoot = join(root, "skills", use.skill);
      await directory(skillRoot);
      try {
        await directory(join(skillRoot, "guides"));
      } catch (error) {
        if (!(error instanceof Deno.errors.NotFound)) throw error;
      }
    }
  }
  for (const { guide, content } of prepared) {
    for (const use of guide.uses) {
      const directory = join(root, "skills", use.skill, "guides");
      await Deno.mkdir(directory, { recursive: true });
      const path = join(directory, guide.file);
      try {
        if (same((await get(path)).bytes, content.bytes)) continue;
      } catch (error) {
        if (!(error instanceof Deno.errors.NotFound)) throw error;
      }
      await Deno.writeFile(path, content.bytes);
    }
  }
}
