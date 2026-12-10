# PR context guidance: bounded behavior check

Date: 2026-10-18

## Changed behavior

The delivery skill now guides a first-time reviewer from product context through
stakeholder effects, usage, system ownership, changed scope, and review priorities.
The canonical writing handbook explains the visual progression. Small changes
retain a short description rather than inheriting a large template.

## Forward checks actually performed

Two fresh agent contexts drafted from the same fictional retail-alert facts:
one read an immutable copy of the old pulls reference; one read the new reference.
These are bounded qualitative probes, not a seeded SkillOpt experiment or a
statistical performance claim.

| Observation | Old reference draft | New reference draft |
| --- | --- | --- |
| Background before implementation | Included customer context | Included customer context and a concrete field example |
| Visual journey and changed scope | No diagram; eight-part design-note list | Included a journey diagram and marked authoring as changed |
| Review route | No ordered code-review decisions | Ranked artifact identity, schema consistency, and diagnostics with paths and evidence limits |
| Diagram fidelity | Not exercised | Initial alignment could imply Importer-to-Scheduler handoff; rejected on manual inspection |
| Short independent spelling fix | Not probed | Two short paragraphs; no large template or invented test claim |

The ambiguous diagram prompted an explicit rule separating journey chronology
from system data flow. The same candidate context then revised its view into
customer chronology plus independent verified handoffs and checked each arrow
against supplied facts. This checks response to the clarification; it is not an
independent second model comparison.

The actual Signals PR #36 description was rewritten with a customer journey,
system ownership diagram, before/after table, stakeholder effects, and ordered
review priorities. Background links were verified against the reviewed Core
commit because these documents are not on Core main. The published body was read
back and matched the local draft; the source head remained 3b7a554.

## Validation

- Baseline and final corpus validation passed; four new rubric cases cover train,
  valid-seen, transfer, and a small-fix adversarial scenario.
- Guide synchronization passed for all nine canonical guides and portable copies.
- Guide and isolated-reader tests passed: two tests, seven steps.
- Skill-creator quick validation passed using temporary PyYAML dependencies.
- Formatting checks passed for the two new evaluation JSON files.
- The changed guide's registered SHA-256 and portable bytes match.
- Existing hosted Signals Verify is green on unchanged source head 3b7a554.

The four-case, three-seed behavioral suite is registered but was not run through
the full target/judge adapter matrix. Do not treat the qualitative probes or corpus
validation as a passed model release gate.

`deno task sources:verify --local` still fails for unrelated Core source snapshots:
ten digest mismatches and two removed test paths. These records were not changed
by this task. No source hash was refreshed merely to silence that check.

Canonical edits preserve pre-existing dirty work. No commits, staging, source
publication, paid authoring calls, or deployment were performed for this update.

## Follow-up: narrow-screen diagrams and stakeholder reasoning

The user found the large ASCII views unsuitable for mobile and the stakeholder
table too compressed to explain why each role was affected. The PR and shared
rules now reserve ASCII for small local views, use focused rendered charts for
larger flows, and require the role/task/problem/change/consequence connection.
Long causal explanations and review paths use paragraphs or ordered lists rather
than wide tables. The diagram owner reference's large ASCII lifecycle example
was replaced with staged Mermaid charts; the writing guide was synchronized.

Three existing train/seen/transfer rubrics now judge the representation and causal
explanations explicitly. They also require the diagram owner reference. A bounded
follow-up probe in the existing candidate agent context selected Mermaid and gave
role-based causal explanations. This is a qualitative follow-up, not a fresh
independent comparison or a full target/judge suite pass.

All five PR charts were rendered in an isolated headless Chrome preview at a
390px viewport with a 360px content area. An initial branching chart scaled text
to about 6.8px; that layout was rejected. Existing reservation outcomes moved to
three short bullets, and the admitted path became a focused vertical chart.
The final five previews fit without width scaling at the selected 16px font.
The screenshot was visually inspected. This checks a local Mermaid preview;
GitHub's own mobile renderer and theme were not directly tested.

