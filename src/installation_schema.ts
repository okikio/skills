import { z } from "zod";
import { RelativePathSchema } from "./paths.ts";

/** One generated installation path and the owner allowed to change its bytes. */
export const InstallationFileSchema = z.strictObject({
  /** Path relative to the consuming repository root. */
  path: RelativePathSchema,
  /** Canonical input source when copied or rendered; absent for generated glue. */
  source: RelativePathSchema.optional(),
  /** Hash of the input source before copying or rendering. */
  sourceDigest: z.string().regex(/^[a-f0-9]{64}$/).optional(),
  /** Hash of the file, or of the managed block for startup entrypoints. */
  digest: z.string().regex(/^[a-f0-9]{64}$/),
  /** Project files may be edited; guidance and startup blocks must regenerate. */
  ownership: z.enum(["guidance", "startup", "project"]),
}).superRefine((value, context) => {
  if ((value.source === undefined) !== (value.sourceDigest === undefined)) {
    context.addIssue({
      code: "custom",
      message: "Source identity and source digest must be recorded together",
    });
  }
});

/** Reproducible provenance for native instruction and skill installation. */
export const InstallationSchema = z.strictObject({
  schemaVersion: z.literal(1),
  /** Source revision is recorded separately from the complete source-byte digest. */
  sourceRef: z.string().trim().min(1),
  /** Hash over sorted canonical path/hash pairs, including tooling sources. */
  sourceDigest: z.string().regex(/^[a-f0-9]{64}$/),
  /** Explicit utility profile; repository naming never selects it implicitly. */
  profile: z.enum(["personal", "kaiju"]),
  /** Native skill catalogs generated from the same source graph. */
  hosts: z.tuple([z.literal("codex"), z.literal("claude")]),
  /** Exact ordinary-file inventory; the manifest itself is excluded. */
  files: z.array(InstallationFileSchema).min(1),
});

/** Validated provenance keeps generated artifacts separate from project choices. */
export type InstallationType = z.infer<typeof InstallationSchema>;

/** The manifest lives with the durable guidance, not the project's runtime code. */
export const INSTALLATION_MANIFEST = ".agents/installation.json";

/** Complete runtime closure for installed checks, without source-only eval tooling. */
export const INSTALLATION_TOOLING = [
  "src/args.ts",
  "src/command.ts",
  "src/discovery.ts",
  "src/stacks.ts",
  "scripts/discover.ts",
  "scripts/stack.ts",
  "src/files.ts",
  "src/hash.ts",
  "src/paths.ts",
  "src/guidance.ts",
  "src/guidance_markdown.ts",
  "src/documentation.ts",
  "src/example_code.ts",
  "src/installation_schema.ts",
  "src/installation_integrity.ts",
  "src/project_config.ts",
  "src/project_git.ts",
  "src/project_imports.ts",
  "src/project.ts",
  "scripts/check_project.ts",
  "scripts/check_documentation.ts",
  "scripts/verify_installation.ts",
  "deno.lock",
] as const;

/** A bounded managed region permits project instructions around a shared route. */
export const START_MARKER = "<!-- guidance:start -->";
/** Matching end marker prevents generated updates from swallowing user content. */
export const END_MARKER = "<!-- guidance:end -->";

/** Require one unambiguous managed region; never infer a missing closing marker. */
export function startupBlock(text: string): string {
  if (
    text.split(START_MARKER).length !== 2 || text.split(END_MARKER).length !== 2
  ) {
    throw new Error(
      "Startup instructions need exactly one managed guidance block",
    );
  }
  const start = text.indexOf(START_MARKER);
  const end = text.indexOf(END_MARKER);
  if (end <= start) throw new Error("Startup guidance markers are reversed");
  return text.slice(start, end + END_MARKER.length);
}
