import { dirname, join, posix, relative, resolve } from "node:path";
import { skillNames } from "./bundle.ts";
import { walkFiles } from "./files.ts";
import { documentBudgets } from "./guidance_budget.ts";
import {
  guidanceGraph,
  physicalDirectory,
  safeOutput,
  sourceFile,
} from "./guidance.ts";
import { rewriteMarkdown } from "./guidance_markdown.ts";
import * as hash from "./hash.ts";
import { verifyInstallation } from "./installation_integrity.ts";
import {
  END_MARKER,
  INSTALLATION_MANIFEST,
  INSTALLATION_TOOLING,
  InstallationSchema,
  type InstallationType,
  START_MARKER,
  startupBlock,
} from "./installation_schema.ts";
import { projectDefaults } from "./project_config.ts";

/** Exact verified action revisions keep generated CI independent of floating tags. */
const CHECKOUT = "d23441a48e516b6c34aea4fa41551a30e30af803";
/** setup-deno v2.0.5 supports its own download cache and the pinned runtime. */
const SETUP_DENO = "22d081ff2d3a40755e97629de92e3bcbfa7cf2ed";

/** Render a project-owned CI binding; merge it with an existing pipeline on adoption. */
function workflow(): string {
  return `name: Engineering guidance
on:
  pull_request:
  workflow_dispatch:
    inputs:
      base:
        description: Git revision to compare with the current checkout
        required: true
        default: HEAD^
concurrency:
  group: \${{ github.workflow }}-\${{ github.event_name }}-\${{ github.event.pull_request.number || github.ref }}
  cancel-in-progress: true
permissions:
  contents: read
jobs:
  guidance:
    runs-on: ubuntu-latest
    timeout-minutes: 5
    steps:
      - uses: actions/checkout@${CHECKOUT} # v6
        with:
          fetch-depth: 0
          persist-credentials: false
      - uses: denoland/setup-deno@${SETUP_DENO} # v2.0.5
        with:
          deno-version: v2.9.6
          cache: true
          cache-hash: \${{ hashFiles('.agents/deno.lock', '.agents/deno.json', '.agents/mise.toml') }}
      - name: Verify installed instruction and skill resources
        run: deno task --frozen-lockfile --config .agents/deno.json install:verify --root "$GITHUB_WORKSPACE"
      - name: Check installed guidance examples
        run: deno task --frozen-lockfile --config .agents/deno.json docs:check
      - name: Check changed project source
        env:
          GUIDANCE_BASE: \${{ github.event.pull_request.base.sha || inputs.base }}
        run: deno task --frozen-lockfile --config .agents/deno.json project:check --root "$GITHUB_WORKSPACE" --base "$GUIDANCE_BASE"
`;
}

/** Installed tools run from the guidance directory, without changing consumer tooling. */
function installedMise(): string {
  return `# Use from .agents; keep the consuming project's own toolchain separate.
[tools]
deno = "2.9.6"

[tasks.integrity]
run = "deno task --frozen-lockfile install:verify --root .."

[tasks.docs]
run = "deno task --frozen-lockfile docs:check"

[tasks.check]
depends = ["integrity", "docs"]

[tasks.project]
run = "deno task --frozen-lockfile project:check --root .."

[tasks.discover]
run = "deno task --frozen-lockfile project:discover --root .."

[tasks.stack]
run = "deno task --frozen-lockfile stack"
`;
}

/**
 * Materialize a complete project layout into a new directory. Source folders
 * remain canonical; Codex and Claude get complete ordinary-file resource graphs.
 * The builder never overlays a live repository or changes its existing settings.
 */
