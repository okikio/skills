import { expect } from "@std/expect";
import { describe, it } from "node:test";
import { join } from "node:path";
import { GuideRegistrySchema } from "../src/corpus.ts";
import * as guides from "../src/guides.ts";

/** A minimal portable skill with two guide dependencies and one canonical owner. */
async function fixture(): Promise<string> {
  const root = await Deno.makeTempDir({ prefix: "skill-guides-" });
  await Deno.mkdir(join(root, "guides"));
  await Deno.mkdir(join(root, "skills/demo"), { recursive: true });
  await Deno.writeTextFile(
    join(root, "guides/model.md"),
    "Read [detail](./detail.md).\n",
  );
  await Deno.writeTextFile(
    join(root, "guides/detail.md"),
    "Exact detail bytes.\n",
  );
  await Deno.writeTextFile(
    join(root, "skills/demo/SKILL.md"),
    "[model](guides/model.md)\n[detail](guides/detail.md)\n",
  );
  return root;
}

/** Selected routes used to test dependency closure after a standalone copy. */
const registry = GuideRegistrySchema.parse({
  schemaVersion: 1,
  guides: ["model.md", "detail.md"].map((file) => ({
    file,
    sourceId: "guide-test",
    uses: [{ skill: "demo", when: "Read the relevant contract." }],
  })),
});

describe("portable shared guides", () => {
  it("copies exact bytes and detects canonical drift without repairing it", async () => {
    const root = await fixture();
    try {
      await guides.sync(root, registry);
      expect(await guides.check(root, registry)).toEqual([]);
      const copy = join(root, "skills/demo/guides/detail.md");
      expect(await Deno.readTextFile(copy)).toBe("Exact detail bytes.\n");
      await Deno.writeTextFile(
        join(root, "guides/detail.md"),
        "Changed contract.\n",
      );
      expect((await guides.check(root, registry)).join("\n")).toMatch(
        /differs from canonical/,
      );
      expect(await Deno.readTextFile(copy)).toBe("Exact detail bytes.\n");
      await guides.sync(root, registry);
      expect(await guides.check(root, registry)).toEqual([]);
    } finally {
      await Deno.remove(root, { recursive: true });
    }
  });

  it("preserves authored byte order marks and detects byte-only copy drift", async () => {
    const root = await fixture();
    try {
      const bytes = new Uint8Array([
        0xef,
        0xbb,
        0xbf,
        ...new TextEncoder().encode("Detail.\n"),
      ]);
      const original = join(root, "guides/detail.md");
      const copy = join(root, "skills/demo/guides/detail.md");
      await Deno.writeFile(original, bytes);
      await guides.sync(root, registry);
      expect(await Deno.readFile(copy)).toEqual(bytes);
      await Deno.writeFile(copy, bytes.slice(3));
      expect((await guides.check(root, registry)).join("\n")).toMatch(
        /differs from canonical/,
      );
    } finally {
      await Deno.remove(root, { recursive: true });
    }
  });

  it("rejects guide links that would escape an independently installed skill", async () => {
    const root = await fixture();
    try {
      await Deno.writeTextFile(
        join(root, "guides/model.md"),
        "[outside](../../guides/detail.md)\n",
      );
      await guides.sync(root, registry);
      expect((await guides.check(root, registry)).join("\n")).toMatch(
        /unbundled guide link/,
      );
    } finally {
      await Deno.remove(root, { recursive: true });
    }
  });

  it("rejects symlinked guide directories without writing through them", async () => {
    const root = await fixture();
    const outside = await Deno.makeTempDir({ prefix: "skill-guides-outside-" });
    try {
      await Deno.symlink(outside, join(root, "skills/demo/guides"));
      await expect(guides.sync(root, registry)).rejects.toThrow(
        /regular directory/,
      );
      expect((await guides.check(root, registry)).join("\n")).toMatch(
        /regular directory/,
      );
      const entries = [];
      for await (const entry of Deno.readDir(outside)) entries.push(entry.name);
      expect(entries).toEqual([]);
    } finally {
      await Deno.remove(root, { recursive: true });
      await Deno.remove(outside, { recursive: true });
    }
  });

  it("rejects stale extra copies and missing skill routes", async () => {
    const root = await fixture();
    try {
      await guides.sync(root, registry);
      await Deno.writeTextFile(
        join(root, "skills/demo/guides/obsolete.md"),
        "old\n",
      );
      await Deno.writeTextFile(
        join(root, "skills/demo/SKILL.md"),
        "no guide links\n",
      );
      const failures = (await guides.check(root, registry)).join("\n");
      expect(failures).toMatch(/unregistered guide copy/);
      expect(failures).toMatch(/does not route/);
    } finally {
      await Deno.remove(root, { recursive: true });
    }
  });
});
