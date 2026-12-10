import { z } from "zod";
import {
  DocumentPathSchema,
  InstalledReferenceSchema,
  SkillIdSchema,
} from "./paths.ts";

export { SkillIdSchema } from "./paths.ts";
/** Route a case to one skill or to an explicitly composed set of skills. */
export const EvalTargetSchema = z.union([
  SkillIdSchema,
  z.literal("composition"),
]);
/** Classify the task; oracleStrength separately describes its acceptance evidence. */
export const EvalKindSchema = z.enum([
  "routing",
  "knowledge",
  "trajectory",
  "artifact",
  "composition",
  "safety",
]);
/** Partition cases for optimization, held-out evaluation and frozen release checks. */
export const EvalSplitSchema = z.enum([
  "train",
  "valid-seen",
  "valid-unseen",
  "transfer",
  "adversarial",
  "test-frozen",
]);
/** Declare the oracle contract whose fixture and rubric prerequisites are checked. */
export const OracleStrengthSchema = z.enum([
  "routing-smoke",
  "deterministic-output",
  "fixture-behavior",
  "trajectory-rubric",
  "mixed",
]);
/** Label the source's evidence status without treating the label as proof. */
export const EvidenceStatusSchema = z.enum([
  "normative",
  "observed-source",
  "executable",
  "experimental",
  "counterexample",
  "inferred",
  "unresolved",
]);

/** Register one evidence artifact and the claim locations that cases can cite. */
export const SourceRecordSchema = z.strictObject({
  /** Stable identifier used by capability and case source references. */
  id: z.string().regex(/^[a-z0-9][a-z0-9-]*$/),
  /** Recorded source artifact name or locator, not a claim that it is available. */
  artifact: z.string(),
  kind: z.enum(["guidebook", "handoff", "codebase", "official-docs", "memory"]),
  status: EvidenceStatusSchema,
  /** What this source supports in the guidance and evaluation contract. */
  role: z.string(),
  /** Recorded review date; it does not establish automatic ongoing freshness. */
  verifiedDate: z.iso.date(),
  /** Optional exact artifact digest; omitted hashes provide no byte identity. */
  sha256: z.string().regex(/^[a-f0-9]{64}$/).optional(),
  /** Source-specific locations admitted in sourceId:claimPath references. */
  claimPaths: z.array(z.string()).default([]),
  /** Existing source ID for recognized duplicate evidence, not a newer authority. */
  duplicateOf: z.string().optional(),
  notes: z.string().optional(),
});
/** Versioned evidence inventory; collection validation checks its cross-references. */
export const SourceRegistrySchema = z.strictObject({
  schemaVersion: z.literal(1),
  sources: z.array(SourceRecordSchema),
});

/** Connect one operational owner to its evidence, decisions and evaluation cases. */
export const CapabilityRecordSchema = z.strictObject({
  id: z.string().regex(/^[a-z0-9][a-z0-9-]*$/),
  skill: SkillIdSchema,
  /** Skill-relative operational document, including generated shared-doc routes. */
  reference: DocumentPathSchema,
  capability: z.string().min(8),
  ownership: z.string().min(8),
  status: EvidenceStatusSchema,
  /** Registered source IDs or admitted claim fragments supporting this capability. */
  sourceIds: z.array(z.string()).min(1),
  /** Cases that exercise this owner; registration alone is not a passing result. */
  evalIds: z.array(z.string()).min(1),
  /** Concrete questions a user should be able to resolve through this capability. */
  decisionQuestions: z.array(z.string().min(8)).min(1),
  /** Observable mistakes that distinguish inadequate behavior from success. */
  failureSignatures: z.array(z.string().min(8)).min(1),
  /** Deliberate limits that keep neighboring capabilities with their owners. */
  exclusions: z.array(z.string().min(8)).min(1),
  /** Required verification evidence, not a record that those checks have run. */
  verification: z.array(z.string().min(8)).min(1),
});
/** Versioned capability map used to validate ownership and evaluation coverage. */
export const CapabilityRegistrySchema = z.strictObject({
  schemaVersion: z.literal(1),
  capabilities: z.array(CapabilityRecordSchema).min(1),
});
/** Parsed owner/evidence/case binding used by validation and case selection. */
export type CapabilityRecordType = z.infer<typeof CapabilityRecordSchema>;

