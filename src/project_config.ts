import { z } from "zod";
import { RelativePathSchema } from "./paths.ts";

/** A project may bind its package root itself or a normalized child directory. */
const OwnerPathSchema = z.union([z.literal("."), RelativePathSchema]);

/** Mechanically defined checks; semantic design and writing remain review work. */
export const ProjectRuleSchema = z.enum([
  "file-size",
  "package-depth",
  "workspace-import",
  "package-export",
  "export-docs",
  "rename-companion",
  "forbidden-import",
  "file-name",
  "artifact-location",
  "required-file",
  "expired-exception",
]);

/** A reviewed exception applies to one exact rule and file, never a whole tree. */
const ExceptionSchema = z.strictObject({
  /** Check whose consequence was reviewed. */
  rule: ProjectRuleSchema.exclude(["expired-exception"]),
  /** Exact repository-relative file that needs the exception. */
  path: RelativePathSchema,
  /** Concrete reason and owner; a blank waiver cannot disable a check. */
  reason: z.string().trim().min(12),
  /** First UTC day on which this exception no longer applies. */
  expiresOn: z.iso.date().optional(),
});

/** A project-owned discovery route, not proof that its current revision is used. */
export const RelatedSystemSchema = z.strictObject({
  /** Repository identity, without URL credentials or clone options. */
  repository: z.string().regex(/^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/),
  /** Concrete contracts that justify consulting this repository. */
  contracts: z.array(z.string().trim().min(1)).min(1),
});

/** A literal filename suffix identifies generated outputs even outside their directory. */
const ArtifactSchema = z.strictObject({
  /** Include the leading dot, for example `.generated.ts`. No glob matching. */
  suffix: z.string().regex(/^\.[\w-]+(?:\.[\w-]+)*$/),
  /** Repository-relative directory containing the generated files. */
  directory: RelativePathSchema,
});

/** A dependency rule applies to every script owned by the named package. */
const DependencySchema = z.strictObject({
  /** Exact name in a discovered package manifest, independent of folder spelling. */
  from: z.string().trim().min(1),
  /** Prohibited package or subpath, including its descendants. */
  to: z.string().trim().min(1),
});

/**
 * Project-owned bindings for reusable checks. This file belongs to the consuming
 * repository, outside a reusable guidance submodule. Empty packageRoots discovers
 * named package.json/deno.json(c) owners from tracked files; explicit roots narrow
 * that inventory when a repository contains unrelated fixture manifests.
 */
export const ProjectConfigSchema = z.strictObject({
  schemaVersion: z.literal(1),
  /** Selects the source of utility guidance, not an automatic package rewrite. */
  profile: z.enum(["personal", "kaiju"]),
  /** Utility repository selected by this project; packages still need verification. */
  utilities: z.enum(["okikio/utils", "Kaiju-Ind/Utils"]),
  /** Named package owners to inspect. An empty list discovers actual manifests. */
  packageRoots: z.array(OwnerPathSchema).default([]),
  /** Exact files or directory prefixes outside maintained project source. */
  exclude: z.array(RelativePathSchema).default([
    ".agents",
    ".claude",
    "node_modules",
    "vendor",
    "dist",
  ]),
  /** Upper review threshold; smaller cohesive files remain valid. @default 500 */
  maxLines: z.number().int().positive().max(500).default(500),
  /** Maximum nested directory count inside a named package; absent during adoption until reviewed. */
  maxPackageDepth: z.number().int().nonnegative().max(4).optional(),
  /** Optional filename convention. Each dot-separated script segment is checked separately. */
  scriptNaming: z.enum(["kebab-case", "snake_case"]).optional(),
  /** Required project text files, such as a root configuration or a package README. */
  requiredFiles: z.array(RelativePathSchema).default([]),
  /** Each suffix maps to one directory. Placing a file there grants no source exemption. */
  artifacts: z.array(ArtifactSchema).default([]),
  /** Related repositories to consult only when their contracts affect the task. */
  relatedSystems: z.array(RelatedSystemSchema).default([]),
  /** Public declarations need useful documentation; this checks presence only. */
  requireExportDocs: z.boolean().default(true),
  /** Exact package names or subpaths prohibited by a verified project decision. */
  forbiddenImports: z.array(z.string().trim().min(1)).default([]),
  /** Additional literal import restrictions for individual workspace owners. */
  forbiddenDependencies: z.array(DependencySchema).default([]),
  /** Deliberate, source-controlled exceptions with one explicit explanation each. */
  exceptions: z.array(ExceptionSchema).default([]),
}).superRefine((value, context) => {
  const expected = value.profile === "kaiju"
    ? "Kaiju-Ind/Utils"
    : "okikio/utils";
  if (value.utilities !== expected) {
    context.addIssue({
      code: "custom",
      path: ["utilities"],
      message: `The ${value.profile} profile uses ${expected}`,
    });
  }
  const repositories = new Set<string>();
  for (const system of value.relatedSystems) {
    const name = system.repository.toLowerCase();
    if (repositories.has(name)) {
      context.addIssue({
        code: "custom",
        path: ["relatedSystems"],
        message: `Duplicate related repository: ${system.repository}`,
      });
    }
    repositories.add(name);
  }
  const suffixes = new Set<string>();
  for (const { suffix } of value.artifacts) {
    if (suffixes.has(suffix)) {
      context.addIssue({
        code: "custom",
        path: ["artifacts"],
        message: `Ambiguous artifact suffix: ${suffix}`,
      });
    }
    suffixes.add(suffix);
  }
  const seen = new Set<string>();
  for (const item of value.exceptions) {
    const key = `${item.rule}:${item.path}`;
    if (seen.has(key)) {
      context.addIssue({
        code: "custom",
        message: `Duplicate exception: ${key}`,
      });
    }
    seen.add(key);
  }
});

/** Validated configuration, with defaults applied once at the input boundary. */
export type ProjectConfigType = z.infer<typeof ProjectConfigSchema>;

/** One actionable issue with its exact source owner and optional line. */
export interface ProjectIssue {
  /** Repository-relative source file. */
  readonly path: string;
  /** Stable rule identity used by focused exceptions. */
  readonly rule: z.infer<typeof ProjectRuleSchema>;
  /** Human-readable consequence and corrective action. */
  readonly message: string;
  /** One-based source line when the parser supplies a location. */
  readonly line?: number;
}

/** Return defaults for a selected project without pretending its commands exist. */
export function projectDefaults(
  profile: "personal" | "kaiju",
): ProjectConfigType {
  return ProjectConfigSchema.parse({
    schemaVersion: 1,
    profile,
    utilities: profile === "kaiju" ? "Kaiju-Ind/Utils" : "okikio/utils",
    maxPackageDepth: 4,
  });
}

/** Prefix comparison uses path segments so `dist` does not hide `distance.ts`. */
export function excluded(path: string, config: ProjectConfigType): boolean {
  return config.exclude.some((prefix) =>
    path === prefix || path.startsWith(`${prefix}/`)
  );
}
