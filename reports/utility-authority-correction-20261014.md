# Current utility authority and portable guidance

Implemented the user-directed authority change: `okikio/utils` is the forward
utility source. Its generic implementations live under `packages/*`; focused
`@okikio/*` exports and matching installation-facade entries own the current API.
Core utilities and application archives are context for explicitly scoped work.

The compact baseline, standards, canonical application/engineering/library/
naming guides, API composition, utility package map, query and workflow guidance
now use that model. They no longer treat an application's folder names,
database schema, database barrel, migration runner, pool settings, cursor expiry
status or incomplete SQL workflow adapter as universal requirements or current
utility behavior. Current compiled input rejection is 400; Hono's example 422
is not imposed on it. PostgreSQL can accept a supported non-partial unique index
as a referenced key; blanket rejection was corrected against the official
[CREATE TABLE contract](https://www.postgresql.org/docs/18/sql-createtable.html).

Preserved mental models distinguish ordinary values from local control and
recorded replay; definitions from exact bindings, compilation and live hosts;
query checking from authorized backend execution; response headers from body
completion; and memory replay from crash recovery or atomic external effects.
Current public source snapshots let evaluators inspect contracts independently.

[Implementation plan](utility-authority-plan-20261014.md) separates behavioral
changes from source freshness. New source artifacts and digests are registered;
legacy source IDs remain as historical provenance. Archive citations and dated
UI/site casebooks are retained where they explain a scoped example, not promoted
to current upstream verification. Neither utility checkout nor the combined
notes directory was an edit target.

Validation passed: corpus (14 skills, 174 resources, 816 cases), all 130 local
source digests, nine canonical guides and 26 byte-identical portable copies,
15 harness suites/61 steps, both changed skill entrypoint validators, exact
140-path immutable export, fixture/source digest parity, and git diff whitespace
checks. All 59 frozen case objects are unchanged. Fifteen new non-frozen cases
provide train, seen and held-out scenarios. The five fresh held-out cases were
locked before any dispatch and are excluded from tuning.

The user approved the private payload and both OpenAI model destinations. All
30 target/judge pairs completed on the five locked non-frozen questions with
`gpt-6.1-sol` and `gpt-6-astra`. The correctly paired aggregate gate **rejected**
the candidate: 3/15 complete application passes versus 4/15 for the control.
Candidate skill composition was exact in 14/15 runs; `deno-software` was omitted
once. Candidate application criteria passed 43/60 versus 44/60 for the control.

The [behavioral evidence and limits](behavioral/utility-authority-20261014-v3/README.md)
include every result, observed answer, model/skill identity and the paired gate.
They explain why the 94.0% mean authored score is insufficient: each variant
also contains 225 passing file-immutability assertions. System-Python reader
warnings and a missing SPARQL allowlist entry limit interpretation; scores and
locked inputs were preserved. These review cases cannot certify runtime
integration, a real database, publication, or deployment. No promotion ran.

The earlier v2 startup failed before any model call because its fixture
identifier was repository-relative. The [audited v3 correction](behavioral/utility-authority-20261014-v3/fixture-path-audit.json)
changed only that path metadata; questions, rubrics, skill revisions and source
bytes stayed identical. Corpus validation and export now reject missing or
non-directory fixtures before dispatch. Earlier reports remain preserved.
