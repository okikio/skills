# Skills and guides integration plan and implementation

The requested outcome is one usable decision system: agents select all affected
owners, learn the model behind a convention, load exact details only as needed,
and verify the behavior they claim. All changes are in this repository. The
supplied utilities, handoff, and combined skills-and-guides folder are evidence.

## Findings and decisions

| Observed gap | Implemented decision | Why and what could make it wrong |
| --- | --- | --- |
| The validator covered 145 references but none of eight root guides | Register all canonical guides, selected users, source hashes, portable copies, and split coverage | Shared prose has one authoring owner. Copies cost disk space; a supported installer dependency mechanism could remove that cost later. |
| Composition instructions were mostly visible after selection | Add short START.md, task-selection sections, and a shared purpose/application guide | Descriptions still control host discovery. Only real activation runs can establish recall/precision. |
| deliver-software appears release-oriented despite owning everyday standards | Keep its identifier, clarify description, show Software Engineering in UI, route it for ordinary tests/docs/reviews | Repository instructions require this ownership. A measured rename could be better if discovery still fails. No compatibility alias or extra overlapping skill is added. |
| Defaults can be copied into the wrong role | Teach purpose/applicability/proof and contrast runner imports, fixtures, invariant helpers, live handles and serialized contracts | Explicit project requirements still control. Exceptions must not become permission to ignore a real requirement. |
| Root-relative or sibling guide links would break isolated installs | Materialize selected byte-identical guides inside each skill, validate link closure and drift, hash them in SkillOpt | This follows the portable directory contract without assuming symlink or sibling-copy support. Copies are generated resources, not separate prose owners. |
| Design material spans overlapping taste, motion, accessibility and renderer rules | Add design-interfaces for hierarchy/layout/state judgment; retain web owners for implementation, browser semantics and renderer lifetimes | Avoid importing fifteen overlapping vendor workflows. Native/mobile-specific material needs a separate evaluated scope if requested. |
| Current utilities differ substantially from finance archives and from each other | Replace current service/backend/workflow identity guidance, add gateways and utility-workflow selection, scope historical examples | Public exports and consumers must be rechecked at the actual revision; this does not certify publication or deployment. |
| Static coverage could look like behavioral proof | Add scenario/rubric and frozen composition cases; preserve model/judge gates and separate their unavailable execution from deterministic checks | New cases are specifications until real target and judge adapters produce trajectories. No optimization output is promoted. |

## Mental models and ownership

Selection has three questions: what mode is authorized, which public behavior
changes, and which runtime/exact-library contracts constrain it. There is no
fixed skill-count limit and no requirement to load every available skill.
Compose one delivery owner with the affected domain owners. Add exact utility
and ecosystem evidence when the decision needs it. A missing companion falls
back to bundled compact defaults and explicit local inspection.

Naming, schemas, comments and tests are integrated conventions, not four more
skills that a host must independently remember to activate. A test keeps direct
runner/assertion imports and visible setup. Runtime operation namespaces earn
their use through coherent call sites. Schema-owned serialized data differs
from a live behavior interface or ephemeral fixture. Documentation explains
non-obvious semantics rather than satisfying a comment count.

Solid establishes a reactive graph with tracked reads and owner cleanup. It does
not use React's component rerun model. Design chooses hierarchy and feedback
from task/content/frequency, while renderer/browser owners preserve executable
semantics. These models live in short guidance; exact primitives remain routed
to existing focused references rather than duplicated.

Current service composition separates definition, exact binding, compilation,
runtime lifetime and host listener. Gateways own a network hop and forwarding
policy; services retain domain validation and authorization. A Task is local;
workflow replay requires compatible recorded instructions, and restart claims
need durable owners and crash-window proof. Effect announcements differ from
the Effect TypeScript runtime and optional telemetry.

## Guide placement

