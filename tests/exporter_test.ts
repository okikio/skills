import { expect } from "@std/expect";
import { describe, it } from "node:test";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { copyDirectory } from "../src/files.ts";
import * as tree from "../src/tree.ts";
import { SkillOptWorkspaceSchema } from "../src/workspace.ts";

/** Read-only source of the real CLI, corpus and linked guidance for each fixture. */
const repository = join(dirname(fileURLToPath(import.meta.url)), "..");

/** Copy complete source inputs while keeping existing optimizer work with its owner. */
async function copyInputs(source: string, destination: string): Promise<void> {
  await Deno.mkdir(destination, { recursive: true });
  for (
    const path of [
      "src",
      "scripts",
      "skills",
      "guides",
      "references",
      "handbook",
      "evals",
    ]
  ) {
    await copyDirectory(join(source, path), join(destination, path));
  }
  for (
    const path of [
      "deno.json",
      "deno.lock",
      "START.md",
      "GUIDANCE.md",
      "LICENSE",
    ]
  ) {
    await Deno.copyFile(join(source, path), join(destination, path));
  }
}

/** Own one disposable source tree, including cleanup after setup or scenario failure. */
async function collection(
  action: (root: string) => Promise<void>,
  source = repository,
): Promise<void> {
  const temporary = await Deno.makeTempDir({ prefix: "exporter-test-" });
  try {
    const root = await Deno.realPath(temporary);
    await copyInputs(source, root);
    await action(root);
  } catch (error) {
    try {
      await Deno.remove(temporary, { recursive: true });
    } catch (cleanupError) {
      throw new AggregateError(
        [error, cleanupError],
        "Exporter fixture failed and cleanup also failed",
      );
    }
    throw error;
  }
  await Deno.remove(temporary, { recursive: true });
}

/** Return whether a path exists while preserving non-not-found failures. */
async function exists(path: string): Promise<boolean> {
  try {
    await Deno.stat(path);
    return true;
  } catch (error) {
    if (error instanceof Deno.errors.NotFound) return false;
    throw error;
  }
}

/** Export with the copied real CLI; writes are permitted only in its owned fixture. */
async function exportWorkspace(
  root: string,
  mode: string,
  reference?: string,
  extra: string[] = [],
  expectedSuccess = true,
  skill = "build-clis",
): Promise<Deno.CommandOutput> {
  const referenceArgs = reference === undefined
    ? []
    : ["--reference", reference];
  const output = await new Deno.Command(Deno.execPath(), {
    cwd: root,
    args: [
      "run",
      "--node-modules-dir=none",
      "--config",
      join(root, "deno.json"),
      // The CLI inspects output ancestors for symlinks; only writes are confined.
      "--allow-read",
      `--allow-write=${root}`,
      "--allow-env=LOG_TOKENS,LOG_STREAM",
      "scripts/export_skillopt.ts",
      "--skill",
      skill,
      "--mode",
      mode,
      "--with",
      "verify-behavior",
      "--with",
      "explore-ecosystems",
      ...referenceArgs,
      ...extra,
    ],
    stdout: "piped",
    stderr: "piped",
  }).output();
  if (expectedSuccess) {
    expect(output.code, new TextDecoder().decode(output.stderr)).toBe(0);
  } else {
    expect(output.code).not.toBe(0);
  }
  return output;
}

/** Verify the owned export through the copied digest-checking CLI. */
async function verifyWorkspace(
  root: string,
  mode: string,
  skill = "build-clis",
): Promise<Deno.CommandOutput> {
  return await new Deno.Command(Deno.execPath(), {
    cwd: root,
    args: [
      "run",
      "--node-modules-dir=none",
      "--config",
      join(root, "deno.json"),
      "--allow-read",
      "scripts/verify_skillopt_workspace.ts",
      "--workspace",
      `.skillopt/${skill}/${mode}/workspace.json`,
    ],
    stdout: "piped",
    stderr: "piped",
  }).output();
}

