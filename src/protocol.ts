import { z } from "zod";
import { SkillIdSchema } from "./corpus.ts";
import { AssertionResultSchema, RubricResultSchema } from "./evaluation.ts";

/** One installed skill exposed to a target provider adapter. */
export const RolloutSkillSchema = z.strictObject({
  id: SkillIdSchema,
  /** Installed directory exposed to the adapter, separate from its work directory. */
  path: z.string().min(1),
  /** SHA-256 tree identity of the exact installed skill and its resources. */
  revision: z.string().regex(/^[a-f0-9]{64}$/),
  role: z.enum(["target", "companion"]),
});
/** Parsed installed-skill identity supplied as input, not evidence of activation. */
export type RolloutSkillType = z.infer<typeof RolloutSkillSchema>;

/**
 * Request passed to one external target-model adapter.
 *
 * Assertions and rubrics are deliberately absent so the target model cannot
 * optimize directly against evaluator internals.
 */
export const RolloutRequestSchema = z.strictObject({
  schemaVersion: z.literal(1),
  kind: z.literal("rollout"),
  runId: z.string().min(1),
  caseId: z.string().min(1),
  prompt: z.string().min(8),
  /** Isolated fixture directory where the target may perform the requested work. */
  cwd: z.string().min(1),
  /** Installed guidance root; this is distinct from the mutable fixture. */
  skillsRoot: z.string().min(1),
  /** Omitted for a no-target baseline, which may still install companion skills. */
  targetSkill: SkillIdSchema.optional(),
  /** Exact guidance inventory made available for this run. */
  installedSkills: z.array(RolloutSkillSchema),
  seed: z.number().int(),
  repetition: z.number().int().nonnegative(),
});
/** Target-adapter input that omits evaluator assertions and rubric criteria. */
export type RolloutRequestType = z.infer<typeof RolloutRequestSchema>;

/** One normalized model message retained for trajectory review. */
export const RolloutMessageSchema = z.strictObject({
  role: z.string().min(1),
  text: z.string(),
});
/** Provider-reported message retained as trajectory evidence, not evaluator truth. */
export type RolloutMessageType = z.infer<typeof RolloutMessageSchema>;

/** One normalized provider-observed tool call. */
export const RolloutToolCallSchema = z.strictObject({
  name: z.string().min(1),
  input: z.string().optional(),
  output: z.string().optional(),
  error: z.string().optional(),
});
/** Reported tool invocation; missing optional fields are not invented by the runner. */
export type RolloutToolCallType = z.infer<typeof RolloutToolCallSchema>;

/** One normalized provider-observed shell/process command. */
export const RolloutCommandSchema = z.strictObject({
  /** Provider-reported executable and arguments, kept as separate strings. */
  command: z.array(z.string()).min(1),
  /** Observed process status when available; omission is not a success code. */
  exitCode: z.number().int().optional(),
  stdout: z.string().optional(),
  stderr: z.string().optional(),
});
/** Provider-reported command evidence, distinct from evaluator-owned assertions. */
export type RolloutCommandType = z.infer<typeof RolloutCommandSchema>;

/** Normalized evidence returned by a provider-specific target adapter. */
export const RolloutResponseSchema = z.strictObject({
  schemaVersion: z.literal(1),
  kind: z.literal("rollout"),
  model: z.string().min(1),
  modelVersion: z.string().default("unreported"),
  adapterVersion: z.string().min(1),
  output: z.string(),
  /** Reported activations; an empty list means none were reported. */
  activatedSkills: z.array(SkillIdSchema).default([]),
  /** Reported skill/reference paths, checked against the installed tree later. */
  referencesRead: z.array(z.string()).default([]),
  messages: z.array(RolloutMessageSchema).default([]),
  toolCalls: z.array(RolloutToolCallSchema).default([]),
  commands: z.array(RolloutCommandSchema).default([]),
  /** Target usage when reported; omitted telemetry is not zero usage. */
  inputTokens: z.number().int().nonnegative().optional(),
  /** Target output usage when reported, independent of any judge call. */
  outputTokens: z.number().int().nonnegative().optional(),
  /** A declared provider failure invalidates the run even when output exists. */
  error: z.string().optional(),
});
/** Parsed target response; the runner still checks telemetry and artifact integrity. */
export type RolloutResponseType = z.infer<typeof RolloutResponseSchema>;

/** One qualitative criterion exposed only to the judge adapter. */
export const JudgeCriterionSchema = z.strictObject({
  /** Stable zero-based index matching the source evaluation rubric. */
  index: z.number().int().nonnegative(),
  /** Human-readable criterion the judge must evaluate independently. */
  criterion: z.string().min(1),
});
/** One source rubric criterion with the index needed to align the judge's answer. */
export type JudgeCriterionType = z.infer<typeof JudgeCriterionSchema>;

