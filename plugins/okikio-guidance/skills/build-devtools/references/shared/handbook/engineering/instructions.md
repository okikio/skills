# Verify instruction loading and executable gates

An installation has to make the required guidance available, route the agent to
the right owner and reject mechanically invalid results where the project has
an enforceable check. These are separate claims. Test each against the exact
installed tree and the supported host rather than inferring all of them from a
successful file copy.

## Check the structure before the behavior

| Claim | Evidence to collect |
| --- | --- |
| Source identity is known | Full source revision, selected profile, installation manifest or initialized submodule gitlink, and relevant local changes. |
| Startup instructions exist | Root `AGENTS.md`, the rendered required contract, resolved routes and any selected host import. |
| Skills are installed | The host's actual skill inventory and each selected skill's complete reachable resource graph. |
| Resources are portable | Ordinary distributable files, valid local links, declared dependencies and reproducible generated copies. |
| A structural gate rejects a defect | A passing fixture and a genuine invalid fixture with the command's observed failure status. |
| A task uses the guidance | A fresh-session representative task, the inspected result and its evidence. |
| A task resumes correctly | Recovery of the selected profile, current source, outstanding decisions and next action after the tested interruption. |

Use Markdown parsing for declared routes and the repository's selected
TypeScript or Oxc parser for code contracts. Avoid text searches that count
examples in code fences as executable imports or treat a word's presence as proof
of ownership. A deterministic checker can enforce exact paths, valid metadata,
known exports, artifact hashes and supported syntactic contracts. It cannot
prove that every design decision was wise or that a reader understood the text.

In the source collection, `deno task docs:check` uses the collection layout
and also runs inside `deno task validate`. It checks root Markdown and the
required skills, guides, references, handbook and source `docs` directories,
plus the four active tooling documents in the
[documentation scope](../../guides/writing/markdown.md#check-maintained-examples).
The generated `.agents/deno.json` task reuses that command and its permissions
with `--layout installed`; that layout checks the installed guidance without
requiring or copying source-only `docs/`.

The consumer invokes the installed gate without a root override:

```sh
deno task --frozen-lockfile --config .agents/deno.json docs:check
```

The copied script resolves its root from its own location. Missing required
guidance directories, unknown layouts and unknown options must fail rather than
produce an incomplete passing scan. Generated CI runs `install:verify`,
`docs:check` and `project:check` in that order for both personal and Kaiju
profiles. The documentation gate checks installed reusable guidance, not
arbitrary product Markdown. Generated guidance remains derived output; repair
its source and regenerate it.

The gate checks Markdown structure, JavaScript-family syntax and documentation
presence on recognized declarations and literal schema fields. The
[example metadata contract](../../guides/writing/markdown.md#check-maintained-examples)
defines intentional counterexamples and the limits of those checks. Review
names, explanation quality, actual APIs and behavior separately. Per-skill
bundles do not install these project CI and checker bindings.

Keep one command as the owner of each executable gate. Local tasks, CI and
optional host hooks should call that owner. Follow the project's native task
system and existing permission model; do not install another task framework to
enforce a small documentation contract.

## Inspect the native host route

Start from the supported client's current official instruction and skill
contracts. Codex and Claude Code do not discover every directory identically.
Root `CLAUDE.md` importing `AGENTS.md` shares the startup contract, but it does
not activate Claude's native skill directory. A plugin or adapter must preserve
the linked guides, references and handbook as well as `SKILL.md`.

Start a fresh session in the intended repository and inspect the native
instruction or skill inventory when the host exposes it. Run one small task
whose selected capability requires an adjacent reference. Inspect the resulting
decision or artifact. Repeat with an unavailable prerequisite so a superficially
successful response cannot pass by inventing evidence.

Record the client version and observed behavior. When the host cannot start,
mark the native loading check blocked. A source parser or archive fixture can
still pass its own structural check, but does not establish host loading.

## Bind optional hooks without overstating enforcement

Use only the selected host's documented events and configuration. A startup or
resume hook can surface the selected profile and checkpoint. A pre-action gate
can block only the operations that the host actually sends to it. A post-action
hook cannot reverse an operation that already happened. A completion hook must
avoid repeated continuation loops.

Exercise a pass, a real violation, a missing checker runtime and a repeated
completion event before claiming a hook blocks completion. Inspect whether the
installed host treats failure as blocking or advisory. Keep hooks thin, use
structured arguments, and do not construct executable shell text from untrusted
tool input. Preserve trust and approval requirements.

CI provides a required merge gate only when the actual repository policy makes
that check required. Record local validation, pushed source, remote CI and merge
policy as separate observations. Do not use an old success receipt to approve a
changed source tree.

## Recover the actual task state

Use the project's existing checkpoint system. Include the objective, user
constraints, selected profile, guidance identity, starting and current source
revisions, affected files, acceptance criteria, decisions, active work, passed,
failed, blocked and unrun checks, and the next executable step.

Refresh the record at meaningful milestones and before handoff. Do not depend
only on a session-end hook, because termination can bypass it. On resumption,
compare the checkpoint with the actual working directory, branch, local changes
and guidance version. Resolve differences before treating old evidence as
current. See [agent resumption](../agents/resume.md) and
[recoverable handoff](handoff.md).

The current [Codex instruction](https://developers.openai.com/codex/guides/agents-md),
[Codex skill](https://developers.openai.com/codex/skills),
[Codex hook](https://developers.openai.com/codex/hooks),
[Claude memory](https://code.claude.com/docs/en/memory),
[Claude skill](https://code.claude.com/docs/en/skills) and
[Claude hook](https://code.claude.com/docs/en/hooks) documentation owns provider
behavior. Recheck the installed versions before adopting a provider-specific
option. This method does not promise universal model compliance.

## Choose deterministic checks and evaluate the harness

Separate human-owned requirements, project defaults and optional strategies.
Enforce precise facts with existing native linters, AST checks, schemas, tests,
artifact inspection and required CI. A model should choose the approach, not
choose whether a required gate is satisfied. Prefer Deno lint and its native
plugin contract for local syntactic rules; use the project checker when package
ownership requires manifests and Git selection. Rust uses its declared rustfmt,
Clippy and Cargo targets. Never use regex to judge a name's meaning, comment
quality, abstraction suitability or architecture. Those remain human review
and behavior evaluation questions.

Use a baseline with native repository rules, the current harness and a candidate
harness on identical task inputs, starting commits, model versions, effort and
tool availability. Keep protected evaluation fixtures unchanged. Measure task
success, regression, false completion, rule compliance, cost per successful
result, time to first useful action, p50/p95 duration, repeated reads and tool
calls. Record actual model, budget, observed resource signals and limits. Do not
invent remaining context or time. Reuse sufficient evidence and do not mandate
sub-agents, repeated tool reviews or fixed reasoning formats. Retire a procedural
rule when comparative evidence shows it adds overhead without value. Keep the
human-maintained outcome and exact acceptance checks constant. See
[Unhobbling agent harnesses](https://claude.dev/blog/unhobbling-agent-harnesses/)
for the motivation; its measurements do not establish gains for this collection.
