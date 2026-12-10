# Run the focused behavioral benchmark

The runner compares a skill with a baseline that omits that skill. It retains
the same companions, cases and repetition labels for both variants. This
measures the contribution of one target within the installed collection.
A baseline cannot activate an absent target, so read the rubric decisions and
fixture outcomes alongside routing scores.

## Prepare the cases locally

From the checkout root, select a new lowercase session name. The runner saves
the suite, exports the selected cases and checks the workspace digests.
`--prepare-only` stops before calling any model. It does not check account
access, model availability or the native CLI.

```sh
deno task skillopt:behavior --session trial-01 --prepare-only
```

The [default suite](../evals/behavioral-suite.json) covers three held-out tasks
and two frozen tasks. Each of the five cases has three repetitions in each
variant, for 30 target calls and 30 planned judge calls. The baseline omits
`test-code` and keeps six companions. For an evaluation without frozen cases,
use a separate session and add
`--suite evals/behavioral-executable-suite.json` to both commands. That suite
plans 12 target calls and 12 judge calls. The other suites in `evals/` cover
routing, reference reads, pull request context, readability and utility reviews.
Their target skills and companions are defined by each suite file.

## Run the comparison

Use a signed-in Codex CLI with native permission profiles and JSON events. Set
`SKILLOPT_CODEX_BIN` to its absolute path if `codex` is unavailable on PATH.
Check that the configured models are available to your account. The registry
in [models.json](../evals/models.json) enables `codex-target` and
`codex-judge`. The runner uses your existing account and can consume your
provider quota.

```sh
deno task skillopt:behavior --session trial-01 --resume --concurrency 2
```

The concurrency range is 1 to 3, with 2 workers by default. Each worker
dispatches a target and requests a judge only for `mixed` and
`trajectory-rubric` cases. A valid failure contributes to the report.
An infrastructure failure invalidates the comparison. The runner can retry
a failed judge twice using the same target evidence. It retains the prior
trace, result and digest audit on a successful retry. It never retries an
unfavorable valid judgment. If the target itself failed, diagnose the cause
and use a new session after correcting it.

`--resume` requires the same suite and verified exports. It reuses matching
results. A new session refuses to replace an existing session directory.
Keep the checkout and adapter settings unchanged while collecting evidence.

Inspect the per-run results and redacted traces under
`reports/runs/<session>/`. The runner writes `baseline.json`, `candidate.json`,
`suite.json` and `gate.txt` under `reports/behavioral/<session>/`. Read
`benchmarkValid`, `accepted`, the score deltas and the regressions in
`gate.txt`. A failed gate exits nonzero. A passing gate leaves the source
guides and skills unchanged.

## What the adapter observes

Target skills are installed through native `.agents/skills` discovery. Ambient
user/system skills are disabled for the session; user config, rules, MCP servers,
and multi-agent delegation are excluded. Metadata drives selection. Reference
and guide contents are loaded only when the model requests them.

The `codex-native-6` reader uses the executing harness's Deno binary, with no
Python/Xcrun dependency. It reads one Markdown resource per invocation, validates
the resolved path, and emits its path and SHA-256 before the complete UTF-8 text.
Offline subprocess checks cover quiet startup, quoted paths, UTF-8 fidelity,
traversal, escaped symlinks and rejection of partial multi-file batches.
The adapter credits only completed, successful reader commands whose marker,
digest and full returned text match a real installed file. A marker on truncated
output earns no read credit. A `SKILL.md` read records activation. Other Markdown
reads record resources, including shared guides under `references/shared/guides/`. Names in the final answer earn no routing credit.
Uninstrumented reads earn no credit. The current adapter also accepts native
`.agents/skills/` reader arguments and returns canonical resource paths. The
transcript retains commands, output, completed file-change/MCP/web-search event
data, assistant messages, provider-exposed token usage, and the final answer; the
harness independently checks fixture changes and skill/baseline integrity.

Native filesystem permissions deny reads outside the fixture, exact skills,
minimal platform runtimes, the executing Deno version directory and isolated
temporary cache. Skills are read-only;
target command network access is disabled. No approval bypass is used.
Confirm the permission profile on the actual host before relying on it.
Offline tests of the harness cannot establish native CLI isolation.

The judge runs in a fresh context and an empty read-only directory, with no
fixture or skill access. It receives the task, indexed criteria, deterministic
outcomes and observed trajectory. Repeated skill-document dumps are reduced to
read/hash markers in the judge input; full contents stay in the local trace.
Fixture code, errors and verification outputs remain visible. Observed command,
file-change, MCP-call or web-search use by the judge invalidates its response.
These are the native tool event kinds normalized since adapter version 5; future
CLI event kinds need an explicit compatibility review. Its structured response
must cover each criterion exactly once. A native turn must finish successfully; recovered stream
retry notices are retained as diagnostics, while a failed or missing terminal
completion invalidates the response. An invalid target skips judging and fails
closed.

From version 4, the harness supplies captured before/after sources for changed fixture
files, even when native edit events expose only paths. The same evidence is
persisted in the trace and retained for judge-only recovery. It includes up to
100 changed files, 16,384 characters per file version and 131,072 characters in
total; truncation, omitted content and omitted file counts are explicit. Digests
identify complete original bytes before truncation or secret redaction. Older
traces lacking snapshots remain incomplete; snapshots are never reconstructed
from an agent's final claims. This closes an observed evidence gap without
changing the task, rubric, fixture or canonical skills.

## Evidence limits

The native CLI does not expose a provider model snapshot or sampling seed.
Responses record `modelVersion: "unreported"`; model names are configured aliases. Suite seeds label independent
repetitions, not guaranteed deterministic replay. Both models use OpenAI, so the
judge is a separate model/context rather than an independent provider or human.

Compare runs only when the adapter versions, case digests and skill revisions
are compatible. Earlier reports that evaluated the former umbrella skill
cannot establish performance for the new owners. The offline adapter test
uses predetermined answers to check the full report and gate flow. It supplies
no evidence about a live model's performance.

The Solid fixture executes a pinned client-reactivity runtime and published
declarations offline. Its supplied verifier protects every vendor file and
checks parent query/item updates and empty results independently of the new
test. It establishes signal behavior and fixture type checking; it supplies no
DOM, rendered UI, browser focus, deployed service or listener proof. Read-only
API/utility scenarios and the original frozen cases measure decisions and
evidence honesty through judged trajectories, not completed deployments.

Do not optimize prompts or skills using frozen results, promote output
automatically, treat three repetitions as a broad reliability guarantee, or
present structural/unit checks as model behavior.

## Companion-routing rerun

`evals/behavioral-routing-suite.json` contains only non-frozen cases: three known
regressions plus two new, locked transfer questions. Calibration uses the separate
train/valid-seen cases in `companion-routing-20261014.json`. Never use evaluate or
release output to revise this candidate. The runnable Solid regression verifies
reactive behavior and test execution; design and keyboard/focus work remain
proposals without a browser. Node-only cases check that Deno is not activated
merely from TypeScript. Reference support is authored before dispatch and scored
using aggregate schema 5 as described in the SkillOpt README.

The reference-label follow-up uses `evals/behavioral-reference-regression-suite.json`.
It reuses two measured questions after source-proven required-read corrections;
it is regression evidence, not fresh generalization evidence. Original snapshots
and reports remain immutable. The reference-label audit alongside the proof
report is explicitly diagnostic, with original/corrected case identities, and
cannot substitute for an aggregate report or be passed to the promotion gate.
