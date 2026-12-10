# Readability and ownership: installation and behavior evidence

Date: 2026-10-25

## What the rule changes

A technically working result is incomplete if its intended reader cannot
understand, maintain, and share it without the conversation. The starting check
establishes the reader, their task, the factual sources, and usable acceptance
criteria. The finishing check inspects the actual artifact's terminology,
explanation order, steps, ownership, failure recovery, and evidence limits.
Substantial work connects customer purpose, user actions and visible results,
and system responsibilities. Small tasks retain a brief internal review.

The canonical [standard](../guides/readability-and-ownership.md) explains these
checks. The delivery skill now puts the compact requirements at its opening,
routes substantial handoffs to the full guide, and repeats the checks at the
planning and completion stages. Its base and standards references carry the
same requirement. The engineering guide distributes it to CLI, library and
interface work through its existing portable copies.

## Sources and installed locations

The user-supplied checkout at `/Users/okikio/Other/Code/okikio-skills` is the
canonical library for this change. The linked ChatGPT conversation was read;
its separate downloadable checkpoint was not retrieved. No claim of byte
identity with that checkpoint is made.

Library integration includes `AGENTS.md`, `README.md`, `START.md`, canonical
and portable guides, delivery instructions, guide/source/capability registries,
and twelve rubric cases spanning delivery, CLI, library, and interface work.
The cases cover training, seen validation, and transfer or unseen scenarios.
Only the delivery operating-guide scenario ran through the live paired suite.

Core retains its own project instructions and personal Codex instructions retain
the compact standing rule at `/Users/okikio/.codex/AGENTS.md`. Core's
`.agents/skills/` and `.agents/guidance/guides/` are exact snapshots of all 203
canonical skill Markdown/YAML files and all 10 canonical guides. Its
`.agents/START.md` adapts selection-guide links to Core's layout. The guidance
README records how to maintain those snapshots.

The [sync manifest](readability-ownership-20261025/core-sync.json) records all
213 source/target mappings and SHA-256 hashes. Existing unrelated work in both
repositories was retained. This task did not stage or commit changes.

## Technical checks actually run

- `deno task validate`: 14 skills, 175 routed references, 850 evaluation cases,
  201 capabilities, and 228 registered sources validated.
- `deno task guides:sync`: 10 canonical guides and all portable copies matched.
- `deno test --allow-read --allow-write --allow-run --allow-env tests/guides_test.ts tests/skill_reader_test.ts`:
  two tests, seven steps passed, including drift, traversal and symlink rejection.
- Skill creator `quick_validate.py` passed for `deliver-software`, using PyYAML
  installed only into a temporary directory.
- Focused JSON formatting, canonical source hashes for START and both changed
  guides, new entrypoint links, personal/project start/end instructions, and
  source-to-Core byte comparisons passed.
- Library `git diff --check` passed. Core's default whitespace check reports
  existing upstream Markdown hard-break spaces and one extra EOF newline brought
  in by exact synchronization. Its changed instructions pass with only those
  two whitespace categories excluded; canonical prose was not broadly reformatted.

The broader `deno task sources:verify --local` does not pass: twelve registered
Core snapshot hashes differ and two referenced test paths are missing. Those
Core utility sources and snapshot records are outside this change. Matching
hashes for this task's changed sources do not make the broader audit green.

## Fresh Core sessions

Two fresh, ephemeral, read-only native Codex sessions ran from Core with its
normal user configuration. The [saved messages](readability-ownership-20261025/core-probes.json)
include the loaded instruction hashes and usage metadata.

The first explicitly requested an approach, a maintainer handoff and a completion
assessment. Codex named the supplied facts as its source, identified retry and
identity behavior, checked evidence limits, and identified personal and Core
AGENTS instructions. The natural follow-up request did not ask it to recite the
rule; its short CSV-import handoff distinguished complete processing from all
rows succeeding, named importer ownership, explained row correction, retained
the persisted identifier, and stated unrun verification. That natural response
alone does not prove an internal start/end review occurred.

## Live skill evaluation and corrections

Each suite uses the repository's existing target (`gpt-6.1-sol`) and separate
judge (`gpt-6-astra`) with native adapter version 6. One operating-guide scenario
runs three times with the delivery skill and three times without it. The judge
receives the prompt and rubric, but not the skill instructions. Exact-byte read
markers establish which references were actually read. Seeds 11, 23 and 47 label
repetitions; the provider does not report a model version or guarantee seeding.

The first suite failed all three skill-enabled runs: Codex skipped the full
guide, sometimes left terms unexplained or invented access to an attempt
history, and used a coverage claim as its completion review. Subsequent diagnostic
runs improved the artifact but exposed inconsistent starting source statements
and reader-focused completion assessments. These failures remain in the saved
run reports. The skill now requires the full guide for substantial handoffs,
checks operational instructions against their sources, and puts the start/end
requirements before its other routing instructions.

The test's expected-reference list was also corrected to include the application
and documentation references required by the task, instead of requiring a
detailed engineering guide whose rationale was unnecessary. Behavioral rubric
criteria were not relaxed to obtain a pass.

The final opening-placement suite passed all three skill-enabled runs and all
six behavioral rubric criteria in each run. All three read the full guide. The
no-skill baseline passed 0/3. The paired aggregate gate passed.
See the [candidate report](behavioral/readability-ownership-20261025-frontloaded/candidate.json),
[baseline report](behavioral/readability-ownership-20261025-frontloaded/baseline.json),
[gate](behavioral/readability-ownership-20261025-frontloaded/gate.txt), and
[exact target/judge trajectories](runs/readability-ownership-20261025-frontloaded/candidate/).

This is a bounded diagnostic replay of one scenario, not a statistical estimate
or proof of universal compliance. Although the case is named valid-unseen, it
became an observed diagnostic case after its failures informed revisions. The
final replay is not independent held-out generalization evidence. The baseline
omits the skill; it is not an old-skill-versus-new-skill comparison. The other
nine domain cases and two delivery training/seen cases are registered but were
not live-run. These drafting probes do not verify behavior on a coding change,
live deployment, every future task, or human comprehension.


## Maintain and recheck

Edit shared guide prose only in the library's canonical `guides/`; update its
registered source hash, applicable capability mappings and cases when behavior
changes. Run `deno task guides:sync --write` and `deno task validate` upstream.
Sync skill Markdown/YAML and canonical guide bytes into the Core locations
listed above, preserving unrelated local work and Core-specific instructions.
Recheck every mapping in the sync manifest after copying.

Run the focused live test from the library with:

```sh
SKILLOPT_CODEX_BIN=/Applications/ChatGPT.app/Contents/Resources/codex-cli/CodexCLI.app/Contents/MacOS/codex \
  deno task skillopt:behavior --suite evals/behavioral-readability-suite.json \
  --session readability-followup-unique-id --concurrency 2
```

Use a new session identifier; immutable workspaces preserve the exact evaluated
instructions and case matrix. A new machine or Codex home needs its own compact
personal instructions. Local installation does not configure account-wide
ChatGPT behavior or establish compliance in every future session.
