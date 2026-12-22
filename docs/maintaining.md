# Maintain the Okikio work standard

A contributor who fixes an endpoint example should be able to find its owner,
check the change, and see exactly what a consuming project will receive.

## Edit the owner

Start at the [router](../standard/START.md). The
[startup contract](../standard/handbook/start/required.md) applies to every
change. The [playbook](../standard/handbook/playbook.md) describes the evidence
needed as a change goes from a question to a usable result.

For example, update an endpoint's handler-binding example in the
[API reference](../standard/skills/build-apis/references/service-modules.md).
Use the [endpoint guide](../standard/skills/build-apis/guides/add-an-endpoint.md)
for the order in which a contributor makes those decisions. Keep advice about
documenting public behavior in the [shared comments reference](../standard/references/comments.md).
A contributor can bring in a data or testing skill later and still apply the
same quality rules. Each authored page lives in `standard/`.

## Run the checks in order

| Command | What it establishes | Where to investigate a failure |
| --- | --- | --- |
| `deno task docs:check` | Maintained Markdown syntax, examples, and local link destinations | The named page and its parser finding |
| `deno task validate` | Skill metadata, linked resources, reference ownership, and the case registry | `scripts/validate.ts` and the referenced source or case |
| `mise run lint --help` | Shows the lint passes available through `--kind` | `.mise/tasks/lint` |
| `mise run check` | Source tests, types, lint, repository policy, and registered source digests | The individual task named in the output |
| `mise run standard:install-test` | Native Mise install and update of the authored tree, plus lint from the same lock | `evals/fixtures/host-verification/verify-work-standard.sh` |
| `mise run distribution` | Portable bundles install through each supported catalog route | `scripts/build_distribution.ts` and the host verification fixture |

`scripts/` contains command entry points. `src/` contains shared implementation.
For example, the validator uses the same parsed Markdown links as the bundle
builder. The whole-standard install keeps authored links in place. The portable
builder rewrites links for standalone skills and records their source in
`bundle.json`. Generated output is disposable.

## Work on a lint rule

The [plugin](../standard/lint/plugin.js) uses one visitor implementation for
Deno and Oxlint. It is ESM JavaScript with checked JSDoc so both hosts load the
same file without a build. [The Oxlint preset](../standard/lint/oxlint.json)
enables the shared rules. Keep a rule tied to something the syntax can prove.
For example, an AST can find an exported declaration with no descriptive
comment. A standalone file note separated by a blank line does not satisfy
the rule. Review is still needed to tell whether the comment explains why an
endpoint rejects stale input.

Add a valid example and a counterexample to the host fixture when a detection
rule changes. Check the diagnostic, then correct the example and confirm that
both engines accept it. The [install instructions](../README.md#enable-linting)
show how a consumer loads those same rules from `tools/lints/`.

## Work on an evaluation

The [evaluation overview](../evals/README.md) explains how the pieces fit.
`evals/cases/` holds prompts, conditions, and expected evidence.
`evals/capabilities.json` connects each maintained behavior to its owner and
cases. `evals/sources.json` records the evidence behind those cases.
`evals/fixtures/` supplies controlled inputs. `tests/` checks the tooling and
runs deterministic fixture assertions.

When the endpoint walkthrough changes, update a relevant case with an
observable result. For example, require the agent to exercise both the
permitted response and a refusal through the composed service. A mention of
the testing skill in the final answer proves little. The reviewer needs the
observed read, command, assertion, or output.

Start with `mise run evals` for the offline fixture checks.
`mise run behavior --session local-inspection --prepare-only` creates the
comparison inputs without invoking a provider. For a live comparison use the
[pinned adapter procedure](../skillopt/native-codex-adapter.md). Compare the
same tasks and settings, and keep frozen cases out of tuning. The reports
record outcomes for their exact inputs and revisions. A structural pass can
show that a guide is reachable. A fresh session is needed to observe whether
an agent selects and applies it.