Repository validation, nine-guide synchronization, focused evaluation JSON
formatting, and skill-creator quick validation passed after the follow-up edits.
The pre-existing unrelated source-snapshot failures described above remain.

## Follow-up: summary before background

The user clarified that first-reader background must not delay the point for an
experienced reviewer. The PR now opens with what changes, why it matters, and
how it works, followed by the required configuration action and remaining release
limits. Direct links let an experienced reader jump to review or verification.
The onboarding journey and ownership charts follow under background; nuanced
implementation details remain later.

The pull reference and canonical handbook now make this reading order explicit.
The handbook includes a compact what/why/how example before its journey views.
Train, seen, and transfer rubrics check that the opening stands alone and does
not require background or diagrams to understand the change.

A bounded follow-up in the existing candidate agent context placed change,
mechanism, configuration and proof limits before its background outline. Its
reason for the display-field change remained more implicit than the revised PR's
explicit rejected-paid-response example. This is qualitative feedback, not a
claimed full behavioral-suite pass or an independent comparison.

Corpus validation, guide synchronization, and focused JSON formatting passed.
The PR body was read back after publishing and matched the local draft; its
source head did not change. Existing charts were preserved rather than rerendered
for a prose-only ordering change.

## Follow-up: compact review brief and ASCII flow

The user withdrew the Mermaid preference because the rendered charts made the PR
too long to scan. The description was reduced from 1,444 to 390 whitespace-delimited
words and from 127 to 37 Markdown lines. Five rendered charts were replaced by
one seven-line ASCII journey, at most 38 characters wide. Summary, required
configuration, causal impact, review priorities and proof limits remain visible;
the surrounding architecture and detailed qualification procedure are linked.

The pull reference, diagram selection rules, and canonical writing guide now
prioritize total reading and scrolling burden rather than mandatory rendered
formats or multiple views. Train, seen and transfer rubrics were revised to allow
one compact ASCII flow with nearby ownership prose. The handbook's examples are
alternatives, not a request to reproduce every view in the PR.

A bounded follow-up in the existing candidate context produced a concise PR with
one short ASCII flow, role effects, ordered code pointers and actual proof limits.
This qualitative probe does not establish a full target/judge suite pass.

Guide synchronization, corpus validation and focused evaluation JSON formatting
passed. The published body was read back and matched the compact draft; source
head was unchanged. ASCII dimensions were measured, but no new GitHub mobile
render check was performed. Earlier Mermaid screenshots describe the previous
version, not this final description.

## Final correction: restore the original explanatory baseline

The user supplied the original explanation they preferred and requested that it
be the baseline. PR #36 now retains the connected product, usage and system
progression, the concrete presence/count example, actual operator observations,
software-identity responsibility and zero-call reproduction, and host ownership
and release limits. Added context explains customer confirmation during onboarding,
authorship versus evidence-based evaluation, and the Core/Intelligence/Signals
relationship. One three-line ASCII data map adds that ownership relationship;
it is 36 characters wide. A short ordered review route supplies code pointers
without displacing the explanation.

The shared pull reference and handbook now explicitly preserve a useful supplied
explanation rather than replacing it with compressed labels or a large template.
The diagram reference permits both ASCII and Mermaid, selected by explanatory
value and reading burden. Train/seen/transfer criteria now judge connected
product/usage/system reasoning and purpose-sensitive visuals rather than a
particular medium or minimum word count.

A bounded review in the existing candidate context found that the engineering
section repeated two earlier summaries. Those were replaced with the additional
operator-specific validation and private reproduction checks, retaining the new
technical details. This qualitative review is not a full model evaluation gate.

Guide synchronization, corpus validation, focused evaluation JSON formatting,
skill-creator validation, canonical source digest and portable-copy checks passed.
The published PR text was read back and matched the revised draft; source head
was unchanged. No new mobile rendering or source-runtime test was performed for
this prose change. Earlier source-snapshot failures remain unrelated and unresolved.
