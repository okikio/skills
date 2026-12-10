import { expect } from "@std/expect";
import { basename, dirname, join } from "node:path";
import { describe, it } from "node:test";
import * as hash from "../src/hash.ts";
import { verifyInstallation } from "../src/installation_integrity.ts";
import {
  END_MARKER,
  INSTALLATION_MANIFEST,
  type InstallationType,
  startupBlock,
} from "../src/installation_schema.ts";
import { projectDefaults } from "../src/project_config.ts";
import { build, documents, fixture, git } from "./installation_fixture.ts";

/** Manifest edits exercise structural checks separately from ordinary file drift. */
async function editManifest(
  output: string,
  edit: (manifest: InstallationType) => Promise<void> | void,
): Promise<void> {
  const path = join(output, INSTALLATION_MANIFEST);
  const manifest: InstallationType = JSON.parse(await Deno.readTextFile(path));
  await edit(manifest);
  await Deno.writeTextFile(path, JSON.stringify(manifest));
}

describe("native guidance installation", () => {
  for (const profile of ["personal", "kaiju"] as const) {
    it(`builds complete, matching native catalogs for ${profile}`, async () => {
      await fixture(async (root, output) => {
        const result = await build(root, output, profile);
        expect(result.sourceRef).toBe("fixture-revision");
        expect(result.hosts).toEqual(["codex", "claude"]);
        for (const [path, text] of Object.entries(documents)) {
          expect(await Deno.readTextFile(join(output, ".agents", path))).toBe(
            text,
          );
          expect(await Deno.readTextFile(join(output, ".claude", path))).toBe(
            text,
          );
        }
        const agents = await Deno.readTextFile(join(output, "AGENTS.md"));
        expect(agents).toContain(".agents/skills/alpha/SKILL.md");
        expect(agents).toContain(".agents/guides/quality.md#checks");
        expect(agents).toContain(`**${projectDefaults(profile).utilities}**`);
        expect(startupBlock(await Deno.readTextFile(join(output, "CLAUDE.md"))))
          .toContain("\n@AGENTS.md\n");
        const sources = new Map(
          result.files.filter((record) => record.source)
            .map((record) => [record.source!, record.sourceDigest!]),
        );
        const digest = await hash.text(
          [...sources].sort(([a], [b]) => a.localeCompare(b))
            .map(([path, value]) => `${path}\0${value}`).join("\n"),
        );
        expect(digest).toBe(result.sourceDigest);
        expect(await verifyInstallation(output)).toEqual(result);
        const mise = await Deno.readTextFile(join(output, ".agents/mise.toml"));
        expect(mise).toContain('deno = "2.9.6"');
        expect(mise).toContain('depends = ["integrity", "docs"]');
        expect(
          result.files.some((record) =>
            record.path === ".agents/mise.toml" &&
            record.ownership === "guidance"
          ),
        ).toBe(true);
        const sourceConfig = JSON.parse(
          await Deno.readTextFile(join(root, "deno.json")),
        );
        const installedConfig = JSON.parse(
          await Deno.readTextFile(join(output, ".agents/deno.json")),
        );
        expect(installedConfig.tasks).toEqual({
          "project:check": sourceConfig.tasks["project:check"],
          "project:discover": sourceConfig.tasks["project:discover"],
          stack: sourceConfig.tasks.stack,
          "install:verify": sourceConfig.tasks["install:verify"],
          "docs:check": `${
            sourceConfig.tasks["docs:check"]
          } --layout installed`,
        });
      });
    });
  }

  it("permits project settings and prose outside the managed startup blocks", async () => {
    await fixture(async (root, output) => {
      await build(root, output);
      for (const path of ["AGENTS.md", "CLAUDE.md"]) {
        const content = await Deno.readTextFile(join(output, path));
        await Deno.writeTextFile(
          join(output, path),
          `# Project context\n\n${content}\nLocal review rules.\n`,
        );
      }
      await Deno.writeTextFile(
        join(output, ".config/guidance/project.json"),
        JSON.stringify({ ...projectDefaults("personal"), maxLines: 300 }),
      );
      await Deno.writeTextFile(
        join(output, ".github/workflows/guidance.yml"),
        "# Bound to our existing CI.\n",
      );
      await Deno.writeTextFile(
        join(output, "notes.md"),
        "Project-owned notes.\n",
      );
      expect((await verifyInstallation(output)).profile).toBe("personal");
    });
  });

  it("rejects changed, missing and unregistered guidance files", async () => {
    await fixture(async (root, output) => {
      await build(root, output);
      const path = join(output, ".agents/references/contract.md");
      await Deno.writeTextFile(path, "Changed.\n");
      await expect(verifyInstallation(output)).rejects.toThrow(
        "Installed guidance changed",
      );
      await Deno.remove(path);
      await expect(verifyInstallation(output)).rejects.toThrow();
      await Deno.writeTextFile(path, documents["references/contract.md"]);
      await Deno.writeTextFile(
        join(output, ".claude/unregistered.md"),
        "New guidance.\n",
      );
      await expect(verifyInstallation(output)).rejects.toThrow(
        "Unregistered installed guidance",
      );
    });
  });

  it("checks real navigation and Claude imports even when their hashes are updated", async () => {
    await fixture(async (root, output) => {
      await build(root, output);
      const bridge = join(output, "CLAUDE.md");
      const original = await Deno.readTextFile(bridge);
      await Deno.writeTextFile(
        bridge,
        original.replace("@AGENTS.md", "No import."),
      );
      await editManifest(output, async (manifest) => {
        manifest.files.find((record) => record.path === "CLAUDE.md")!.digest =
          await hash.text(startupBlock(await Deno.readTextFile(bridge)));
      });
      await expect(verifyInstallation(output)).rejects.toThrow(
        "does not import",
      );
      await Deno.writeTextFile(bridge, original);
      await editManifest(output, async (manifest) => {
        manifest.files.find((record) => record.path === "CLAUDE.md")!.digest =
          await hash.text(startupBlock(original));
      });
      const agents = join(output, "AGENTS.md");
      const broken = (await Deno.readTextFile(agents)).replace(
        END_MARKER,
        `[Missing](absent.md)\n${END_MARKER}`,
      );
      await Deno.writeTextFile(agents, broken);
      await editManifest(output, async (manifest) => {
        manifest.files.find((record) => record.path === "AGENTS.md")!.digest =
          await hash.text(startupBlock(broken));
      });
      await expect(verifyInstallation(output)).rejects.toThrow("absent.md");
    });
  });

  it("rejects a profile change until startup instructions are regenerated", async () => {
    await fixture(async (root, output) => {
      await build(root, output);
      await Deno.writeTextFile(
        join(output, ".config/guidance/project.json"),
        JSON.stringify(projectDefaults("kaiju")),
      );
      await expect(verifyInstallation(output)).rejects.toThrow(
        "Project profile changed",
      );
    });
  });

  it("requires fixed ownership and both copies of every guidance source", async () => {
    await fixture(async (root, output) => {
      await build(root, output);
      const path = join(output, INSTALLATION_MANIFEST);
      const original = await Deno.readTextFile(path);
      await editManifest(output, (manifest) => {
        manifest.files.find((record) =>
          record.path === ".agents/references/contract.md"
        )!.ownership = "project";
      });
      await expect(verifyInstallation(output)).rejects.toThrow("ownership");
      await Deno.writeTextFile(path, original);
      await editManifest(output, (manifest) => {
        manifest.files = manifest.files.filter((record) =>
          record.path !== ".claude/references/contract.md"
        );
      });
      await Deno.remove(join(output, ".claude/references/contract.md"));
      await expect(verifyInstallation(output)).rejects.toThrow("mirror");
    });
  });

  it("rejects symlink sources, output ancestors and overlapping source paths", async () => {
    await fixture(async (root, output, temporary) => {
      const alias = join(temporary, "alias");
      await Deno.symlink(root, alias, { type: "dir" });
      await expect(build(alias, output)).rejects.toThrow("ordinary directory");
      await expect(build(root, join(alias, "out"))).rejects.toThrow(
        "ordinary directory",
      );
      await expect(build(root, join(root, "skills/output"))).rejects.toThrow();
      await expect(build(root, temporary)).rejects.toThrow();
      expect(await Deno.readTextFile(join(root, "START.md"))).toBe(
        documents["START.md"],
      );
      await Deno.remove(join(root, "references/contract.md"));
      await Deno.symlink(
        join(root, "START.md"),
        join(root, "references/contract.md"),
      );
      await expect(build(root, output)).rejects.toThrow();
    });
  });

  it("requires manifest entrypoints and complete source provenance", async () => {
    await fixture(async (root, output) => {
      await build(root, output);
      const path = join(output, INSTALLATION_MANIFEST);
      const original = await Deno.readTextFile(path);
      for (
        const change of [
          (manifest: InstallationType) => {
            manifest.sourceDigest = "0".repeat(64);
          },
          (manifest: InstallationType) => {
            manifest.files = manifest.files.filter((record) =>
              record.path !== "AGENTS.md"
            );
          },
          (manifest: InstallationType) => {
            delete manifest.files.find((record) => record.source)!.sourceDigest;
          },
        ]
      ) {
        await editManifest(output, change);
        await expect(verifyInstallation(output)).rejects.toThrow();
        await Deno.writeTextFile(path, original);
      }
    });
  });

  it("never overwrites an occupied output, including an empty directory", async () => {
    await fixture(async (root, output) => {
      await Deno.mkdir(output);
      await expect(build(root, output)).rejects.toThrow("already exists");
      await Deno.writeTextFile(join(output, "keep.txt"), "Existing work.\n");
      await expect(build(root, output)).rejects.toThrow("already exists");
      expect(await Deno.readTextFile(join(output, "keep.txt"))).toBe(
        "Existing work.\n",
      );
    });
  });

  it("lets exactly one concurrent builder publish the same output", async () => {
    await fixture(async (root, output) => {
      const attempts = await Promise.allSettled([
        build(root, output),
        build(root, output),
      ]);
      expect(attempts.filter((result) => result.status === "fulfilled"))
        .toHaveLength(1);
      await verifyInstallation(output);
    });
  });

  it("removes failed staging and retains source files", async () => {
    await fixture(async (root, output, temporary) => {
      await Deno.writeTextFile(
        join(root, "GUIDANCE.md"),
        "Guidance line.\n".repeat(501),
      );
      await expect(build(root, output)).rejects.toThrow("501 lines exceed 500");
      await expect(Deno.lstat(output)).rejects.toBeInstanceOf(
        Deno.errors.NotFound,
      );
      await Deno.writeTextFile(
        join(root, "GUIDANCE.md"),
        "# Broken\n\n[Missing](absent.md).\n",
      );
      await expect(build(root, output)).rejects.toThrow();
      await expect(Deno.lstat(output)).rejects.toBeInstanceOf(
        Deno.errors.NotFound,
      );
      const remaining = [];
      for await (const entry of Deno.readDir(temporary)) {
        remaining.push(entry.name);
      }
      expect(remaining).toEqual(["source"]);
      expect(await Deno.readTextFile(join(root, "START.md"))).toBe(
        documents["START.md"],
      );
    });
  });

  it("preserves the original build failure when staging cleanup also fails", async () => {
    await fixture(async (root, output) => {
      await Deno.writeTextFile(
        join(root, "GUIDANCE.md"),
        "[Missing](absent.md)\n",
      );
      const remove = Deno.remove;
      Deno.remove = (path, options) =>
        String(path).includes(".guidance-install-")
          ? Promise.reject(
            new Deno.errors.PermissionDenied("Fixture cleanup denied"),
          )
          : remove(path, options);
      let failure: unknown;
      try {
        await build(root, output);
      } catch (error) {
        failure = error;
      } finally {
        Deno.remove = remove;
      }
      expect(failure).toBeInstanceOf(AggregateError);
      expect((failure as AggregateError).errors).toHaveLength(2);
      expect(String((failure as AggregateError).errors[0])).toContain(
        "absent.md",
      );
      expect(String((failure as AggregateError).errors[1])).toContain(
        "Fixture cleanup denied",
      );
    });
  });

  it("runs copied verification and project checks without the source checkout", async () => {
    await fixture(async (root, output) => {
      await build(root, output);
      await Deno.remove(root, { recursive: true });
      const command = async (task: string) => {
        return await new Deno.Command(Deno.execPath(), {
          cwd: dirname(output),
          args: [
            "task",
            "--frozen-lockfile",
            "--config",
            join(output, ".agents/deno.json"),
            task,
            "--root",
            output,
          ],
          stdout: "piped",
          stderr: "piped",
        }).output();
      };
      const verified = await command("install:verify");
      expect(verified.code, new TextDecoder().decode(verified.stderr)).toBe(0);
      expect(new TextDecoder().decode(verified.stdout)).toContain("Verified");
      await git(output, "init", "--initial-branch=main");
      await git(output, "add", ".");
      await git(output, "commit", "-m", "Fixture baseline");
      await Deno.writeTextFile(
        join(output, "bad.ts"),
        "export const undocumented = 1;\n",
      );
      const discovered = await command("project:discover");
      expect(discovered.code, new TextDecoder().decode(discovered.stderr)).toBe(
        0,
      );
      expect(JSON.parse(new TextDecoder().decode(discovered.stdout)))
        .toMatchObject({
          profile: "personal",
          dirty: true,
          github: null,
        });
      const checked = await command("project:check");
      expect(checked.code, new TextDecoder().decode(checked.stderr)).toBe(1);
      const report = JSON.parse(new TextDecoder().decode(checked.stdout));
      expect(report.issues).toEqual([
        expect.objectContaining({ path: "bad.ts", rule: "export-docs" }),
      ]);
    });
  });

  it("retains new work in the output reservation when publication fails", async () => {
    await fixture(async (root, output) => {
      // The reservation uses a physical parent even when TMPDIR starts with /var.
      const reserved = join(
        await Deno.realPath(dirname(output)),
        basename(output),
      );
      const rename = Deno.rename;
      Deno.rename = async (before, after) => {
        if (String(after) !== reserved) return await rename(before, after);
        await Deno.writeTextFile(
          join(output, "keep.txt"),
          "Concurrent work.\n",
        );
        throw new Error("Fixture publication refused");
      };
      let failure: unknown;
      try {
        await build(root, output);
      } catch (error) {
        failure = error;
      } finally {
        Deno.rename = rename;
      }
      expect(failure).toBeInstanceOf(AggregateError);
      expect(String((failure as AggregateError).errors[0])).toContain(
        "Fixture publication refused",
      );
      expect(await Deno.readTextFile(join(output, "keep.txt"))).toBe(
        "Concurrent work.\n",
      );
    });
  });
});
