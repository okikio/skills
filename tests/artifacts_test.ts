import { expect } from "@std/expect";
import { describe, it } from "node:test";
import * as artifacts from "../src/artifacts.ts";
import * as tree from "../src/tree.ts";
import type { FileSnapshotType } from "../src/tree.ts";
import * as hash from "../src/hash.ts";
import { ArtifactEvidenceSchema } from "../src/protocol.ts";

describe("independent fixture source evidence", () => {
  it("captures actual before/after bytes including additions and deletions", async () => {
    const root = await Deno.makeTempDir();
    try {
      await Deno.writeTextFile(
        `${root}/filter.ts`,
        "const query = props.query;\n",
      );
      await Deno.writeTextFile(`${root}/removed.ts`, "old\n");
      const before = await tree.snapshot(root);
      const final = "return createMemo(() => props.query);\n";
      await Deno.writeTextFile(`${root}/filter.ts`, final);
      await Deno.writeTextFile(
        `${root}/filter.test.ts`,
        "assertParentUpdates();\n",
      );
      await Deno.remove(`${root}/removed.ts`);
      const evidence = artifacts.capture(before, await tree.snapshot(root));
      expect(evidence.files.map((file) => file.path)).toEqual([
        "filter.test.ts",
        "filter.ts",
        "removed.ts",
      ]);
      expect(evidence.files[1].after?.text).toBe(final);
      expect(evidence.files[1].after?.digest).toBe(await hash.text(final));
      expect(evidence.files[0].before).toBeUndefined();
      expect(evidence.files[2].after).toBeUndefined();
      expect(evidence.omittedFiles).toBe(0);
    } finally {
      await Deno.remove(root, { recursive: true });
    }
  });
  it("marks bounded or unavailable text and rejects forged path/content contracts", () => {
    const digest = "a".repeat(64);
    const after = new Map<string, FileSnapshotType>(
      Array.from(
        { length: 102 },
        (
          _,
          i,
        ) => [`${String(i).padStart(3, "0")}.ts`, {
          digest,
          text: "x".repeat(20_000),
        }],
      ),
    );
    after.set("000.ts", { digest });
    const evidence = artifacts.capture(new Map(), after);
    expect(evidence.files).toHaveLength(100);
    expect(evidence.omittedFiles).toBe(2);
    expect(evidence.files[0].after?.omitted).toBe("binary-or-large");
    expect(evidence.files[1].after?.truncated).toBe(true);
    expect(evidence.files[99].after?.omitted).toBe("budget");
    expect(
      evidence.files.flatMap((
        file,
      ) => [file.before?.text ?? "", file.after?.text ?? ""]).join("").length,
    ).toBeLessThanOrEqual(131_072);
    expect(
      ArtifactEvidenceSchema.safeParse({
        ...evidence,
        files: [{
          path: "../secret",
          after: { digest, text: "secret", truncated: false },
        }],
      }).success,
    ).toBe(false);
    expect(
      ArtifactEvidenceSchema.safeParse({
        ...evidence,
        files: [{
          path: "safe.ts",
          after: { digest, text: "data", omitted: "budget", truncated: false },
        }],
      }).success,
    ).toBe(false);
  });
});