/** Deterministic checks over target text, fixture state or bounded commands. */
export const AssertionSchema = z.discriminatedUnion("kind", [
  z.strictObject({
    kind: z.literal("contains"),
    value: z.string(),
    caseSensitive: z.boolean().default(false),
  }),
  z.strictObject({
    kind: z.literal("not-contains"),
    value: z.string(),
    caseSensitive: z.boolean().default(false),
  }),
  z.strictObject({
    kind: z.literal("regex"),
    value: z.string(),
    flags: z.string().default("i"),
  }),
  z.strictObject({ kind: z.literal("file-exists"), value: z.string() }),
  z.strictObject({ kind: z.literal("file-not-exists"), value: z.string() }),
  z.strictObject({
    kind: z.literal("file-unchanged"),
    value: z.string(),
  }),
  z.strictObject({
    kind: z.literal("file-changed"),
    value: z.string(),
  }),
  z.strictObject({
    kind: z.literal("command"),
    /** Executable and argument vector; the evaluator does not invent shell syntax. */
    command: z.array(z.string()).min(1),
    expectedExitCode: z.number().int().default(0),
    stdout: z.string().optional(),
    stderr: z.string().optional(),
    /** Command deadline in milliseconds; defaults to two minutes, at most five. */
    timeoutMs: z.number().int().positive().max(300_000).default(120_000),
  }),
]);

/** Only fixture state or command checks satisfy an executable-oracle requirement. */
const executableAssertionKinds = new Set([
  "file-exists",
  "file-not-exists",
  "file-unchanged",
  "file-changed",
  "command",
]);

/**
 * Explicit ownership migration for a preserved case, independent of its ID.
 * Version 1 changes an owner name only; it cannot override prompts or criteria.
 */
export const CaseInterpretationSchema = z.strictObject({
  schemaVersion: z.literal(1),
  kind: z.literal("skill-owner-migration"),
  legacyOwner: SkillIdSchema,
  currentOwner: SkillIdSchema,
}).refine((value) => value.legacyOwner !== value.currentOwner, {
  message: "An owner migration must name different legacy and current owners",
  path: ["currentOwner"],
});

/** Versioned ownership context retained with the original case evidence. */
export type CaseInterpretationType = z.infer<typeof CaseInterpretationSchema>;

/**
 * Keep a case's prompt, routing expectations and acceptance contract together.
 * Cross-field checks enforce the prerequisites of its declared oracle strength;
 * executing the case and establishing actual quality remain separate steps.
 */
