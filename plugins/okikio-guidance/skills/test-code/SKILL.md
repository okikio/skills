---
name: test-code
description: Design, implement or diagnose meaningful tests and regression fixtures. Use before you write or change a *.test.ts file, a fixture or a test command, with node:test, @std/expect or Vitest; and for independent oracles, test isolation, lifecycle, runtime parity and test-container ownership; compose with benchmark-code for performance claims.
---

# Test code

Apply the shared engineering contract. Consult [software quality](references/shared/guides/software-quality.md)
for relevant decisions. Keep one plan and completion verdict across skills.

## Read the page of the runner first

| The project uses | Page |
| --- | --- |
| `node:test`, in Deno, Node or Bun | [node-test.md](references/shared/references/tools/node-test.md): structure, hooks, mocks, clocks, commands, and what each runtime lacks |
| `@std/expect` | [std-expect.md](references/shared/references/tools/std-expect.md): what each assertion compares, and the values that it calls equal when they are not |
| Vitest, for a frontend | [vitest.md](references/vitest.md) |

## Write the test

Read [testing](references/shared/references/testing.md) and use [validation](references/shared/references/validator.md) for a distinct read-only validation pass. Resolve the actual selected runner, aliases and assertion helpers. Name the failed behavior and independently expected result before writing a test; do not mirror the candidate's implementation or settle for length/checksum/positive-only assertions.

When Vitest owns the affected suite, read its focused
[version and browser reference](references/vitest.md) before changing runner,
Browser Mode, discovery or benchmark contracts. Preserve another project's
selected runner and use real browser evidence only for the behavior it proves.

When an edge-case policy is unresolved, keep the proposed expectation exploratory
until the source owner or controlling contract resolves it. Do not turn an
assumption into a required regression assertion merely because it is listed
openly in the report. Characterization may preserve observed behavior; a new
expected policy needs independent authority.

Preserve visible setup and scenario intent. Test failure, cancellation, partial acquisition, cleanup, ordering, concurrency and serialization when they are part of the contract. Direct runner/assertion imports are legitimate. Document important fixtures and units, but do not require essays on trivial private glue. Use the owner's disposable fixtures for real integration; never fall back to ambient credentials. Inspect TestKit/Testcontainers APIs and cleanup in the actual installed version before changing provisioning.

Keep diagnosis separate from a fix unless both are authorized. Start with the smallest useful reproduction, then affected full checked gates. Use build-devtools for runner/container/CI mechanics, the actual domain owner for semantics, and deno-software or python-software for runtime proof. Tests do not replace verify-behavior when the claimed CLI, artifact or workflow can run.

For browser rendered-content fixtures, read the shared [Break UI catalog](https://github.com/okikio/skills/blob/ee540e5b34966b21b06b6da3241f0235536579a6/standard/skills/design-interfaces/references/rendered-content.md) with build-web. Pure contract tests do not need that browser detail or a visual redesign companion.

## Project procedures

When the project adopts this playbook, use its procedure and evidence gates: [Engineering and CI](references/shared/handbook/engineering/README.md), [Task prompts](references/shared/handbook/tasks/README.md).

## Resource navigation

The [complete resource index](references/resources.md) lists this capability’s maintained detail and assets. Use it only to
locate a decision-specific resource; it is not a reading checklist.

## Work with the collection

Apply [shared quality standards](references/shared/guides/software-quality.md). Use the [skill map](references/shared/START.md) for related decisions. Look up companions by name in the installed catalog. If a required skill is missing, identify the gap before claiming full coverage. Keep one plan and one verification result.

## Optional companion skills

Links to other skills identify optional collaborators. Use a companion only when it is installed and relevant; otherwise perform the required checks with the available capabilities. Shared documents required by this skill are included in this bundle. Companion skills are not installed implicitly.

- `build-apis`
- `deno-software`
- `design-interfaces`
- `plan-changes`
- `prepare-pull-requests`
- `rust-software`
- `use-okikio`
- `use-utils`
