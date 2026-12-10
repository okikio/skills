import { dirname, join, posix, relative, resolve } from "node:path";
import { walkFiles } from "./files.ts";
import { physicalDirectory, sourceFile } from "./guidance.ts";
import { markdownLinks, skillMetadata } from "./guidance_markdown.ts";
import * as hash from "./hash.ts";
import { containsPath } from "./paths.ts";
import { ProjectConfigSchema } from "./project_config.ts";
import {
  INSTALLATION_MANIFEST,
  INSTALLATION_TOOLING,
  InstallationSchema,
  type InstallationType,
  startupBlock,
} from "./installation_schema.ts";

/** Startup routes and consumer bindings have fixed ownership, independent of the manifest. */
const entrypoints = new Map<string, "startup" | "project">([
  ["AGENTS.md", "startup"],
  ["CLAUDE.md", "startup"],
  [".config/guidance/project.json", "project"],
  [".github/workflows/guidance.yml", "project"],
]);

/** Every authored guidance source has an ordinary-file copy for each host. */
function mirrored(source: string): boolean {
  return ["START.md", "GUIDANCE.md", "LICENSE"].includes(source) ||
    /^(skills|guides|references|handbook)\//.test(source);
}

/** Validate the manifest's contracts before trusting its hashes or ownership labels. */
async function inventory(
  manifest: InstallationType,
): Promise<Map<string, InstallationType["files"][number]>> {
  const records = new Map(
    manifest.files.map((record) => [record.path, record]),
  );
  if (records.size !== manifest.files.length) {
    throw new Error("Installation contains duplicate paths");
  }
  const required = [
    ...entrypoints.keys(),
    ".agents/deno.json",
    ".agents/mise.toml",
    ...INSTALLATION_TOOLING.map((source) => `.agents/${source}`),
    ...[
      "START.md",
      "GUIDANCE.md",
      "LICENSE",
      "handbook/start/required.md",
      "handbook/profiles/generic.md",
      "handbook/profiles/systems.json",
      "handbook/profiles/kaiju.md",
      "handbook/adoption.md",
    ]
      .map((source) => `.agents/${source}`),
  ];
  for (const path of required) {
    if (!records.has(path)) {
      throw new Error(`Required installation record missing: ${path}`);
    }
  }
  const sources = new Map<string, string>();
  for (const record of records.values()) {
    const expected = entrypoints.get(record.path);
    if (expected) {
      if (record.ownership !== expected || record.source !== undefined) {
        throw new Error(`Invalid installation ownership: ${record.path}`);
      }
      continue;
    }
    if (record.path === ".agents/mise.toml") {
      if (record.ownership !== "guidance" || record.source !== undefined) {
        throw new Error(`Invalid generated tooling: ${record.path}`);
      }
      continue;
    }
    if (
      !/^\.(agents|claude)\//.test(record.path) ||
      record.ownership !== "guidance"
    ) {
      throw new Error(`Invalid installation ownership: ${record.path}`);
    }
    const source = record.path.slice(8);
    const shared = mirrored(source);
    const tooling = (INSTALLATION_TOOLING as readonly string[]).includes(
      source,
    );
    if (
      (!shared && !tooling && source !== "deno.json") ||
      (record.path.startsWith(".claude/") && !shared) ||
      record.source !== source || !record.sourceDigest
    ) {
      throw new Error(`Invalid installation source: ${record.path}`);
    }
    if (
      record.path !== ".agents/deno.json" &&
      record.digest !== record.sourceDigest
    ) {
      throw new Error(`Copied source digest differs: ${record.path}`);
    }
    if (sources.has(source) && sources.get(source) !== record.sourceDigest) {
      throw new Error(`Conflicting installation source digest: ${source}`);
    }
    sources.set(source, record.sourceDigest);
    if (shared) {
      const agents = records.get(`.agents/${source}`);
      const claude = records.get(`.claude/${source}`);
      if (!agents || !claude || agents.digest !== claude.digest) {
        throw new Error(`Guidance mirror is missing or differs: ${source}`);
      }
    }
  }
  if (
    ![...records.keys()].some((path) =>
      /^\.agents\/skills\/[^/]+\/SKILL\.md$/.test(path)
    )
  ) {
    throw new Error("Installation needs at least one native skill entrypoint");
  }
  const digest = await hash.text(
    [...sources].sort(([a], [b]) => a.localeCompare(b))
      .map(([path, value]) => `${path}\0${value}`).join("\n"),
  );
  if (digest !== manifest.sourceDigest) {
    throw new Error("Installation source digest does not match its provenance");
  }
  return records;
}

