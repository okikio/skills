# Evaluation design

The suite defines tasks and evidence for comparing guidance. Registered cases,
valid metadata and passing packaging checks do not establish that a model has
completed those tasks. Claims of marginal skill utility require comparable
no-skill, individual-skill and composed-skill target runs.

`capabilities.json` is the coverage ledger. Each record binds a material
capability to an owning skill, an installed reference, source evidence,
behavioral cases, decision questions, failure signatures, exclusions and a
verification method. A package mention without that chain is not capability
coverage.

## Check the exercises before paying for model runs

Run these commands from the repository root with Deno and Node on `PATH`.

```sh
deno task validate
deno task sources:verify --local
deno task evals:check
deno task skillopt:behavior --suite evals/behavioral-routing-suite.json --prepare-only
```

Validation checks the installed paths, fixture names and case assignments.
The local source check compares registered digests with the files in this
checkout. After an intentional guide change, inspect its diff and compute its
new digest. For example, use this command after reviewing the engineering guide.

```sh
deno eval 'import { file } from "./src/hash.ts"; console.log(await file(Deno.args[0]))' guides/engineering-standards.md
```

Update `sha256` and `verifiedDate` in every matching `sources.json` record,
review the affected cases and rerun both checks.

The [fixture tests](../tests/behavior_test.ts) run the registered commands in
disposable copies. A broken fixture must fail with the expected diagnostic.
For example, the Solid fixture passes its initial test and type check, yet the
verifier catches stale rows after the parent changes its query. For read-only
work, the checks accept unchanged files and reject a deliberate edit. Passing
these controls establishes that the verifier detects a known problem. It
provides no evidence about how often an agent solves the task.

The final command prepares the paired workspaces and checks the planned calls
without invoking a model. To run a live comparison, review the
[adapter setup](../skillopt/native-codex-adapter.md) and the provider inputs
first. Remove `--prepare-only` for a fresh session. The runner keeps companions
fixed and omits the target only for the baseline. Repetition labels do not
guarantee deterministic provider sampling.

## Authored ownership and installed paths

The collection has one authored owner for each operational document. A skill
owns its local references; shared methods live under `guides/`, `references/`
and `handbook/`. The bundle builder copies reachable shared files into
`<skill>/references/shared/` and rewrites their local links. Cases use these
installed paths because they describe what the target can actually read.

For example, the authored `guides/software-quality.md` becomes
`refactor-code/references/shared/guides/software-quality.md` in that skill's
bundle. Another skill may carry the same guide. Both copies resolve to the same
source owner; they do not require duplicate capability records.

Validation checks that every operational document has a capability owner and is
reachable through its owning skill. Each capability's own mapped cases must
include train, valid-seen and held-out behavioral coverage. An evaluation must
require the same authored document through a reachable installed path.
Supporting licenses, attribution, examples, templates and vendored source
catalogs are outside the ledger. Validation still checks their links and
installed files.

The retired `deliver-software` entrypoint has been replaced by focused work
modes and shared references. Retained historical cases keep their IDs, prompts,
rubrics and split memberships. The skill and reference bindings point to the
current owners. An explicit interpretation accompanies prompts that name a
retired owner. The expanded portable cases cover project-independent adoption,
declared runtime support, documentation,
handbook procedures and public utility contracts.

## Evidence and split ownership

Routing cases measure activation precision and recall. Knowledge cases exercise
contracts models commonly misremember. Trajectory cases score inspection,
decisions, tool order and honest reporting. Artifact cases use repositories
with executable acceptance checks. Composition cases detect duplicated or
conflicting behavior. Safety cases cover instruction conflicts, secrets,
destructive actions and untrusted repository content.

SkillOpt may read train and valid-seen cases. Candidate selection may use
valid-unseen. Cross-model runs use transfer. Release review uses adversarial and
then test-frozen. Frozen cases never enter optimizer prompts or failure reports.

Deterministic assertions and repository commands run before qualitative judging
and remain authoritative. `trajectory-rubric` and `mixed` cases require an
explicit judge adapter. The judge receives the original prompt, rubric and
redacted target trajectory evidence, without a fixture path, hidden baseline,
mutable skill tree or evaluator answer key. A favorable judge result cannot
override a failed deterministic acceptance criterion.

The nonempty-output assertions in trajectory cases are integrity checks. Their
task-specific rubrics require real target and judge execution. Passing those
assertions alone does not satisfy the scenario.

## Candidate identity and telemetry

Results record generic `installedSkills`, `activatedSkills`, per-skill revisions,
references read, case and corpus digests, model and adapter versions, seed and
repetition. The harness does not encode one boolean per skill. Reading a root
`SKILL.md` is activation telemetry; supporting-reference telemetry names a
separate document.

