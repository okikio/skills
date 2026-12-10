import { expect } from "@std/expect";
import { dirname, join } from "node:path";
import { describe, it } from "node:test";
import { adopt } from "../src/adoption.ts";
import { verifyInstallation } from "../src/installation_integrity.ts";
import {
  INSTALLATION_MANIFEST,
  START_MARKER,
} from "../src/installation_schema.ts";
import { projectDefaults } from "../src/project_config.ts";
import { git as inspect } from "../src/project_git.ts";
import { build, fixture, git } from "./installation_fixture.ts";

/** Commit a real source fixture so revision handling exercises Git on every host. */
async function commit(root: string) {
  await git(root, "init", "-q");
  await git(root, "add", "-f", ".");
  await git(root, "commit", "-qm", "Prepare guidance fixture");
  return (await inspect(root, ["rev-parse", "HEAD"])).trim();
}

/** Local bindings must survive both adoption and subsequent refreshes byte for byte. */
const bindings = {
  ".github/workflows/guidance.yml": "# Existing integration\n",
  ".config/guidance/project.json": JSON.stringify({
    ...projectDefaults("personal"),
    maxLines: 245,
  }),
  "src/unrelated.txt": "Keep this file.\n",
};

describe("guidance adoption", () => {
  it("previews, installs and updates only owned bytes across two revisions", async () => {
    await fixture(async (source, root) => {
      await Deno.writeTextFile(
        join(source, "references/old.md"),
        "# Retired\n",
      );
      const first = await commit(source);
      for (const [path, text] of Object.entries(bindings)) {
        await Deno.mkdir(dirname(join(root, path)), { recursive: true });
        await Deno.writeTextFile(join(root, path), text);
      }
      const agents = join(root, "AGENTS.md");
      const local = "\uFEFF# Local rules\r\n\r\nRead [source](src/).\r\n";
      await Deno.writeTextFile(agents, local);
      const preview = await adopt(source, root, "personal");
      expect(preview.mode).toBe("preview");
      expect(preview.update).toEqual(["AGENTS.md"]);
      expect(preview.review.sort()).toEqual(
        Object.keys(bindings).slice(0, 2).sort(),
      );
      await expect(Deno.lstat(join(root, ".agents"))).rejects.toBeInstanceOf(
        Deno.errors.NotFound,
      );
      expect(await adopt(source, root, "personal", true)).toEqual({
        ...preview,
        mode: "apply",
      });
      expect((await verifyInstallation(root)).sourceRef).toBe(first);
      await Deno.writeTextFile(agents, "\nProject suffix.\n", { append: true });
      await Deno.remove(join(source, "references/old.md"));
      await Deno.writeTextFile(join(source, "references/new.md"), "# New\n");
      await Deno.writeTextFile(
        join(source, "handbook/start/required.md"),
        "\nNew requirement.\n",
        { append: true },
      );
      const second = await commit(source);
      const update = await adopt(source, root, "personal", true);
      expect(update.previous).toBe(first);
      expect(update.sourceRef).toBe(second);
      expect(update.remove.sort()).toEqual([
        ".agents/references/old.md",
        ".claude/references/old.md",
      ]);
      expect(update.create.sort()).toEqual([
        ".agents/references/new.md",
        ".claude/references/new.md",
      ]);
      const merged = new TextDecoder("utf-8", { ignoreBOM: true }).decode(
        await Deno.readFile(agents),
      );
      expect(merged.startsWith(local)).toBe(true);
      expect(merged).toContain("New requirement.");
      expect(merged.endsWith("\nProject suffix.\n")).toBe(true);
      for (const [path, text] of Object.entries(bindings)) {
        expect(await Deno.readTextFile(join(root, path))).toBe(text);
      }
      const unchanged = await adopt(source, root, "personal", true);
      expect([unchanged.create, unchanged.update, unchanged.remove]).toEqual([
        [],
        [],
        [],
      ]);
      expect((await verifyInstallation(root)).sourceRef).toBe(second);
    });
  });

  it("upgrades an existing builder output and rejects drift and profile changes", async () => {
    await fixture(async (source, root) => {
      const previous = await build(source, root, "kaiju");
      await commit(source);
      const result = await adopt(source, root, "kaiju", true);
      expect(result.previous).toBe(previous.sourceRef);
      expect(result.update).toEqual([INSTALLATION_MANIFEST]);
      await expect(adopt(source, root, "personal", true)).rejects.toThrow(
        "profile",
      );
      const path = join(root, ".agents/guides/quality.md");
      await Deno.writeTextFile(path, "My pending changes.");
      await expect(adopt(source, root, "kaiju", true)).rejects.toThrow(
        "changed",
      );
      expect(await Deno.readTextFile(path)).toBe("My pending changes.");
    });
  });

  it("rejects ambiguous ownership, overlapping roots, aliases and dirty inputs", async () => {
    await fixture(async (source, root, temporary) => {
      await Deno.writeTextFile(join(source, ".gitignore"), "*.scratch\n");
      await commit(source);
      await Deno.mkdir(root);
      await expect(adopt(source, temporary, "personal", true)).rejects.toThrow(
        "separate",
      );
      const alias = join(temporary, "alias");
      await Deno.symlink(root, alias, { type: "dir" });
      await expect(adopt(source, alias, "personal", true)).rejects.toThrow(
        "ordinary directory",
      );
      const lock = join(root, ".guidance-update");
      await Deno.mkdir(lock);
      await expect(adopt(source, root, "personal", true)).rejects.toThrow(
        "interrupted",
      );
      await Deno.remove(lock);
      const startup = join(root, "CLAUDE.md");
      await Deno.writeTextFile(startup, START_MARKER);
      await expect(adopt(source, root, "personal", true)).rejects.toThrow(
        "markers",
      );
      expect(await Deno.readTextFile(startup)).toBe(START_MARKER);
      await Deno.remove(startup);
      const policy = join(root, ".config");
      await Deno.symlink(source, policy, { type: "dir" });
      await expect(adopt(source, root, "personal", true)).rejects.toThrow(
        "Symbolic",
      );
      await Deno.remove(policy);
      await Deno.mkdir(join(root, ".claude"));
      const extra = join(root, ".claude/local.txt");
      await Deno.writeTextFile(extra, "Mine");
      await expect(adopt(source, root, "personal", true)).rejects.toThrow(
        "Unmanaged",
      );
      expect(await Deno.readTextFile(extra)).toBe("Mine");
      const ignored = join(source, "skills/alpha/data.scratch");
      await Deno.writeTextFile(ignored, "Local");
      await expect(adopt(source, root, "personal", true)).rejects.toThrow(
        "clean",
      );
      await Deno.remove(ignored);
      await Deno.writeTextFile(join(source, "START.md"), "Dirty");
      await expect(adopt(source, root, "personal", true)).rejects.toThrow(
        "clean",
      );
    });
  });

  if (Deno.build.os === "darwin") {
    it("adopts through the macOS system temporary directory alias", async () => {
      await fixture(async (source) => {
        await commit(source);
        const temp = await Deno.makeTempDir({ dir: "/tmp", prefix: "adopt-" });
        try {
          const root = temp.replace(/^\/private\/tmp\//, "/tmp/");
          const result = await adopt(source, root, "personal", true);
          expect(result.root).toBe(await Deno.realPath(root));
          expect((await verifyInstallation(root)).sourceRef).toBe(
            result.sourceRef,
          );
        } finally {
          await Deno.remove(temp, { recursive: true });
        }
      });
    });
  }

  it("restores earlier writes after a late publication failure", async () => {
    await fixture(async (source, root) => {
      await commit(source);
      await Deno.mkdir(root);
      const startup = join(root, "AGENTS.md");
      await Deno.writeTextFile(startup, "Local rules");
      const manifest = join(await Deno.realPath(root), INSTALLATION_MANIFEST);
      const link = Deno.link;
      Deno.link = (from, to) =>
        String(to) === manifest
          ? Promise.reject(new Error("Manifest write denied"))
          : link(from, to);
      try {
        await expect(adopt(source, root, "personal", true)).rejects.toThrow(
          "Manifest write denied",
        );
      } finally {
        Deno.link = link;
      }
      expect(Array.from(Deno.readDirSync(root), (entry) => entry.name)).toEqual(
        ["AGENTS.md"],
      );
      expect(await Deno.readTextFile(startup)).toBe("Local rules");
    });
  });
});