describe("SkillOpt workspace export", () => {
  it("preserves source optimizer work when a disposable scenario fails", async () => {
    const source = await Deno.makeTempDir({ prefix: "exporter-source-" });
    let fixture: string | undefined;
    try {
      await copyInputs(repository, source);
      const sentinel = join(
        source,
        ".skillopt/build-clis/user-work/sentinel.txt",
      );
      const content = "Optimizer work owned by the source repository.\n";
      await Deno.mkdir(dirname(sentinel), { recursive: true });
      await Deno.writeTextFile(sentinel, content);

      await expect(collection(async (root) => {
        fixture = root;
        await exportWorkspace(root, "optimize");
        const verified = await verifyWorkspace(root, "optimize");
        expect(verified.code, new TextDecoder().decode(verified.stderr)).toBe(
          0,
        );
        throw new Error("Deliberate scenario failure after export");
      }, source)).rejects.toThrow("Deliberate scenario failure after export");

      expect(fixture).toBeDefined();
      expect(await exists(fixture!)).toBe(false);
      expect(await Deno.readTextFile(sentinel)).toBe(content);
      expect(await exists(join(source, ".skillopt/build-clis/optimize"))).toBe(
        false,
      );
    } finally {
      await Deno.remove(source, { recursive: true });
    }
  });

  it("keeps references selective and frozen cases isolated", async () => {
    await collection(async (root) => {
      const target = join(root, ".skillopt", "build-clis");
      await exportWorkspace(root, "optimize");
      await exportWorkspace(root, "release");
      expect(await exists(join(target, "optimize", "context.md"))).toBe(false);
      expect(await exists(join(target, "optimize", "initial.md"))).toBe(false);
      expect(
        await exists(
          join(
            target,
            "optimize",
            "candidate",
            "skills",
            "build-clis",
            "references",
            "config.md",
          ),
        ),
      ).toBe(true);
      expect(
        await exists(
          join(
            target,
            "optimize",
            "companions",
            "skills",
            "explore-ecosystems",
            "references",
            "topology.md",
          ),
        ),
      ).toBe(true);

      const optimize = await Deno.readTextFile(
        join(target, "optimize", "data", "train.jsonl"),
      ) + await Deno.readTextFile(
        join(target, "optimize", "data", "valid-seen.jsonl"),
      );
      const release = await Deno.readTextFile(
        join(target, "release", "data", "test-frozen.jsonl"),
      );
      expect(optimize).not.toMatch(/test-frozen/);
      expect(release).toMatch(/test-frozen/);

      const workspace = JSON.parse(
        await Deno.readTextFile(join(target, "optimize", "workspace.json")),
      );
      expect(workspace.mutablePaths).toEqual([
        "candidate/skills/build-clis/SKILL.md",
      ]);
      expect(workspace.optimizationUnit).toBe("root-router");
      expect(workspace.immutablePaths).toContain(
        "candidate/skills/build-clis/references/config.md",
      );
      expect(workspace.immutablePaths).toContain(
        "candidate/skills/build-clis/references/shared/guides/engineering-standards.md",
      );

      const releaseWorkspace = JSON.parse(
        await Deno.readTextFile(join(target, "release", "workspace.json")),
      );
      expect(releaseWorkspace.mutablePaths).toEqual([]);
      expect(Object.keys(releaseWorkspace.immutableDigests).length)
        .toBeGreaterThan(0);

      const verified = await verifyWorkspace(root, "optimize");
      expect(
        verified.code,
        new TextDecoder().decode(verified.stderr),
      ).toBe(0);

      const installedTarget = join(
        target,
        "optimize",
        workspace.mutablePaths[0],
      );
      const source = await Deno.readTextFile(installedTarget);
      await Deno.writeTextFile(
        installedTarget,
        `${source}\noptimization probe\n`,
      );
      expect(await Deno.readTextFile(installedTarget)).toMatch(
        /optimization probe/,
      );
      const mutableVerified = await verifyWorkspace(root, "optimize");
      expect(
        mutableVerified.code,
        new TextDecoder().decode(mutableVerified.stderr),
      ).toBe(0);

      const immutablePath = workspace.immutablePaths.find((path: string) =>
        path.endsWith("references/config.md")
      );
      expect(typeof immutablePath).toBe("string");
      await Deno.writeTextFile(
        join(target, "optimize", immutablePath),
        "tampered immutable reference\n",
      );
      const rejected = await verifyWorkspace(root, "optimize");
      expect(rejected.code).not.toBe(0);
      expect(new TextDecoder().decode(rejected.stderr)).toMatch(
        /immutable content changed/,
      );
    });
  });

  it("isolates one mutable reference", async () => {
    await collection(async (root) => {
      const target = join(root, ".skillopt", "build-clis");
      await exportWorkspace(root, "optimize", "references/optique.md");
      const workspace = JSON.parse(
        await Deno.readTextFile(join(target, "optimize", "workspace.json")),
      );
      expect(workspace.optimizationUnit).toBe("reference");
      expect(workspace.targetReference).toBe("references/optique.md");
      expect(workspace.mutablePaths).toEqual([
        "candidate/skills/build-clis/references/optique.md",
      ]);
      expect(workspace.cases.length).toBeGreaterThan(0);
      expect(workspace.immutablePaths).toContain(
        "candidate/skills/build-clis/SKILL.md",
      );
      expect(workspace.immutablePaths).toContain(
        "candidate/skills/build-clis/references/output.md",
      );
    });
  });

  it("exports one selected guide with the same reference identity contract", async () => {
    await collection(async (root) => {
      const skill = "refactor-code";
      const reference = "references/shared/guides/engineering-standards.md";
      await exportWorkspace(root, "optimize", reference, [], true, skill);
      const path = join(root, ".skillopt", skill, "optimize", "workspace.json");
      const workspace = SkillOptWorkspaceSchema.parse(
        JSON.parse(await Deno.readTextFile(path)),
      );
      expect(workspace.targetReference).toBe(reference);
      expect(workspace.mutablePaths).toEqual([
        `candidate/skills/${skill}/${reference}`,
      ]);
      const verified = await verifyWorkspace(root, "optimize", skill);
      expect(verified.code, new TextDecoder().decode(verified.stderr)).toBe(0);
    });
  });

  it("rejects changed exported evaluation data", async () => {
    await collection(async (root) => {
      const target = join(root, ".skillopt", "build-clis");
      await exportWorkspace(root, "optimize");
      const train = join(target, "optimize", "data", "train.jsonl");
      const source = await Deno.readTextFile(train);
      const lines = source.trimEnd().split("\n");
      expect(lines.length).toBeGreaterThan(0);
      const first = JSON.parse(lines[0]);
      first.prompt = `${first.prompt} tampered`;
      lines[0] = JSON.stringify(first);
      await Deno.writeTextFile(train, `${lines.join("\n")}\n`);

      const rejected = await verifyWorkspace(root, "optimize");
      expect(rejected.code).not.toBe(0);
      expect(new TextDecoder().decode(rejected.stderr)).toMatch(
        /exported case digest changed|caseSetDigest/,
      );
    });
  });

  it("pins an edited candidate for held-out evaluation and rejects identity or dependency changes", async () => {
    await collection(async (root) => {
      const target = join(root, ".skillopt", "build-clis");
      await exportWorkspace(root, "optimize");
      const sourceManifest = join(target, "optimize", "workspace.json");
      const original = JSON.parse(await Deno.readTextFile(sourceManifest));
      const selected = join(target, "optimize", original.mutablePaths[0]);
      await Deno.writeTextFile(
        selected,
        await Deno.readTextFile(selected) +
          "\nCandidate evidence: check the final command output.\n",
      );
      const allowed = await verifyWorkspace(root, "optimize");
      expect(allowed.code, new TextDecoder().decode(allowed.stderr)).toBe(0);

      await exportWorkspace(root, "evaluate", undefined, [
        "--candidate-workspace",
        sourceManifest,
      ]);
      const evaluated = JSON.parse(
        await Deno.readTextFile(join(target, "evaluate", "workspace.json")),
      );
      expect(evaluated.mutablePaths).toEqual([]);
      expect(evaluated.skillRevisions["build-clis"]).not.toBe(
        original.skillRevisions["build-clis"],
      );
      const installed = join(target, "evaluate", "candidate/skills/build-clis");
      expect(evaluated.skillRevisions["build-clis"]).toBe(
        await tree.getDigest(installed),
      );
      expect(await Deno.readTextFile(join(installed, "SKILL.md"))).toContain(
        "Candidate evidence:",
      );
      const verified = await verifyWorkspace(root, "evaluate");
      expect(verified.code, new TextDecoder().decode(verified.stderr)).toBe(0);
      expect(await exists(join(target, "evaluate", "data/test-frozen.jsonl")))
        .toBe(false);

      await Deno.writeTextFile(
        join(installed, "SKILL.md"),
        "Unpinned evaluation mutation\n",
      );
      expect((await verifyWorkspace(root, "evaluate")).code).not.toBe(0);

      const mismatch = await exportWorkspace(
        root,
        "evaluate",
        "references/optique.md",
        ["--candidate-workspace", sourceManifest],
        false,
      );
      expect(new TextDecoder().decode(mismatch.stderr)).toContain(
        "identity differs",
      );
      const evaluationInput = await exportWorkspace(
        root,
        "release",
        undefined,
        [
          "--candidate-workspace",
          join(target, "evaluate", "workspace.json"),
        ],
        false,
      );
      expect(new TextDecoder().decode(evaluationInput.stderr)).toContain(
        "must use optimize mode",
      );

      const dependency =
        "candidate/skills/build-clis/references/shared/guides/engineering-standards.md";
      await Deno.writeTextFile(
        join(target, "optimize", dependency),
        "Changed shared dependency\n",
      );
      const rejected = await exportWorkspace(root, "evaluate", undefined, [
        "--candidate-workspace",
        sourceManifest,
      ], false);
      expect(new TextDecoder().decode(rejected.stderr)).toContain(
        "immutable content changed",
      );
    });
  });

  it("preserves a focused export after invalid case or destination choices", async () => {
    await collection(async (root) => {
      const id = "evidence-cli-task-parity";
      const destination = ".skillopt/selection-test";
      const focus = ["--out", destination, "--case", id];
      await exportWorkspace(root, "evaluate", undefined, focus);
      const path = join(root, destination, "workspace.json");
      const before = await Deno.readTextFile(path);
      const manifest = SkillOptWorkspaceSchema.parse(JSON.parse(before));
      expect(manifest.cases.map((item) => item.id)).toEqual([id]);
      for (
        const args of [
          [...focus, "--case", "missing-case"],
          [...focus, "--case", "integration-frozen-api-tests"],
          ["--out", ".skillopt"],
          ["--out", ".skillopt/../skills"],
        ]
      ) {
        await exportWorkspace(root, "evaluate", undefined, args, false);
        expect(await Deno.readTextFile(path)).toBe(before);
      }
    });
  });
});