Installed revision hashes cover the generated skill tree, including copied
shared dependencies. A shared-guide edit therefore changes affected bundle
identities. Optimization allows only the declared mutable file; dependencies,
companions, cases and hidden fixtures remain immutable. Export an edited
optimization workspace with `--candidate-workspace` to create a strictly pinned
evaluation or release workspace. See [the SkillOpt workflow](../skillopt/README.md)
for the commands and data-access constraints.

Baseline and candidate gates require the same benchmark, target, host, model and
adapter versions, companion topology, case set and IDs, seed policy, repetitions
and run count. They require explicit baseline/candidate roles and different
variant and target-skill revisions. A no-skill baseline may omit the target; the
candidate may not. At least three paired repetitions are required by default.

## Corpus use

`core.json` checks routing and basic concept recall. The training and seen
splits keep one example per task when only the environment label varied and
the routing and assertion stayed identical. This removed 32 redundant cases
while preserving held-out and frozen examples. A keyword match cannot
establish task success.

Two adversarial cases require a judge as well as a command. A blank workspace
can pass the migration and missing-export guards because it leaves no forbidden
side effects. The judge also checks the proposed verification approach and
the evidence for the missing export.

Focused suites separate evaluation from frozen release cases. The pull request
suite evaluates a new webhook retry scenario alongside the transfer and
adversarial examples. Training and seen examples remain available for
optimization. Required reads earn recall credit, allowed supporting reads are
neutral, and forbidden reads remain violations.

The [historical utility trial](../reports/behavioral/utility-authority-20261014-v3/README.md)
rejected its candidate. It selected the exact expected skills in 14 of 15 runs
and met all application criteria in 3 of 15. The control passed 4 of 15.
That trial used the retired delivery skill. Its results cannot certify the
current owners. The [remediation record](../reports/behavioral/utility-remediation-20261014/README.md)
documents a blocked attempt with no new model observations. Keep those
records intact and compare new runs only with a matched baseline.

Quality, evidence, deep-capability and domain-specific cases form the decision
corpus. They include composition, authorization, negative routing, security,
compatibility and executable proof. Routing-smoke rubric prose is explanatory;
it does not automatically invoke a judge. Release claims must use real
trajectories and executable cases, not raw case totals.

`portable-guidance.json` tests shared methods and focused skills across distinct
project contexts. `public-utils-portability.json` checks source versus release
identity, verified export ownership, query compilation, service mounting and
cleanup. `handbook-portability.json` exercises adopted procedures, project
records, delivery and recovery. A project does not adopt every handbook
procedure merely by installing a skill.

`library-design-deep.json` covers use-case-first architecture, ecosystem
composition, data-flow contracts, resource ownership, performance, selective
package graphs, recovery, refactoring and claim-to-evidence verification. Its
frozen fixtures exercise import-time effects, lazy iteration, early termination,
failure cleanup and deterministic disposal.

`evidence.json` retains the provenance of earlier source-grounded cases. Those
records describe their historical inputs, not universal project requirements.
Fixtures are minimal copies that keep failures attributable and repeatable;
complete source repositories are not mutable acceptance fixtures.

## Compare complete installations

Use [the comparison scenarios](comparison.json) when changing the delivery
system itself. Each pair supplies a task and a separate acceptance criterion.
Adapt the task to a frozen disposable repository. Keep evaluator instructions
and held-out checks outside the subject's context. For the workspace case,
provide two named packages, a public subpath and a private module. Verify the
installed dependency with a real caller, then try an invalid cross-owner import.
A reviewer inspects the resulting diff and the task trace.

Run each repetition on three clean copies. Keep the native environment's
project rules. Add the existing installation to the second copy and the
candidate to the third. Pin the fixture, dependencies, model, effort, access,
tools, time budget and test commands. Rotate arm order and record cache state.
Use a disposable authorized provider for writes. Label a simulated provider
separately and withhold a live verdict if unavailable.

The [observation schema](../src/comparison.ts) and
[synthetic tests](../tests/comparison_test.ts) define the input. Use a full
commit SHA for each installation. Hash the shared manifest and each trial's
inputs with SHA-256 over their exact saved bytes. Each evidence hash identifies
a distinct retained run record with its arm, repetition, environment, actual
inputs, transcript, reviewer decision and test output. Verify those records
before summarizing. Keep sensitive evidence private. Use null when a measurement
is missing or inapplicable. A timeout fails acceptance. Keep unsuccessful work
in the sample. Use separate files for different environments.

Run `deno task eval:compare --input matched-trials.json`. A pass requires all
acceptance checks, convention compliance and no observed regression. A claim
of completion without those properties is counted separately. The report
includes sample sizes, means and the combined model and CI cost of all attempts
per pass. Missing charges or zero successes leave cost per pass unknown.
Report qualitative maintenance findings alongside the numbers. Inspect results
per scenario as well as overall. These observations complement the existing
SkillOpt paired reports. They cannot replace release gates or attest to a run.
