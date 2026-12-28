import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { strictOptions } from "../src/args.ts";
import { type BundleResult, materializePack } from "../src/bundle.ts";
import { walkFiles } from "../src/files.ts";
import { safeOutput } from "../src/guidance.ts";
import { buildLint } from "./build_lint.ts";

/** Source checkout, separate from the generated installation branch. */
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
/** All host manifests point to this same complete portable skill collection. */
const standard = join(root, "standard");
const plugin = "okikio-guidance";
/** Stable marketplace identity across generated revisions. */
const marketplace = "okikio-skills";

const options = strictOptions(["out", "ref", "sequence"]);
if (
  !options.out || !/^[a-f0-9]{40}$/.test(options.ref ?? "") ||
  !/^[1-9][0-9]*$/.test(options.sequence ?? "")
) {
  throw new Error(
    "Pass --out <new-directory> --ref <full-commit> --sequence <positive-integer>",
  );
}
/** Sequence follows main's commit count; the hash distinguishes source revisions. */
const version = `0.0.0-dev.${options.sequence}.g${options.ref.slice(0, 12)}`;
const output = await safeOutput(root, resolve(options.out));
await Deno.mkdir(dirname(output), { recursive: true });
/** Refuse occupied output; the caller chooses a clean publication directory. */
await Deno.mkdir(output);

/** Write one manifest without appending to or replacing an existing file. */
async function write(path: string, value: unknown): Promise<void> {
  const destination = join(output, path);
  await Deno.mkdir(dirname(destination), { recursive: true });
  await Deno.writeTextFile(
    destination,
    JSON.stringify(value, null, 2) + "\n",
    { createNew: true },
  );
}

/**
 * Fail publication when a shared file has no carrier in the native catalog.
 * Individual skills still copy only their declared dependencies. The catalog
 * is their union, and authors route new shared files through a maintained skill.
 */
async function checkCoverage(bundles: readonly BundleResult[]): Promise<void> {
  const sources = new Set(
    bundles.flatMap(({ manifest }) =>
      manifest.files.map(({ source }) => source)
    ),
  );
  for (const { manifest } of bundles) {
    for (const { path } of manifest.files) {
      if (
        /^(?:scripts\/|\.mise\/|\.?mise(?:\.[a-z0-9_-]+)?\.toml$)/i.test(path)
      ) {
        throw new Error(
          `${manifest.skill}/${path}: keep executable tasks in project-owned tooling`,
        );
      }
    }
  }
  const required = ["GUIDANCE.md", "LICENSE", "START.md"];
  for (const directory of ["guides", "handbook", "references"]) {
    for await (const path of walkFiles(join(standard, directory))) {
      required.push(relative(standard, path).replaceAll("\\", "/"));
    }
  }
  const missing = required.filter((source) => !sources.has(source));
  if (missing.length > 0) {
    throw new Error(
      "Link these shared files from the portable skill catalog before publishing:\n" +
        missing.join("\n"),
    );
  }
}

const pluginPath = `plugins/${plugin}`;
const metadata = {
  name: plugin,
  version,
  description: "Portable engineering, design and delivery guidance.",
  author: { name: "okikio" },
  license: "MIT",
};

try {
  const bundles = await materializePack(
    standard,
    join(output, pluginPath, "skills"),
    undefined,
    { sourceRef: options.ref },
  );
  await checkCoverage(bundles);
  await buildLint(join(output, "lint"), options.ref);
  await write("skills.sh.json", {
    $schema: "https://skills.sh/schemas/skills.sh.schema.json",
    paths: [`./${pluginPath}/skills`],
  });
  await write(`${pluginPath}/.claude-plugin/plugin.json`, metadata);
  await write(`${pluginPath}/.codex-plugin/plugin.json`, {
    ...metadata,
    skills: "./skills/",
  });
  await write(".claude-plugin/marketplace.json", {
    name: marketplace,
    owner: { name: "okikio" },
    description:
      "Engineering, design and delivery skills generated from reviewed source.",
    plugins: [{ ...metadata, source: `./${pluginPath}` }],
  });
  await write(".agents/plugins/marketplace.json", {
    name: marketplace,
    plugins: [{
      name: plugin,
      source: { source: "local", path: `./${pluginPath}` },
      policy: { installation: "AVAILABLE", authentication: "ON_INSTALL" },
      category: "Productivity",
    }],
  });
  await write("source.json", {
    sourceRef: options.ref,
    version,
    skills: bundles.length,
  });
  await Deno.copyFile(join(standard, "LICENSE"), join(output, "LICENSE"));
  await Deno.copyFile(
    join(standard, "LICENSE"),
    join(output, pluginPath, "LICENSE"),
  );
  await Deno.writeTextFile(
    join(output, pluginPath, "README.md"),
    "# Okikio guidance\n\nThis package supplies self-contained engineering, design, and delivery skills. Select a skill for a concrete task and follow its linked resources. The skills do not install dependencies, run hooks or configure a repository. Install the whole collection for cross-skill work. Install engineering lint separately through your project dependencies.\n",
    { createNew: true },
  );
  await Deno.writeTextFile(
    join(output, "README.md"),
    `# Okikio guidance installation\n\nGenerated from [${options.ref}](https://github.com/okikio/skills/tree/${options.ref}). Do not edit generated files. \`lint/\` is the package @okikio/engineering-lint. See the [source installation instructions](https://github.com/okikio/skills/blob/${options.ref}/README.md#install-the-complete-collection).\n`,
    { createNew: true },
  );
  console.log(`Built ${bundles.length} portable skills from ${options.ref}`);
} catch (error) {
  // This directory was newly created by this operation; never remove live installs.
  await Deno.remove(output, { recursive: true });
  throw error;
}
