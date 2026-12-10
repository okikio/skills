import { expect } from "@std/expect";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { materializeInstallation } from "../src/installation.ts";
import { INSTALLATION_TOOLING } from "../src/installation_schema.ts";

/** A small collection retains all four resource owners and both project profiles. */
export const documents: Readonly<Record<string, string>> = {
  "START.md": "# Start\n\n[Required](handbook/start/required.md).\n",
  "GUIDANCE.md": "# Guidance\n\n[Guide](guides/quality.md).\n",
  "LICENSE": "Fixture license.\n",
  "skills/alpha/SKILL.md": `---
name: alpha
description: Apply alpha guidance when implementing a fixture feature.
---
# Alpha

[Topic](references/topic.md) and [quality](../../guides/quality.md).
`,
  "skills/alpha/references/topic.md": "# Topic\n\nUse explicit inputs.\n",
  "guides/quality.md": "# Quality\n\n[Contract](../references/contract.md).\n",
  "references/contract.md": "# Contract\n\nKeep source ownership explicit.\n",
  "handbook/start/required.md":
    "# Required\n\n[Alpha](../../skills/alpha/SKILL.md) and [quality](../../guides/quality.md#checks).\n",
  "handbook/profiles/generic.md": "# Personal\n\nUse okikio/utils.\n",
  "handbook/profiles/kaiju.md": "# Kaiju\n\nUse Kaiju-Ind/Utils.\n",
  "handbook/adoption.md": "# Adoption\n\n[Start](../START.md).\n",
};

/** Every fixture path is disposable; no test writes to the source checkout. */
export async function fixture(
  action: (root: string, output: string, temporary: string) => Promise<void>,
): Promise<void> {
  const temporary = await Deno.makeTempDir({ prefix: "installation-test-" });
  const root = join(temporary, "source");
  try {
    for (const [path, text] of Object.entries(documents)) {
      await Deno.mkdir(dirname(join(root, path)), { recursive: true });
      await Deno.writeTextFile(join(root, path), text);
    }
    for (const path of [...INSTALLATION_TOOLING, "deno.json"]) {
      await Deno.mkdir(dirname(join(root, path)), { recursive: true });
      await Deno.copyFile(
        fileURLToPath(new URL(`../${path}`, import.meta.url)),
        join(root, path),
      );
    }
    await action(root, join(temporary, "installed"), temporary);
  } finally {
    await Deno.remove(temporary, { recursive: true });
  }
}

/** Build through the public API with a stable source identity. */
export function build(
  root: string,
  output: string,
  profile: "personal" | "kaiju" = "personal",
) {
  return materializeInstallation(root, output, {
    sourceRef: "fixture-revision",
    profile,
  });
}

/** Keep subprocess assertions independent of the shell and the user's Git settings. */
export async function git(root: string, ...args: string[]): Promise<void> {
  const output = await new Deno.Command("git", {
    cwd: root,
    args: [
      "-c",
      "user.name=Installation tests",
      "-c",
      "user.email=fixture@example.invalid",
      "-c",
      "commit.gpgsign=false",
      "-c",
      "core.hooksPath=/dev/null",
      ...args,
    ],
    stdout: "piped",
    stderr: "piped",
  }).output();
  expect(output.code, new TextDecoder().decode(output.stderr)).toBe(0);
}
