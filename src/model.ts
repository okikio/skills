import { z } from "zod";

/** Provider host families supported by the SkillOpt adapter registry. */
export const ModelHostSchema = z.enum([
  "codex",
  "claude",
  "cursor",
  "copilot",
  "pi",
  "hermes",
  "generic",
]);
/** Host-family identity recorded separately from the provider's model version. */
export type ModelHostType = z.infer<typeof ModelHostSchema>;

/**
 * One external provider adapter available to target rollouts and/or judges.
 *
 * The command is a file-protocol adapter rather than a raw model CLI. Its
 * declared request kinds state exactly which normalized protocol messages the
 * adapter can consume. Environment access is an allowlist; secret names must
 * also be present in that allowlist so the evaluator can redact their values.
 */
export const ModelAdapterSchema = z.strictObject({
  id: z.string().min(1),
  host: ModelHostSchema,
  /** Executable and arguments containing both file-protocol placeholders. */
  command: z.array(z.string()).min(1),
  /** Protocol request kinds this adapter declares that it can consume. */
  requests: z.array(z.enum(["rollout", "judge"])).min(1),
  /** Expected adapter identity; returned responses must match this value. */
  adapterVersion: z.string().default("unversioned"),
  /** Explicit opt-in for execution; enabled status does not prove readiness. */
  enabled: z.boolean().default(false),
  /** Only these environment names are admitted to the adapter process. */
  env: z.array(z.string()).default([]),
  /** Allowed environment names whose values must be redacted from evidence. */
  secretEnv: z.array(z.string()).default([]),
  /** Adapter deadline in milliseconds; defaults to ten minutes, at most one hour. */
  timeoutMs: z.number().int().positive().max(3_600_000).default(600_000),
  notes: z.string().optional(),
}).superRefine((value, context) => {
  if (new Set(value.requests).size !== value.requests.length) {
    context.addIssue({
      code: "custom",
      message: "Model adapter request kinds must be unique",
      path: ["requests"],
    });
  }

  const command = value.command.join("\0");
  for (const placeholder of ["{request}", "{response}"]) {
    if (!command.includes(placeholder)) {
      context.addIssue({
        code: "custom",
        message: `Model adapter command requires ${placeholder}`,
        path: ["command"],
      });
    }
  }

  const passed = new Set(value.env);
  for (const name of value.secretEnv) {
    if (!passed.has(name)) {
      context.addIssue({
        code: "custom",
        message: `Secret environment variable ${name} must also be passed`,
        path: ["secretEnv"],
      });
    }
  }
});
/** Parsed adapter definition with defaults applied and secret names constrained. */
export type ModelAdapterType = z.infer<typeof ModelAdapterSchema>;

/** Versioned collection of external provider adapter definitions. */
export const ModelRegistrySchema = z.strictObject({
  schemaVersion: z.literal(2),
  models: z.array(ModelAdapterSchema),
});
/** Parsed registry of enabled and disabled adapters; callers select runnable ones. */
export type ModelRegistryType = z.infer<typeof ModelRegistrySchema>;