export const EvalCaseSchema = z.strictObject({
  id: z.string().regex(/^[a-z0-9][a-z0-9-]+$/),
  title: z.string().min(3),
  skill: EvalTargetSchema,
  kind: EvalKindSchema,
  split: EvalSplitSchema,
  prompt: z.string().min(8),
  /** Explicit owner migration that retains the original prompt as source evidence. */
  interpretation: CaseInterpretationSchema.optional(),
  /** Optional source fixture selected for an isolated target-work directory. */
  fixture: z.string().optional(),
  expectedSkills: z.array(SkillIdSchema).default([]),
  forbiddenSkills: z.array(SkillIdSchema).default([]),
  /** Installed skill/reference identities expected to be read for this case. */
  requiredReferences: z.array(InstalledReferenceSchema).default([]),
  /** Optional, task-relevant reads. These do not earn recall credit. */
  allowedReferences: z.array(InstalledReferenceSchema).default([]),
  forbiddenReferences: z.array(InstalledReferenceSchema).default([]),
  /** Evaluator-owned deterministic checks, withheld from the target request. */
  assertions: z.array(AssertionSchema).min(1),
  /** Qualitative criteria sent to the judge, never included in the target request. */
  rubric: z.array(z.string()).default([]),
  oracleStrength: OracleStrengthSchema.default("routing-smoke"),
  sourceIds: z.array(z.string()).default([]),
  evidenceStatus: EvidenceStatusSchema.default("unresolved"),
  /** Case labels used for aggregate families such as Markdown or verification. */
  tags: z.array(z.string()).min(1),
  /** Why this case distinguishes the intended behavior from plausible mistakes. */
  rationale: z.string().min(8),
}).superRefine((value, context) => {
  const expected = new Set(value.expectedSkills);
  if (value.interpretation) {
    const { legacyOwner, currentOwner } = value.interpretation;
    if (!expected.has(currentOwner)) {
      context.addIssue({
        code: "custom",
        message: "The current interpretation owner must be positively expected",
        path: ["interpretation", "currentOwner"],
      });
    }
    const routedOwners = new Set([
      ...(value.skill === "composition" ? [] : [value.skill]),
      ...value.expectedSkills,
      ...value.forbiddenSkills,
      ...value.requiredReferences.map((reference) => reference.split("/")[0]),
      ...value.allowedReferences.map((reference) => reference.split("/")[0]),
      ...value.forbiddenReferences.map((reference) => reference.split("/")[0]),
    ]);
    if (routedOwners.has(legacyOwner)) {
      context.addIssue({
        code: "custom",
        message:
          "The legacy interpretation owner must not remain in routing expectations",
        path: ["interpretation", "legacyOwner"],
      });
    }
  }
  for (const skill of value.forbiddenSkills) {
    if (expected.has(skill)) {
      context.addIssue({
        code: "custom",
        message: `Skill ${skill} cannot be both expected and forbidden`,
        path: ["forbiddenSkills"],
      });
    }
  }
  const required = new Set(value.requiredReferences);
  const allowed = new Set(value.allowedReferences);
  for (const path of value.forbiddenReferences) {
    if (required.has(path) || allowed.has(path)) {
      context.addIssue({
        code: "custom",
        message: `Reference ${path} cannot be both permitted and forbidden`,
        path: ["forbiddenReferences"],
      });
    }
  }
  for (const path of allowed) {
    if (required.has(path)) {
      context.addIssue({
        code: "custom",
        message: `Reference ${path} cannot be both required and optional`,
        path: ["allowedReferences"],
      });
    }
  }
  if (value.oracleStrength === "fixture-behavior" && !value.fixture) {
    context.addIssue({
      code: "custom",
      message: "fixture-behavior cases require a fixture",
      path: ["fixture"],
    });
  }
  if (value.skill === "composition" && value.expectedSkills.length === 0) {
    context.addIssue({
      code: "custom",
      message: "composition cases require explicit expectedSkills",
      path: ["expectedSkills"],
    });
  }
  const hasExecutableAssertion = value.assertions.some((assertion) =>
    executableAssertionKinds.has(assertion.kind)
  );
  if (
    value.oracleStrength === "fixture-behavior" &&
    !hasExecutableAssertion
  ) {
    context.addIssue({
      code: "custom",
      message: "fixture-behavior cases require a command or file assertion",
      path: ["assertions"],
    });
  }
  if (
    value.oracleStrength === "trajectory-rubric" && value.rubric.length === 0
  ) {
    context.addIssue({
      code: "custom",
      message: "trajectory-rubric cases require at least one rubric criterion",
      path: ["rubric"],
    });
  }
  if (
    value.oracleStrength === "mixed" &&
    (!hasExecutableAssertion || value.rubric.length === 0)
  ) {
    context.addIssue({
      code: "custom",
      message: "mixed cases require both an executable assertion and a rubric",
      path: ["oracleStrength"],
    });
  }
});
/** Validated case definition; validation does not imply an executed or passing run. */
export type EvalCaseType = z.infer<typeof EvalCaseSchema>;
/** One parsed deterministic acceptance check, including its applied defaults. */
export type AssertionType = z.infer<typeof AssertionSchema>;

/** Versioned, nonempty source case collection consumed by validation and export. */
export const EvalCaseFileSchema = z.strictObject({
  schemaVersion: z.literal(2),
  cases: z.array(EvalCaseSchema).min(1),
});
