# Explain the commit and review the series

Body narrative, scopes, plans, rollback, types, breaking changes and final verification.

Read the [guide index](../commits.md) to select adjacent decisions. The
[shared quality contract](../../../../guides/software-quality.md) owns common engineering obligations.
Use the target project's current instructions and selected tools.

Read [source and scope](source.md) first. These conventions apply to commit
messages; PRs, changelogs and other writing retain their own methods.

## Body

Add a body when the subject alone would hide important context. Typical cases:

- the change is not obvious from the subject
- the commit fixes or covers more than one important case
- the behavior is subtle or easy to misread
- the change affects migration, compatibility, rollout, or upgrade work
- the commit includes performance or measurement claims that need support

A good body usually explains:

- what was wrong or limited before
- what is true now
- why the change matters
- the most important secondary cases or tradeoffs
- any migration or rollout note a future reader will need

Prefer short bullets or short paragraphs. Avoid filler such as `add tests`, `cleanup`, or `misc fixes` unless tied to the behavior they protect or enable.

## Body narrative pattern

When the change needs context, use a smooth before-and-after narrative.

Default to one or two short paragraphs rather than hard sections. Start from the concrete limitation, describe the changed behavior, then explain the consequence that matters.

Good:

```text
The queue previously removed a claim before every waiter had observed its
terminal result. Drain now keeps the claim alive until those waiters settle.

A second consumer therefore cannot receive the same item while the first
claim's completion is still being observed.
```

Avoid template-shaped prose unless the structure genuinely helps a very complex migration:

```text
Previous behavior:
New behavior:
Why it matters:
```

Do not use labels merely because they are available. Smooth prose usually makes causality easier to read and avoids repeating the same facts under several headings.

## Scope governance

Use scopes as project navigation, not decoration.

A scope should name a real subsystem, package, workflow, interface, or toolchain area. Avoid scopes that merely name a file location, vague layer, activity, or bucket for unrelated work.

For mature projects, keep a small scope map that documents:

- scope name
- what subsystem or workflow it represents
- when to use it
- when not to use it
- rejected or merged alternatives

Reject vague scopes such as `misc`, `cleanup`, `core`, `utils`, `shared`, `common`, and `app` unless the project has given one of those names a precise meaning.

## Commit plans for multi-step work

For migrations, refactors, and patch series, plan each commit before writing it.

A useful commit plan records:

- commit message
- why this step exists
- changes included
- files likely touched
- verification steps
- acceptance criteria
- risk
- rollback path

Keep this planning detail in the PR, design note, or patch plan. Do not force all of it into the final commit body.

## Reviewability and rollback

A good commit should be reviewable and revertible as one coherent unit.

Before finalizing, check:

- does the commit change one subsystem, workflow, or contract?
- are unrelated cleanups excluded?
- can the reviewer understand the intent without reconstructing the whole diff?
- can the commit be reverted without undoing unrelated work?

## Type guidance

Choose the type that best matches the outcome:

- `feat`: a new capability now exists
- `fix`: broken behavior now works correctly
- `docs`: a specific fact, contract, rule, limitation, example, workflow, or migration step is now clear
- `refactor`: internal structure changed with no intended behavior change
- `perf`: something got faster, smaller, or cheaper in a way worth naming
- `test`: a behavior or regression case is now protected
- `bench`: benchmark coverage or measurement trust improved
- `chore`: maintenance outcome changed, but not a user-visible behavior
- `build`: build, packaging, or dependency behavior changed
- `ci`: pipeline or automation behavior changed

Type-specific precision matters. For example:

- `feat` should name the new capability, not just "support"
- `fix` should name the broken behavior that now works
- `docs` should summarize the fact, example, workflow, limitation, or guarantee now documented, not the writing effort
- `refactor` and `chore` should not be used to hide meaningful behavior changes
- `perf` should say what got cheaper and where it matters; include the practical effect in the body when useful

## Breaking changes

Mark breaking changes with `!` and explain the migration impact in the body or footer.

Example:

```text
feat(api)!: remove implicit trim from align()

BREAKING CHANGE: Callers that relied on implicit trimming must call trimEnd() explicitly before align().
```

Make the impact easy to spot. State what changed, who is affected, and what they now need to do.

## Source and series review

Before accepting a message, compare it with the staged diff rather than only with the work plan.

Check:

- every behavioral claim is visible in the staged source or its tests
- the message does not describe behavior that belongs to a later commit
- no important staged hunk is missing from the explanation
- no unrelated hunk is being justified only because it shares a file
- concrete package, API, field, route, state, or process names replace unnecessary architecture shorthand
- a maintainer unfamiliar with the design discussion can understand the body from repository terminology alone
- examples are supported by real code paths or tests
- generated files and lock changes are attached to the behavior that produced them, or have a clearly explained focused refresh commit
- mechanical churn is excluded or intentionally isolated
- adjacent commits form a dependency story without claiming the same change twice

If the staged diff and the prose disagree, change the commit or change the message. Do not rationalize the mismatch.

## Final check

Before finalizing a commit message, check:

- was the message derived from the staged source rather than an earlier summary?
- is the commit itself one coherent unit, including partial-file staging where needed?
- can someone tell what changed from the subject alone?
- does the body name concrete actors instead of requiring invented architecture vocabulary?
- does it clearly separate what already existed from what this commit actually introduces?
- does the subject name the affected surface area precisely enough for `git log` scanning?
- does the subject include the concrete behavior, guarantee, workflow, or example that makes the change understandable?
- for `docs` commits, does the subject read like a mini-summary of the documentation rather than a note that docs changed?
- does the subject avoid vague nouns such as `stability`, `behavior`, `contract`, or `guarantee` unless the exact affected surface is named?
- if they read the body, can they understand the important context without opening the diff?
- does the commit preserve the details a future changelog writer would want?
- if several commits are viewed together in `git log`, do their subjects read like a coherent story instead of a list of activities?
- if the change is breaking, is the migration step explicit?