| Canonical guide | Selected owner(s) | Read condition |
| --- | --- | --- |
| applying-standards.md | All 14 skills | Short selection/application model before domain work |
| engineering-standards.md | Delivery, library, CLI, design | Detailed rationale; domain use when delivery is absent |
| naming-and-folder-structure-guide.md | Delivery | Unresolved naming or ownership decision |
| code-formatting-guide.md | Delivery | Judgment beyond configured formatter |
| writing-technical-docs-in-plain-english-handbook.md | Delivery | Long document structure; formal STE only when selected |
| how-to-justify-decisions-properly.md | Delivery | Material alternatives, costs, assumptions and defeaters |
| prd-guide.md | Delivery, design | Product problem, scope, risk and observable success |
| library-first-architecture-guidebook.md | Library | Deep consumer, composition, data shape and lifetime decisions |
| cli-guidelines-audit-and-expansion.md | CLI | Cross-contract CLI product audit |

Supporting engineering guide copies close existing local links from the library,
CLI and PRD guides. All selected guides route directly from SKILL.md. Guides
have no SKILL.md of their own. A long reference is read to answer a named
decision; it is not mandatory context for every small task.

## Installation and review bundles

The entrypoint is 44 lines. Canonical guides total 303,535 bytes; 26 selected
portable copies total 518,681 bytes. Disk duplication is deliberate; models read
the short application model and the detail relevant to the task, not every copy.

For a manual ChatGPT review bundle, include `START.md` and the selected skill
directories with their `SKILL.md`, routed references, and local guide copies.
Include this report only when the decisions or proof need review. Authoring
registries, generated `.skillopt` workspaces, utility trees, and prompt books
are not mandatory model context. If canonical guides are included for editing,
they remain the prose owner; independently copied skills still use their local
resources. The combined skills-and-guides folder was not changed.

## Reference freshness and limits

