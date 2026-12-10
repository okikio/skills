import { join } from "node:path";
import { EvalCaseSchema, type EvalCaseType } from "./corpus.ts";
import { copyDirectory, walkFiles } from "./files.ts";
import * as hash from "./hash.ts";

/** Load one exported case and prove it still matches the workspace digest. */
export async function loadCase(
  workspaceRoot: string,
  caseId: string,
  expectedDigest: string,
): Promise<EvalCaseType> {
  for await (const path of walkFiles(join(workspaceRoot, "data"))) {
    if (!path.endsWith(".jsonl")) continue;
    for (const line of (await Deno.readTextFile(path)).split("\n")) {
      if (!line.trim()) continue;
      const item = EvalCaseSchema.parse(JSON.parse(line));
      if (item.id !== caseId) continue;
      const actual = await hash.text(JSON.stringify(item));
      if (actual !== expectedDigest) {
        throw new Error(`${caseId}: exported case digest changed`);
      }
      return item;
    }
  }
  throw new Error(`Case ${caseId} is not exported in this workspace`);
}

/**
 * Copies one candidate and its companion skills into a disposable install root.
 *
 * The caller owns the returned directory. A failed copy removes the partial
 * install before the error escapes so a provider adapter never observes residue
 * from an incomplete preparation attempt.
 */
export async function createSkills(
  workspaceRoot: string,
  targetSkill: string | undefined,
  companions: readonly string[],
): Promise<string> {
  const root = await Deno.makeTempDir({ prefix: "skillopt-skills-" });
  try {
    await Deno.mkdir(join(root, "skills"), { recursive: true });
    if (targetSkill) {
      await copyDirectory(
        join(workspaceRoot, "candidate", "skills", targetSkill),
        join(root, "skills", targetSkill),
      );
    }
    for (const skill of companions) {
      await copyDirectory(
        join(workspaceRoot, "companions", "skills", skill),
        join(root, "skills", skill),
      );
    }
    return root;
  } catch (error) {
    try {
      await Deno.remove(root, { recursive: true });
    } catch (cleanupError) {
      throw new AggregateError(
        [error, cleanupError],
        `Cannot prepare or clean skill install for ${
          targetSkill ?? "no-skill baseline"
        }`,
      );
    }
    throw error;
  }
}

/** Return a cleanup error instead of replacing an earlier rollout failure. */
export async function removeTemp(path: string): Promise<Error | undefined> {
  try {
    await Deno.remove(path, { recursive: true });
  } catch (error) {
    return new Error(`Cannot remove ${path}`, { cause: error });
  }
}