/** Verify real local navigation without treating example code as dependencies. */
async function localLinks(
  root: string,
  path: string,
  text: string,
): Promise<void> {
  for (const { url } of markdownLinks(text)) {
    if (/^(file:|[a-z]:)/i.test(url)) {
      throw new Error(`${path}: local link must be relative: ${url}`);
    }
    if (!url || url.startsWith("#") || /^[a-z][a-z0-9+.-]*:/i.test(url)) {
      continue;
    }
    const part = decodeURIComponent(url.split(/[?#]/)[0]);
    const target = resolve(root, dirname(path), part);
    if (!containsPath(root, target)) {
      throw new Error(`${path}: local link escapes the installation: ${url}`);
    }
    await sourceFile(root, relative(root, target).replaceAll("\\", "/"));
  }
}

/**
 * Validate a cleanly extracted installation using only its own bytes. Managed
 * guidance is immutable; project bindings and prose outside startup markers may
 * change. This proves file/resource integrity, not that a particular host loaded
 * instructions or obeyed them. Native-host behavior needs a separate observation.
 */
export async function verifyInstallation(
  root: string,
): Promise<InstallationType> {
  root = await physicalDirectory(root);
  const manifest = InstallationSchema.parse(
    JSON.parse(
      await Deno.readTextFile(await sourceFile(root, INSTALLATION_MANIFEST)),
    ),
  );
  const records = await inventory(manifest);
  for (const record of records.values()) {
    const path = await sourceFile(root, record.path);
    // Consumer prose can link to local directories or other project resources.
    // Only the generated region belongs to the guidance navigation contract.
    const block = record.ownership === "startup"
      ? startupBlock(await Deno.readTextFile(path))
      : undefined;
    const digest = block ? await hash.text(block) : await hash.file(path);
    if (record.ownership !== "project" && digest !== record.digest) {
      throw new Error(`Installed guidance changed: ${record.path}`);
    }
    if (record.path.endsWith(".md")) {
      await localLinks(
        root,
        record.path,
        block ?? await Deno.readTextFile(path),
      );
    }
    if (record.path.endsWith("/SKILL.md")) {
      skillMetadata(
        await Deno.readTextFile(path),
        posix.basename(posix.dirname(record.path)),
      );
    }
  }
  for (const directory of [".agents", ".claude"]) {
    for await (const path of walkFiles(join(root, directory))) {
      const name = relative(root, path).replaceAll("\\", "/");
      if (name !== INSTALLATION_MANIFEST && !records.has(name)) {
        throw new Error(`Unregistered installed guidance: ${name}`);
      }
    }
  }
  const config = ProjectConfigSchema.parse(
    JSON.parse(
      await Deno.readTextFile(
        await sourceFile(root, ".config/guidance/project.json"),
      ),
    ),
  );
  if (config.profile !== manifest.profile) {
    throw new Error(
      "Project profile changed; regenerate startup instructions for that profile",
    );
  }
  const bridge = startupBlock(
    await Deno.readTextFile(await sourceFile(root, "CLAUDE.md")),
  );
  if (!bridge.split(/\r?\n/).includes("@AGENTS.md")) {
    throw new Error("Claude startup bridge does not import root AGENTS.md");
  }
  const agents = startupBlock(
    await Deno.readTextFile(await sourceFile(root, "AGENTS.md")),
  );
  if (
    new TextEncoder().encode(agents).length > 16_384 ||
    agents.split(/\r?\n/).length > 180
  ) {
    throw new Error(
      "Generated startup instructions exceed the bounded context budget",
    );
  }
  return manifest;
}
