import { expect } from "@std/expect";
import { describe, it } from "node:test";
import { dirname, join } from "node:path";
import { documentBudgets } from "../src/guidance_budget.ts";

/** A real temporary source tree keeps the size test independent of tracked files. */
async function withDocuments(
  files: Record<string, string>,
  action: (root: string) => Promise<void>,
): Promise<void> {
  const root = await Deno.makeTempDir({ prefix: "guidance-budget-" });
  try {
    for (const [path, text] of Object.entries(files)) {
      await Deno.mkdir(dirname(join(root, path)), { recursive: true });
      await Deno.writeTextFile(join(root, path), text);
    }
    await action(root);
  } finally {
    await Deno.remove(root, { recursive: true });
  }
}

describe("authored guidance size", () => {
  it("accepts smaller and exactly 500-line documents, including CRLF", async () => {
    const files = {
      "guides/short.md": "# One task\n",
      "guides/full.md": "line\r\n".repeat(500),
    };
    await withDocuments(files, async (root) => {
      expect(await documentBudgets(root, Object.keys(files))).toEqual([]);
    });
  });

  it("rejects new oversized instructions even under a sources directory", async () => {
    const path = "skills/example/references/sources/new.md";
    await withDocuments({ [path]: "line\n".repeat(501) }, async (root) => {
      expect(await documentBudgets(root, [path, path])).toEqual([{
        source: path,
        lines: 501,
      }]);
    });
  });

  it("checks adapted imported guidance without hiding missing files", async () => {
    const path = "skills/shadcn/rules/chat.md";
    await withDocuments({ [path]: "upstream\n".repeat(507) }, async (root) => {
      expect(await documentBudgets(root, [path])).toEqual([{
        source: path,
        lines: 507,
      }]);
      await expect(documentBudgets(root, ["guides/missing.md"])).rejects
        .toThrow();
      await Deno.remove(join(root, path));
      await expect(documentBudgets(root, [path])).rejects.toThrow();
    });
  });
});
