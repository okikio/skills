# Utility authority v2 startup failure

The user explicitly approved the payload and both OpenAI model destinations on
2026-10-14. Dispatch startup then failed before any target/judge adapter call:
the fixture identifier incorrectly included its `evals/fixtures/` parent.

No model result exists for this workspace. Preserve it as startup evidence.
The corrected v3 export has identical skills, prompts, rubrics, assertions and
source snapshot bytes; only fixture-path metadata changes. See
[the correction audit](../utility-authority-20261014-v3/fixture-path-audit.json).
The approved payload and destination scope are unchanged.
