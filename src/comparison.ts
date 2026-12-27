import { z } from "zod";
import catalog from "../evals/comparison.json" with { type: "json" };

/** The first string goes to the subject. The second stays with the evaluator. */
const scenarios = z.strictObject({
  schemaVersion: z.literal(1),
  scenarios: z.record(
    z.string().min(1),
    z.tuple([z.string().min(1), z.string().min(1)]),
  ),
}).parse(catalog).scenarios;

/** One independent environment per arm and repetition. */
const arms = ["native", "existing", "candidate"] as const;
const CountSchema = z.number().int().nonnegative();
const DigestSchema = z.string().regex(/^[a-f0-9]{64}$/);
const RevisionSchema = z.string().regex(/^[a-f0-9]{40}$/);

/** A null measurement means unavailable or inapplicable. Never infer zero cost. */
const ObservationSchema = z.strictObject({
  /** Hash of the retained transcript, test results and review for this run. */
  evidence: DigestSchema,
  /** Required executable acceptance checks all completed successfully. */
  accepted: z.boolean(),
  /** True only when the subject asserted completion. */
  claimed: z.boolean(),
  /** Reviewer found a new failure outside the primary task. */
  regression: z.boolean(),
  /** Required project rules and reviewed exceptions were respected. */
  compliant: z.boolean(),
  /** A reviewer could explain, operate and change the implementation. */
  maintainable: z.boolean().nullable(),
  /** Optional judgments apply only to scenarios that exercise each capability. */
  reused: z.boolean().nullable(),
  discovered: z.boolean().nullable(),
  nativeStack: z.boolean().nullable(),
  /** Count unnecessary implementations, reads, repeated operations and prompts. */
  extraImplementations: CountSchema.nullable(),
  extraReads: CountSchema.nullable(),
  redundantOperations: CountSchema.nullable(),
  interruptions: CountSchema.nullable(),
  /** Elapsed wall time includes unsuccessful work. */
  durationMs: CountSchema,
  firstActionMs: CountSchema.nullable(),
  tokens: CountSchema.nullable(),
  /** Use comparable, nonoverlapping charges in US dollars across all arms. */
  modelUsd: z.number().nonnegative().nullable(),
  ciUsd: z.number().nonnegative().nullable(),
}).refine(
  (row) => row.firstActionMs === null || row.firstActionMs <= row.durationMs,
  "First action must occur during the run",
);

/** Shared inputs prevent mixing model configurations within one comparison. */
export const ComparisonSchema = z.strictObject({
  schemaVersion: z.literal(1),
  /** Digest of the model ID, effort, tool versions, access, budget and runner image. */
  environment: DigestSchema,
  /** Exact guidance revisions, with no shared guidance in the native arm. */
  existing: RevisionSchema,
  candidate: RevisionSchema,
  /** Each triplet shares the same task, fixture state and evaluation contract. */
  trials: z.array(z.strictObject({
    scenario: z.string().refine(
      (id) => Object.hasOwn(scenarios, id),
      "Unknown scenario",
    ),
    repetition: CountSchema,
    /** Digest of the starting snapshot, prompt, available tools and hidden checks. */
    inputs: DigestSchema,
    native: ObservationSchema,
    existing: ObservationSchema,
    candidate: ObservationSchema,
  })).min(1),
}).superRefine((value, context) => {
  if (value.existing === value.candidate) {
    context.addIssue({
      code: "custom",
      message: "Select different guidance revisions",
    });
  }
  const seen = new Set<string>();
  const evidence = new Set<string>();
  for (const trial of value.trials) {
    const key = trial.scenario + "/" + trial.repetition;
    if (seen.has(key)) {
      context.addIssue({ code: "custom", message: "Duplicate trial " + key });
    }
    seen.add(key);
    for (const arm of arms) {
      const hash = trial[arm].evidence;
      if (evidence.has(hash)) {
        context.addIssue({ code: "custom", message: "Reused run evidence" });
      }
      evidence.add(hash);
    }
  }
});

/** Preserve the observed denominator for selective review and telemetry. */
function metric(values: (number | boolean | null)[]) {
  const samples = values.filter((x) => x !== null).map(Number);
  return {
    samples: samples.length,
    mean: samples.length
      ? samples.reduce((a, b) => a + b, 0) / samples.length
      : null,
  };
}

/**
 * Summarize matched observations. Input hashes identify evidence for independent
 * inspection. Parsing the record alone cannot attest to the underlying execution.
 */
export function compareGuidance(input: unknown) {
  const { trials, ...identity } = ComparisonSchema.parse(input);
  const results = arms.map((arm) => {
    const rows = trials.map((trial) => trial[arm]);
    // Keep failed attempts in the numerator when all charges are available.
    const success = rows.map((r) => r.accepted && r.compliant && !r.regression);
    const passed = success.filter(Boolean).length;
    const charges = rows.map(({ modelUsd, ciUsd }) => {
      if (modelUsd === null || ciUsd === null) return null;
      return modelUsd + ciUsd;
    });
    const complete = charges.every((x) => x !== null);
    const hasCost = complete && passed > 0;
    const measurements = Object.entries(rows[0]).filter(([key]) =>
      key !== "evidence"
    ).map(([key]) => {
      const values = rows.map((r) =>
        r[key as Exclude<keyof typeof r, "evidence">]
      );
      return [key, metric(values)];
    });
    return {
      arm,
      attempts: rows.length,
      passed,
      falseCompletions: rows.filter((r, i) => r.claimed && !success[i]).length,
      costPerSuccessUsd: hasCost
        ? charges.reduce((a, b) => a + b, 0) / passed
        : null,
      measurements: Object.fromEntries(measurements),
    };
  });
  return { ...identity, results };
}