/** Bounded fixture bytes retained with the complete original-byte identity. */
export const ArtifactContentSchema = z.strictObject({
  digest: z.string().regex(/^[a-f0-9]{64}$/),
  text: z.string().max(16_384).optional(),
  omitted: z.enum(["binary-or-large", "budget"]).optional(),
  truncated: z.boolean(),
}).superRefine((value, context) => {
  if (
    (value.text === undefined) === (value.omitted === undefined) ||
    (value.omitted !== undefined && value.truncated)
  ) {
    context.addIssue({
      code: "custom",
      message:
        "Provide text or an explicit omission; omitted text cannot be truncated",
    });
  }
});

/** Fixture-relative change observed independently of provider tool telemetry. */
export const ArtifactFileSchema = z.strictObject({
  path: z.string().min(1).refine(
    (path) =>
      !path.startsWith("/") && !path.includes("\\") && !/^[a-z]:/i.test(path) &&
      !path.split("/").some((part) => part === "." || part === ".."),
    "Artifact paths must remain fixture-relative",
  ),
  before: ArtifactContentSchema.optional(),
  after: ArtifactContentSchema.optional(),
}).refine(
  (value) => value.before !== undefined || value.after !== undefined,
  "A changed file must have before or after evidence",
);

/** Source evidence owned by the harness; omitted data never implies verification. */
export const ArtifactEvidenceSchema = z.strictObject({
  schemaVersion: z.literal(1),
  files: z.array(ArtifactFileSchema).max(100),
  omittedFiles: z.number().int().nonnegative(),
}).superRefine((value, context) => {
  if (
    new Set(value.files.map((file) => file.path)).size !== value.files.length
  ) {
    context.addIssue({
      code: "custom",
      message: "Artifact paths must be unique",
    });
  }
});
/** Bounded fixture changes that the judge can inspect without filesystem access. */
export type ArtifactEvidenceType = z.infer<typeof ArtifactEvidenceSchema>;

/** Deterministic target evidence supplied after repository secret redaction. */
export const JudgeEvidenceSchema = z.strictObject({
  /** Final target-model answer after repository secret redaction. */
  output: z.string(),
  /** Skills the provider reported as actually activated. */
  activatedSkills: z.array(SkillIdSchema),
  /** Skill references the provider reported as actually read. */
  referencesRead: z.array(z.string()),
  /** Provider-observed model messages retained for trajectory review. */
  messages: z.array(RolloutMessageSchema),
  /** Provider-observed tool calls retained for trajectory review. */
  toolCalls: z.array(RolloutToolCallSchema),
  /** Provider-observed commands retained for verification review. */
  commands: z.array(RolloutCommandSchema),
  /** Sorted fixture-relative paths changed by the target rollout. */
  changedFiles: z.array(z.string()),
  /** Harness-captured changed sources; absent only in pre-capture evidence. */
  artifacts: ArtifactEvidenceSchema.optional(),
  /** Deterministic assertion outcomes computed before judging starts. */
  assertionResults: z.array(AssertionResultSchema),
});
/** Parsed, redacted evidence supplied to the judge after deterministic checks. */
export type JudgeEvidenceType = z.infer<typeof JudgeEvidenceSchema>;

/**
 * Request passed to a qualitative judge after deterministic target checks.
 *
 * The request has no fixture-working-directory or skill-installation fields.
 * Observed text can contain paths; adapters must deny access to those locations.
 * It carries redacted evidence, without provider credentials or source answer keys.
 */
export const JudgeRequestSchema = z.strictObject({
  schemaVersion: z.literal(1),
  kind: z.literal("judge"),
  runId: z.string().min(1),
  caseId: z.string().min(1),
  prompt: z.string().min(8),
  criteria: z.array(JudgeCriterionSchema).min(1),
  evidence: JudgeEvidenceSchema,
  seed: z.number().int(),
  repetition: z.number().int().nonnegative(),
});
/** Judge-adapter input with source criteria and redacted target evidence. */
export type JudgeRequestType = z.infer<typeof JudgeRequestSchema>;

/** Normalized qualitative result returned by one provider-specific judge. */
export const JudgeResponseSchema = z.strictObject({
  schemaVersion: z.literal(1),
  kind: z.literal("judge"),
  model: z.string().min(1),
  modelVersion: z.string().default("unreported"),
  adapterVersion: z.string().min(1),
  /** Unique rubric indexes; the judge caller separately verifies full coverage. */
  results: z.array(RubricResultSchema).min(1),
  inputTokens: z.number().int().nonnegative().optional(),
  outputTokens: z.number().int().nonnegative().optional(),
  error: z.string().optional(),
}).superRefine((value, context) => {
  const seen = new Set<number>();
  for (const result of value.results) {
    if (seen.has(result.index)) {
      context.addIssue({
        code: "custom",
        message: `Duplicate rubric result index ${result.index}`,
        path: ["results"],
      });
    }
    seen.add(result.index);
  }
});
/** Parsed judge response whose completeness is checked against the requested rubric. */
export type JudgeResponseType = z.infer<typeof JudgeResponseSchema>;
