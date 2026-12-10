import { z } from "zod";
import { SkillIdSchema } from "./corpus.ts";
import { ModelHostSchema } from "./model.ts";

/** Deterministic outcome produced by one repository-owned assertion. */
export const AssertionResultSchema = z.strictObject({
  /** Stable assertion label used in traces and human review. */
  label: z.string(),
  /** Whether the deterministic acceptance check succeeded. */
  passed: z.boolean(),
  /** Optional concrete observation explaining the result. */
  evidence: z.string().optional(),
});
/** Parsed deterministic result retained for traces and later judge evidence. */
export type AssertionResultType = z.infer<typeof AssertionResultSchema>;

/** One qualitative judge decision tied to a source rubric index. */
export const RubricResultSchema = z.strictObject({
  /** Stable zero-based rubric index from the source evaluation case. */
  index: z.number().int().nonnegative(),
  /** Whether the supplied target evidence satisfies this criterion. */
  passed: z.boolean(),
  /** Concrete explanation supporting the judge decision. */
  evidence: z.string().min(1),
});
/** Parsed judge decision; its index links the evidence to the source criterion. */
export type RubricResultType = z.infer<typeof RubricResultSchema>;

/**
 * Normalized result for one target rollout and its optional qualitative judge.
 *
 * Target and judge identity/cost remain separate. This prevents judging work
 * from being confused with target-model latency or token use and lets aggregate
 * gates prove that baseline and candidate runs used the same grader.
 */
export const EvalResultSchema = z.strictObject({
  schemaVersion: z.literal(2),
  runId: z.string(),
  caseId: z.string(),
  /** SHA-256 of this exact exported case, including its evaluation contract. */
  caseDigest: z.string().regex(/^[a-f0-9]{64}$/),
  /** Digest of the exported case-id/digest set used by the workspace. */
  corpusDigest: z.string().regex(/^[a-f0-9]{64}$/),
  modelId: z.string(),
  host: ModelHostSchema,
  model: z.string(),
  modelVersion: z.string().default("unreported"),
  adapterVersion: z.string(),
  judgeModelId: z.string().optional(),
  judgeHost: ModelHostSchema.optional(),
  judgeModel: z.string().optional(),
  judgeModelVersion: z.string().optional(),
  judgeAdapterVersion: z.string().optional(),
  /** Judge-adapter invocation time in milliseconds; absent when not reported. */
  judgeDurationMs: z.number().nonnegative().optional(),
  variantId: z.string(),
  targetSkill: SkillIdSchema.optional(),
  installedSkills: z.array(SkillIdSchema),
  activatedSkills: z.array(SkillIdSchema),
  /** Exact installed tree digests, distinct from provider-reported activation. */
  skillRevisions: z.record(
    SkillIdSchema,
    z.string().regex(/^[a-f0-9]{64}$/),
  ),
  seed: z.number().int(),
  repetition: z.number().int().nonnegative(),
  /** True only when required checks pass and no run-integrity error remains. */
  passed: z.boolean(),
  /** Fraction of scored checks passed; this does not override an invalid run. */
  score: z.number().min(0).max(1),
  /** Target-adapter invocation time in milliseconds, excluding the judge call. */
  durationMs: z.number().nonnegative(),
  /** Final target-answer string length in UTF-16 code units. */
  outputCharacters: z.number().int().nonnegative(),
  /** Provider-reported target usage; omitted telemetry is not a zero measurement. */
  inputTokens: z.number().int().nonnegative().optional(),
  outputTokens: z.number().int().nonnegative().optional(),
  judgeInputTokens: z.number().int().nonnegative().optional(),
  judgeOutputTokens: z.number().int().nonnegative().optional(),
  toolCalls: z.number().int().nonnegative(),
  commands: z.number().int().nonnegative(),
  /** Provider-reported reference paths checked against the installed skill tree. */
  referencesRead: z.array(z.string()),
  /** Fixture-relative paths whose before/after content or presence differs. */
  changedFiles: z.array(z.string()),
  addedLines: z.number().int().nonnegative(),
  deletedLines: z.number().int().nonnegative(),
  /** Fixture tree identities surrounding the target work, when available. */
  fixtureDigestBefore: z.string().optional(),
  fixtureDigestAfter: z.string().optional(),
  assertionResults: z.array(AssertionResultSchema),
  rubricResults: z.array(RubricResultSchema).default([]),
  /** A provider, judge or integrity failure invalidates an otherwise high score. */
  error: z.string().optional(),
}).superRefine((value, context) => {
  const judgeConfigured = value.judgeModelId !== undefined;
  if (
    judgeConfigured &&
    (value.judgeHost === undefined || value.judgeAdapterVersion === undefined)
  ) {
    context.addIssue({
      code: "custom",
      message:
        "configured judge results require judgeHost and judgeAdapterVersion",
      path: ["judgeModelId"],
    });
  }
  if (
    !judgeConfigured && [
      value.judgeHost,
      value.judgeModel,
      value.judgeModelVersion,
      value.judgeAdapterVersion,
      value.judgeDurationMs,
      value.judgeInputTokens,
      value.judgeOutputTokens,
    ].some((item) => item !== undefined)
  ) {
    context.addIssue({
      code: "custom",
      message: "judge telemetry requires judgeModelId",
      path: ["judgeModelId"],
    });
  }
});
/** Validated rollout evidence consumed by aggregate reporting and paired gates. */
export type EvalResultType = z.infer<typeof EvalResultSchema>;
