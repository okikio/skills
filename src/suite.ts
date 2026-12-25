import { z } from "zod";
import { SkillIdSchema } from "./corpus.ts";

/** Case ids also name result directories. Only one portable component is valid. */
const CaseIdSchema = z.string().regex(/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/);

/** Exact focused case/run matrix; every exported case is included in its report. */
export const BehavioralSuiteSchema = z.strictObject({
  schemaVersion: z.literal(1),
  id: z.string().regex(/^[a-z0-9][a-z0-9-]*$/),
  targetSkill: SkillIdSchema,
  companions: z.array(SkillIdSchema),
  evaluateCases: z.array(CaseIdSchema).min(1),
  releaseCases: z.array(CaseIdSchema),
  seeds: z.array(z.number().int()).min(3),
}).superRefine((value, context) => {
  for (
    const key of [
      "companions",
      "evaluateCases",
      "releaseCases",
      "seeds",
    ] as const
  ) {
    if (new Set<string | number>(value[key]).size !== value[key].length) {
      context.addIssue({
        code: "custom",
        message: `${key} must be unique`,
        path: [key],
      });
    }
  }
  if (value.companions.includes(value.targetSkill)) {
    context.addIssue({
      code: "custom",
      message: "Target cannot be a companion",
      path: ["companions"],
    });
  }
  if (value.evaluateCases.some((id) => value.releaseCases.includes(id))) {
    context.addIssue({
      code: "custom",
      message: "Frozen and evaluate cases must be disjoint",
      path: ["releaseCases"],
    });
  }
});
/** Validated target, companion, case and repetition selections for a paired run. */
export type BehavioralSuiteType = z.infer<typeof BehavioralSuiteSchema>;