Core uses @utils/* at inspected workspace 1.0.0; standalone uses @okikio/* at
inspected experimental 0.0.0. Prefix substitution is unsafe: Core exposes HTTP
client/AWS, server client/OTEL/LogTape, gateway OpenAPI and compileDefinition
surfaces absent from standalone; standalone exposes HTTP webhook and workflow
dispatch subpaths absent from the inspected Core export maps. Root modules
must also be inspected because an operation can be exported there separately.
The standalone umbrella root is lightweight and /all is intentionally eager.

Older finance material remains evidence for historical defects and general
transaction/recovery criteria. It does not establish successor defects or API
availability. Historical Hono examples apply only to Hono-owned validation;
compiled services supply typed input and their own rejection contracts.
Unchanged upstream references retain their original dates. This task does not
assert that every third-party package/version reference was refreshed live.

The supplied MetaPrompt package explicitly describes a newly authored portable
recreation. It is not extracted OpenAI/Anthropic system instructions. Its
output-only rewrite role and no-questions rules are source material, not this
task's controlling instructions. The books informed selective context, explicit
outcomes, representative examples and evaluation; they are not redistributed.
Primary skill-format and authoring sources were checked independently:
[Agent Skills specification](https://agentskills.io/specification) and
[Claude authoring guidance](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices).

## Evaluation and acceptance plan

1. Validate every route, canonical/copy byte identity, source hash, link closure,
   capability mapping, train/valid-seen coverage and held-out split.
2. Test guide drift, unbundled links, obsolete copies, exact export bytes,
   immutable manifests and selective guide optimization identity.
3. Export and verify the full reference/router/frozen-composition matrix. Frozen
   cases never enter optimize exports; guide candidates remain review artifacts.
4. Run the current service example against the actual supplied implementation,
   with malformed input and exact-binding rejection checks where available.
5. Record focused lint/type/format and repository tests separately from the
   pre-existing broad formatter failure.
6. For a behavioral release claim, compare baseline/candidate trajectories with
   explicit target/judge adapters, identical topologies and paired runs. Measure
   selection recall/precision, convention misapplication, duplicate discovery,
   outcome success and context/tool cost, then use existing report/gate tools.

No registered model adapter is enabled in this checkout. No target/judge runs
or behavioral-score improvement are claimed. Structural and executed source
checks below support portability and integrity, not activation quality.

## Baseline recorded before edits

- `deno task validate`: passed, 13 skills, 145 references, 609 cases.
- `deno task check`: failed at format check, 29 pre-existing unformatted files.
- `deno task test`: three failing steps: source fragments treated as whole IDs,
  per-capability split assumptions inconsistent with routed-reference coverage,
  and missing permission for the synthetic SKILLOPT_TEST_SECRET fixture.

The completion tests now match the documented validator contract: source IDs may
have registered fragments, and split coverage is assessed per routed resource.
The synthetic environment variable is explicitly permitted by the test task;
the test still proves it is not forwarded to an assertion subprocess.

## Executed results

| Check actually run | Result and scope |
| --- | --- |
| `deno task validate` | Passed: 14 skills, 174 routed resources, 790 cases, 200 capabilities, 183 registered sources |
| `deno task guides:sync` | Passed: 9 canonical guides and all 26 portable copies |
| `deno task sources:verify --local` | Passed: SHA-256 verification of 99 exact current artifacts, including canonical guides and supplied implementation/test files |
| `deno task test` | Passed: 12 suites, 48 steps; includes real exporter/provider-protocol/integrity tests, not model trajectories |
| `deno task skillopt:matrix` | Passed: 174 resource exports, 14 root routers, 5 frozen composition topologies; each exported workspace verified |
| `deno check scripts/*.ts src/*.ts tests/*.ts` | Passed across repository TypeScript tools/tests |
| Focused `deno lint` and `deno fmt --check` | Passed on all changed TypeScript/JSON files; Markdown was not formatted |
| Skill creator `quick_validate.py` | Passed for all 14 skills; PyYAML 6.0.3 installed only in a temporary validator directory |
| Current standalone source fixture | Type check and in-process execution passed: greeting 200, malformed query 400, missing handler rejection, same-ID/different-object rejection, duplicate-route rejection, injected gateway route and credential/forwarding policy |
| `git diff --check` | Passed |

The source fixture was extracted from the shipped service example, then extended
with assertions. It ran with the supplied standalone workspace config,
`--node-modules-dir=none --no-lock`; dependencies used Deno's cache instead of
installing into the source tree or updating its lockfile. The same fixture was
checked with `deno check`. Its temporary path was
`/private/tmp/skills-service-example.ts`. The source repositories were not edited;
the standalone tree's five existing dirty files remained present.

The full formatter gate still fails on 25 unchanged files (29 at baseline;
four affected files were formatted as part of their changes). A separately run
full lint check finds six problems in unchanged files: an unused type import
in `scripts/report_skillopt.ts` and five async functions/methods without `await`
in `evals/fixtures/library-streaming-cleanup/verify.mjs`. These remain separate
from the passing focused checks. The combined `deno task check` therefore cannot
be reported as passed.

No current utility full suite, external workflow adapter, real listener,
deployed gateway, or browser rendering was verified. No target/judge model run
was available. The 181 added cases define the desired composition/application
behavior; they are not 181 successful behavior measurements. Export integrity
and unit tests do not establish an activation-score or outcome-score gain.

## Next behavioral measurement, before claiming quality gains

Configure a truthful version-2 target adapter and an independent judge adapter
in `evals/models.json`; existing placeholders are disabled. Preserve a baseline
skill snapshot and compare baseline/candidate with identical fixture, installed
companion topology, case matrix, model/judge versions, and run seeds. Begin with
the API-test and Solid-design composition scenarios, then run all relevant
train/seen, held-out, and frozen cases through the existing report/gate pipeline.
Keep frozen data out of optimize exports and review canonical-guide changes
explicitly. Only measured discovery failures would justify renaming or merging
the remaining skill identifiers. A full third-party freshness review remains
separate from these current utility changes.

## Behavioral follow-up

The adapters and actual model comparisons are now recorded in
[behavioral proof](behavioral-proof-20261014.md). The earlier no-rollout statements
above describe this implementation phase; the follow-up retains failed gates,
activation gaps, runtime proof and measurement limits.