export async function materializeInstallation(
  root: string,
  output: string,
  options: {
    readonly sourceRef: string;
    readonly profile: "personal" | "kaiju";
  },
): Promise<InstallationType> {
  root = await physicalDirectory(root);
  output = await safeOutput(root, resolve(output));
  try {
    await Deno.lstat(output);
    throw new Error(`Installation output already exists: ${output}`);
  } catch (error) {
    if (!(error instanceof Deno.errors.NotFound)) throw error;
  }
  // Inspect every graph before writing so missing routes cannot produce a plausible install.
  for (const skill of await skillNames(root)) await guidanceGraph(root, skill);
  const sources = new Set(["START.md", "GUIDANCE.md", "LICENSE"]);
  for (const directory of ["skills", "guides", "references", "handbook"]) {
    for await (const path of walkFiles(join(root, directory))) {
      sources.add(relative(root, path).replaceAll("\\", "/"));
    }
  }
  const records: InstallationType["files"] = [];
  const sourceDigests = new Map<string, string>();
  await Deno.mkdir(dirname(output), { recursive: true });
  const staging = await Deno.makeTempDir({
    dir: dirname(output),
    prefix: ".guidance-install-",
  });
  // Only an exclusive final-directory reservation permits publishing the staged tree.
  let reserved = false;
  /** Generated writes are confined to the isolated output and recorded immediately. */
  async function write(
    path: string,
    text: string,
    ownership: "guidance" | "startup" | "project" = "guidance",
    source?: string,
  ): Promise<void> {
    const destination = join(staging, path);
    await Deno.mkdir(dirname(destination), { recursive: true });
    await Deno.writeTextFile(destination, text);
    records.push({
      path,
      ownership,
      ...(source ? { source, sourceDigest: sourceDigests.get(source) } : {}),
      digest: ownership === "startup"
        ? await hash.text(startupBlock(text))
        : await hash.file(destination),
    });
  }
  /** Copied sources are checked before and after publication to catch concurrent edits. */
  async function copy(source: string, path: string): Promise<void> {
    const input = await sourceFile(root, source);
    const digest = await hash.file(input);
    if (sourceDigests.has(source) && sourceDigests.get(source) !== digest) {
      throw new Error(`Source changed during installation: ${source}`);
    }
    sourceDigests.set(source, digest);
    const destination = join(staging, path);
    await Deno.mkdir(dirname(destination), { recursive: true });
    await Deno.copyFile(input, destination);
    const copied = await hash.file(destination);
    if (copied !== digest || await hash.file(input) !== digest) {
      throw new Error(`Source changed during installation: ${source}`);
    }
    records.push({
      source,
      sourceDigest: digest,
      path,
      ownership: "guidance",
      digest: copied,
    });
  }
  try {
    for (const source of [...sources].sort()) {
      await copy(source, `.agents/${source}`);
      await copy(source, `.claude/${source}`);
    }
    const oversized = await documentBudgets(join(staging, ".agents"), [
      ...sources,
    ]);
    if (oversized.length) {
      throw new Error(
        oversized.map(({ source, lines }) =>
          `${source}: ${lines} lines exceed 500; split the authored guidance by decision`
        ).join("\n"),
      );
    }
    for (const source of INSTALLATION_TOOLING) {
      await copy(source, `.agents/${source}`);
    }
    const configurationText = await Deno.readTextFile(
      await sourceFile(root, "deno.json"),
    );
    const configuration = JSON.parse(configurationText);
    sourceDigests.set("deno.json", await hash.text(configurationText));
    const tasks: Record<string, string> = {};
    for (
      const name of [
        "project:check",
        "project:discover",
        "stack",
        "install:verify",
        "docs:check",
      ]
    ) {
      const task = configuration.tasks?.[name];
      if (typeof task !== "string" || !task.trim()) {
        throw new Error(`Source configuration needs a ${name} task`);
      }
      // Only layout selection differs; dependencies and permissions keep one source owner.
      tasks[name] = name === "docs:check" ? `${task} --layout installed` : task;
    }
    await write(
      ".agents/deno.json",
      JSON.stringify(
        {
          lock: true,
          imports: configuration.imports,
          tasks,
        },
        null,
        2,
      ) + "\n",
      "guidance",
      "deno.json",
    );
    await write(".agents/mise.toml", installedMise(), "guidance");
    const requiredPath = "handbook/start/required.md";
    const required = await Deno.readTextFile(
      join(staging, ".agents", requiredPath),
    );
    const rendered = rewriteMarkdown(required, (url) => {
      if (!url || url.startsWith("#") || /^[a-z][a-z0-9+.-]*:/i.test(url)) {
        return url;
      }
      const suffix = url.search(/[?#]/);
      const path = suffix < 0 ? url : url.slice(0, suffix);
      return `.agents/${
        posix.normalize(posix.join(posix.dirname(requiredPath), path))
      }${suffix < 0 ? "" : url.slice(suffix)}`;
    });
    const config = projectDefaults(options.profile);
    const selected = options.profile === "kaiju" ? "kaiju" : "generic";
    await write(
      "AGENTS.md",
      `${START_MARKER}\n${rendered.trim()}\n\n## Selected project contract\n\nThis project uses the **${options.profile}** profile and **${config.utilities}** utility source.\nRead [the selected profile](.agents/handbook/profiles/${selected}.md) and\n[project bindings](.config/guidance/project.json). Keep local decisions and active\ntask records outside a reusable guidance submodule. Before completion, run the\nproject's required checks and the source check documented in\n[adoption](.agents/handbook/adoption.md). Required CI protects merge only when\nthe repository's merge policy requires that check.\n${END_MARKER}\n`,
      "startup",
    );
    await write(
      "CLAUDE.md",
      `${START_MARKER}\n@AGENTS.md\n${END_MARKER}\n`,
      "startup",
    );
    await write(
      ".config/guidance/project.json",
      JSON.stringify(config, null, 2) + "\n",
      "project",
    );
    await write(".github/workflows/guidance.yml", workflow(), "project");
    const sourceDigest = await hash.text(
      [...sourceDigests].sort(([a], [b]) => a.localeCompare(b)).map((
        [path, digest],
      ) => `${path}\0${digest}`).join("\n"),
    );
    for (const [source, digest] of sourceDigests) {
      if (await hash.file(await sourceFile(root, source)) !== digest) {
        throw new Error(`Source changed before publication: ${source}`);
      }
    }
    const manifest = InstallationSchema.parse({
      schemaVersion: 1,
      sourceRef: options.sourceRef,
      sourceDigest,
      profile: options.profile,
      hosts: ["codex", "claude"],
      files: records.sort((a, b) => a.path.localeCompare(b.path)),
    });
    await Deno.writeTextFile(
      join(staging, INSTALLATION_MANIFEST),
      JSON.stringify(manifest, null, 2) + "\n",
    );
    await verifyInstallation(staging);
    await safeOutput(root, output);
    // mkdir without recursive refuses concurrent builders and existing user work.
    await Deno.mkdir(output);
    reserved = true;
    await Deno.rename(staging, output);
    return manifest;
  } catch (error) {
    const failures = [error];
    for (
      const [path, recursive] of [
        [staging, true],
        ...(reserved ? [[output, false] as const] : []),
      ] as const
    ) {
      try {
        // Never recursively remove the publication reservation if another actor wrote into it.
        await Deno.remove(path, { recursive });
      } catch (cleanup) {
        if (!(cleanup instanceof Deno.errors.NotFound)) failures.push(cleanup);
      }
    }
    if (failures.length > 1) {
      throw new AggregateError(
        failures,
        "Installation failed and cleanup also failed",
        { cause: error },
      );
    }
    throw error;
  }
}
