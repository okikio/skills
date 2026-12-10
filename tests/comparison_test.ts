import { expect } from "@std/expect";
import { describe, it } from "node:test";
import { compareGuidance } from "../src/comparison.ts";
import catalog from "../evals/comparison.json" with { type: "json" };

/** Synthetic observations exercise the arithmetic without representing a rollout. */
function observation(id: number) {
  return {
    evidence: id.toString(16).padStart(64, "0"),
    accepted: true,
    claimed: true,
    regression: false,
    compliant: true,
    maintainable: null,
    reused: null,
    discovered: null,
    nativeStack: null,
    extraImplementations: null,
    extraReads: null,
    redundantOperations: 0,
    interruptions: 0,
    durationMs: 100,
    firstActionMs: 10,
    tokens: 1000,
    modelUsd: 1,
    ciUsd: 0.25,
  };
}

/** Use independent evidence IDs for each arm of the same starting fixture. */
function trial(repetition: number) {
  return {
    scenario: "workspace-import",
    inputs: "a".repeat(64),
    repetition,
    native: observation(3 * repetition),
    existing: observation(3 * repetition + 1),
    candidate: observation(3 * repetition + 2),
  };
}

const inputs = {
  schemaVersion: 1,
  environment: "b".repeat(64),
  existing: "c".repeat(40),
  candidate: "d".repeat(40),
};
describe("matched guidance observations", () => {
  it("requires a valid arm for each scenario and repetition", () => {
    const trials = Object.keys(catalog.scenarios).map((scenario, i) => ({
      ...trial(i),
      scenario,
    }));
    expect(trials.length).toBeGreaterThanOrEqual(15);
    expect(compareGuidance({ ...inputs, trials }).results.map((r) => r.passed))
      .toEqual(Array(3).fill(trials.length));
    for (
      const change of [{ native: null }, { scenario: "unknown" }, {
        candidate: { ...observation(5), firstActionMs: 101 },
      }]
    ) {
      expect(() =>
        compareGuidance({ ...inputs, trials: [{ ...trial(1), ...change }] })
      ).toThrow();
    }
  });
  it("rejects duplicate trials, identical revisions and repeated evidence", () => {
    expect(() =>
      compareGuidance({
        ...inputs,
        trials: [trial(1), { ...trial(2), repetition: 1 }],
      })
    ).toThrow();
    expect(() =>
      compareGuidance({
        ...inputs,
        candidate: inputs.existing,
        trials: [trial(1)],
      })
    ).toThrow();
    expect(() =>
      compareGuidance({
        ...inputs,
        trials: [{ ...trial(1), existing: trial(1).native }],
      })
    ).toThrow();
  });
  it("counts failed attempts and separates missing telemetry from zero", () => {
    const first = trial(1);
    first.native.accepted = false;
    first.existing.regression = true;
    first.candidate.compliant = false;
    const second = trial(2);
    second.native.accepted = false;
    second.native.claimed = false;
    const [native, existing, candidate] = compareGuidance({
      ...inputs,
      trials: [first, {
        ...second,
        existing: { ...second.existing, ciUsd: null },
      }],
    }).results;
    expect(native).toMatchObject({
      passed: 0,
      falseCompletions: 1,
      costPerSuccessUsd: null,
    });
    expect(existing).toMatchObject({
      passed: 1,
      falseCompletions: 1,
      costPerSuccessUsd: null,
    });
    expect(candidate).toMatchObject({
      passed: 1,
      falseCompletions: 1,
      costPerSuccessUsd: 2.5,
    });
    expect(candidate.measurements.reused).toEqual({ samples: 0, mean: null });
    expect(candidate.measurements.interruptions).toEqual({
      samples: 2,
      mean: 0,
    });
  });
});
