import { expect } from "@std/expect";
import { dirname, isAbsolute, join, relative, resolve } from "node:path";
import { walkFiles } from "../src/files.ts";
import { markdownLinks } from "../src/guidance_markdown.ts";

/** Small source collection exercises local, shared and companion ownership. */
export const files: Readonly<Record<string, string>> = {
  "LICENSE": "Test collection license.\n",
  "skills/alpha/SKILL.md": `---
name: alpha
description: Apply alpha guidance when implementing a test feature.
---
# Alpha

[Resources](references/resources.md), [CLI](cli.md),
[shared guide](../../guides/start.md#step), and [beta](../beta/SKILL.md).
`,
  "skills/alpha/cli.md": "# CLI\n\nUse explicit arguments.\n",
  "skills/alpha/references/resources.md": "# Resources\n\n[Local](local.md)\n",
  "skills/alpha/references/local.md": `# Local

[Guide](../../../guides/start.md#step)

\`[Literal](../../../../missing.md)\`

\`\`\`md
[Example](../../../../missing.md)
\`\`\`
`,
  "skills/beta/SKILL.md": `---
name: beta
description: Apply beta guidance when reviewing a test feature.
---
# Beta

Review the result.
`,
  "guides/start.md": `# Guide

## Step

Read [details][quality] and [adoption](../handbook/adoption.md).

[quality]: ../references/quality.md "Quality"

[![Overview](../references/assets/chart.svg)](../references/quality.md)
`,
  "references/quality.md": "# Quality\n\n[Start](../guides/start.md#step)\n",
  "references/assets/chart.svg": '<svg xmlns="http://www.w3.org/2000/svg"/>\n',
  "handbook/adoption.md":
    "# Adoption\n\n[Guidance](../GUIDANCE.md) and [beta](../skills/beta/SKILL.md).\n",
  "GUIDANCE.md": "# Guidance\n\n[Guide](guides/start.md)\n",
};

/** Create disposable ordinary files without touching the repository corpus. */
export async function collection(
  action: (root: string, temporary: string) => Promise<void>,
): Promise<void> {
  const temporary = await Deno.makeTempDir({ prefix: "guidance-test-" });
  const root = join(temporary, "source");
  try {
    for (const [path, content] of Object.entries(files)) {
      await Deno.mkdir(dirname(join(root, path)), { recursive: true });
      await Deno.writeTextFile(join(root, path), content);
    }
    await action(root, temporary);
  } finally {
    await Deno.remove(temporary, { recursive: true });
  }
}

/** Prove every real local link stays inside a copied install and names a file. */
export async function assertClosure(root: string): Promise<void> {
  for await (const path of walkFiles(root)) {
    if (!path.endsWith(".md")) continue;
    for (const { url } of markdownLinks(await Deno.readTextFile(path))) {
      if (/^[a-z][a-z0-9+.-]*:/i.test(url) || url.startsWith("#")) continue;
      const destination = resolve(
        dirname(path),
        decodeURIComponent(url.split(/[?#]/)[0]),
      );
      const inside = relative(root, destination);
      expect(isAbsolute(inside) || inside.startsWith(".."), url).toBe(false);
      expect((await Deno.lstat(destination)).isFile, url).toBe(true);
    }
  }
}
