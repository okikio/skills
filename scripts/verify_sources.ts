import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { dirname, isAbsolute, join } from "node:path";
import { fileURLToPath } from "node:url";
import { stringArgument } from "../src/args.ts";
import * as command from "../src/command.ts";
import { SourceRegistrySchema } from "../src/corpus.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const attachments = stringArgument("attachments");
const localOnly = Deno.args.includes("--local");
if (!attachments && !localOnly) {
  throw new Error(
    "Pass --attachments <path> for historical artifacts, or --local for current registered sources",
  );
}
if (attachments && localOnly) {
  throw new Error("Choose either --local or --attachments");
}

const registry = SourceRegistrySchema.parse(
  JSON.parse(await Deno.readTextFile(join(root, "evals", "sources.json"))),
);
const expectedByArtifact = new Map<string, string>();
const claimPathsByArtifact = new Map<string, Set<string>>();
let records = 0;
for (const source of registry.sources) {
  if (!source.sha256) continue;
  // Absolute paths identify historical workstation evidence. CI can only
  // reproduce the sources that ship with the checkout.
  const local = source.artifact.startsWith("standard/guides/") ||
    source.artifact.startsWith("evals/fixtures/") ||
    source.artifact === "standard/START.md";
  if (localOnly !== local) continue;
  records++;
  const previous = expectedByArtifact.get(source.artifact);
  if (previous && previous !== source.sha256) {
    throw new Error(`${source.artifact} has conflicting registered digests`);
  }
  expectedByArtifact.set(source.artifact, source.sha256);
  const claims = claimPathsByArtifact.get(source.artifact) ?? new Set<string>();
  for (const claimPath of source.claimPaths) claims.add(claimPath);
  claimPathsByArtifact.set(source.artifact, claims);
}

const failures: string[] = [];
let verifiedClaims = 0;
for (const [artifact, expected] of [...expectedByArtifact].sort()) {
  const path = isAbsolute(artifact)
    ? artifact
    : join(localOnly ? root : attachments!, artifact);
  const hash = createHash("sha256");
  try {
    for await (const chunk of createReadStream(path)) hash.update(chunk);
  } catch (error) {
    failures.push(`${artifact}: unavailable: ${error}`);
    continue;
  }
  const actual = hash.digest("hex");
  if (actual !== expected) {
    failures.push(`${artifact}: expected ${expected}, received ${actual}`);
  }
  const claimPaths = claimPathsByArtifact.get(artifact) ?? new Set<string>();
  if (!artifact.endsWith(".zip") || claimPaths.size === 0) continue;
  const listing = await command.call("unzip", ["-Z1", path], {
    timeoutMs: 60_000,
    outputBytes: 8 * 1024 * 1024,
  });
  if (!listing.success || listing.timedOut || listing.stdoutTruncated) {
    let reason = listing.stderr.trim();
    if (listing.stdoutTruncated) reason = "archive listing exceeded 8 MiB";
    if (listing.timedOut) reason = "archive listing timed out";
    failures.push(`${artifact}: cannot inspect archive entries: ${reason}`);
    continue;
  }
  const entries = listing.stdout.split("\n");
  for (const claimPath of claimPaths) {
    const normalized = claimPath.replace(/^\.\//, "").replace(/\/$/, "");
    if (
      !entries.some((entry) =>
        entry === normalized || entry.startsWith(`${normalized}/`)
      )
    ) {
      failures.push(`${artifact}: claim path not found: ${claimPath}`);
      continue;
    }
    verifiedClaims++;
  }
}

if (failures.length > 0) {
  console.error(failures.join("\n"));
  Deno.exit(1);
}
console.log(
  `Verified ${records} source records across ${expectedByArtifact.size} ` +
    `distinct registered artifacts and ${verifiedClaims} archive claim paths.`,
);
