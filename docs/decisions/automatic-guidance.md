# Make the handbook part of the installed engineering contract

Status: accepted for this implementation. Reviewed 2026-12-08.

## Problem

Skills depend on shared guides and a handbook, but an individual skill copy
can omit those resources. A handbook stored elsewhere may never enter the
agent's task context. Long references also make it easy to read one section and
miss an adjacent constraint. These gaps have caused wrong framework-version
assumptions, imports that bypass workspace package exports, incomplete source
renames and repeated reminders about documentation and utility ownership.

The collection is personal engineering guidance. Kaiju is a project that uses
it. A global Kaiju-only package rule is therefore incorrect.

## Decision

Keep one authored source tree in this repository. Generate a complete consumer
layout with the handbook under `.agents/handbook`, skills under `.agents/skills`,
and their guides and references beside them. Put the small essential contract
inside root `AGENTS.md`; derive that text from `handbook/start/required.md` so
there is one authoring owner. Keep project-specific prose outside bounded
managed markers. Root `CLAUDE.md` imports `AGENTS.md`.

Generate a complete regular-file `.claude/` adapter because Claude's native
skill directory differs from Codex's. Verify its byte identity and local
resource closure. A root instruction import does not itself register skills.
Ordinary files avoid archive extraction and relative-path ambiguity from
symbolic links. Generated copies are build output, never another editing owner.

Store the explicit personal or Kaiju profile and check bindings under
`.config/guidance/`, owned by the consuming repository. Keep active task records
and local decisions outside the shared submodule. Personal work selects
`okikio/utils`; Kaiju work selects `Kaiju-Ind/Utils`. Resolve actual package
names, exports, releases and runtime behavior before reuse.

Split large authored guides and references by the decision they answer. Preserve
the technical meaning when moving them, then correct maintained examples that
conflict with their own standards or verified APIs. Keep task indexes and
early links to related rules, then validate their resource graph. Framework
references select the installed major before presenting syntax. Solid 1 and
Solid 2 therefore have separate API pages, and Vitest guidance explicitly
covers the current version 5 Browser Mode and benchmark contracts.

Use deterministic checks for precise source facts: relative imports that cross
named package owners, undeclared public subpaths, absent public documentation,
oversized changed files in the checker's supported source formats, forbidden
imports explicitly selected by a project,
and conventional source/test/benchmark rename families. Use the stable
TypeScript 6 compiler API for syntax inspection; the installed TypeScript 7.0.2
package did not expose that API. This tooling choice does not change a
consumer's compiler owner or require a runtime migration.

Supply a CI binding that runs `install:verify`, `docs:check` and `project:check`
in that order for personal and Kaiju profiles. These gates check installed
identity, maintained documentation contracts and the actual PR diff.
Keep reasoned, exact-file exceptions visible. The 300–500-line preference and
15–20-file PR preference guide cohesion; they are not minimum quotas. Smaller
files are valid, and a broad coherent migration can need more files.

The collection's policy has no size or public-documentation exceptions.
Maintained adaptations and attributed examples receive the same checks as the
other authored guidance. Keep attribution and licenses while correcting
examples; upstream origin does not exempt an actively recommended example.
Generated consumer profiles also start with no exceptions. Each consuming
project owns any specific, justified exception it later records.

## Evidence and limits

The build verifies metadata, actual Markdown resource destinations, source
digests, managed entrypoints and generated copies. Behavior tests exercise
disposable Git repositories and extracted installations. Registered scenarios
preserve the existing evaluation pipeline; registration alone is not a measured
model-quality result. Frozen case prompts, rubrics and splits remain intact.

Instructions improve discovery but cannot guarantee judgment. The checker does
not prove that an agent selected the best utility, wrote a useful explanation,
tested a real browser or followed every relevant contract. Those require source
review and the appropriate runtime, artifact and user-flow evidence. Hook
configuration also needs actual host support and trust; installing files does
not bypass either. No host permissions or repository merge policy are changed
by the builder.

Current primary sources describe Codex's root-to-working-directory `AGENTS.md`
loading and `.agents/skills` catalog, and Claude's root imports and native
`.claude/skills` catalog. Native loading and compaction behavior must still be
observed in the supported host. An inaccessible local CLI is recorded as
blocked, rather than inferred from file structure.

## Maintained examples follow the same contract

The structural split preserved examples that still contradicted naming,
documentation and schema guidance. The follow-up review therefore corrects the
examples themselves, including field meaning and resource failure paths. It
also aligns Markdown conventions so the writing guide demonstrates its own rule.

`deno task docs:check` defaults to an explicit collection layout and runs within
`deno task validate`. It scans root Markdown and the required `skills/`,
`guides/`, `references/`, `handbook/` and `docs/` directories, plus the four
required active tooling documents in the
[documentation scope](../../guides/writing/markdown.md#check-maintained-examples).
The explicit tooling file list excludes frozen fixtures and historical reports.
The generated `.agents/deno.json` reuses the same command and permissions with
`--layout installed`; this scans `.agents` root Markdown and the four required guidance
directories, without copying or requiring source-only `docs/`.

The installed command is `deno task --frozen-lockfile --config .agents/deno.json docs:check`.
It does not accept `--root`: the copied script determines its guidance root.
Unknown layouts or options and missing required paths fail. This gate
checks reusable guidance rather than arbitrary consumer Markdown. Installed
copies remain immutable build output and are regenerated from the authored
source. Per-skill bundles do not install project CI or checker tooling.

The checker parses JavaScript and TypeScript examples, checks documentation
presence on declarations and contract fields, and detects missing fence
languages or block separation. Deliberate counterexamples retain their defect
with explicit metadata; frozen evaluation fixtures remain unchanged.

This prevents recurring structural omissions. It cannot judge whether a comment
teaches the right behavior, a name is precise or an imported API exists. Those
claims still require source review, focused execution and inspection of the
built installation. The [Markdown owner](../../guides/writing/markdown.md#check-maintained-examples)
defines the example metadata and its limits.

## Sources

- [Codex project instructions](https://learn.chatgpt.com/docs/agent-configuration/agents-md)
- [Codex skills](https://learn.chatgpt.com/docs/build-skills)
- [Claude project memory and imports](https://code.claude.com/docs/en/memory)
- [Claude skills](https://code.claude.com/docs/en/skills)
- [TypeScript compiler API](https://github.com/microsoft/TypeScript/wiki/Using-the-Compiler-API)
- [Solid migration](https://docs.solidjs.com/migration/from-solid-1/)
- [Vitest Browser Mode](https://vitest.dev/guide/browser/)
- [Solid Skills reviewed source](https://github.com/lxsmnsyc/solid-skills/tree/06a72d4dc3058c17558fc29eb4a806d5d7fb3e45)
