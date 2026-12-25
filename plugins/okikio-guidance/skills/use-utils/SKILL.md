---
name: use-utils
description: Use before you write a helper for time, cancellation, retries, polling, limits, pools, settings, hashing, IDs, CSV, streams, SQL text, queries, requests or background work. Select, adopt, migrate, review, or debug generic utility packages for the current project, such as Context and state, disposal and resource ownership, environment/schema contracts, tasks/workflows, scheduling, storage, services/HTTP, queries, streams, formats, hashing, runtime adapters and telemetry. Select Kaiju-Ind/Utils for Kaiju work and okikio/utils elsewhere; verify exact public exports and distinguish source versions from available releases before writing integration code.
---

# Use utility packages for the selected project

Read [software quality](references/shared/guides/software-quality.md) and the applicable
[standards](references/shared/guides/applying-standards.md). Read the reference that resolves
the current decision; the package map is a route, not a reading checklist.
The domain skill owns the behavior change and its final verification.

## Find the call first

For `okikio/utils`, read [the call for each need](references/shared/references/tools/okikio-utils.md).
Its first table goes from "I am about to write a retry loop" to the import and the
call. It has tested examples, the names that repeat, and the traps. Most tasks need
no other page.

## Establish the package contract

Choose the source through [project selection](references/projects.md). Keep
the consumer's actual dependency owner and verify its own public contracts.
The detailed package and API recipes below describe `okikio/utils`; they do
not establish matching Kaiju APIs through an import-scope substitution.

1. State the need, such as "stop four active downloads and join their cleanup".
2. Find the smallest owner in the selected source's package map. Use the
   [personal package map](references/packages.md) for `okikio/utils`. Inspect
   the export map, implementation and relevant tests at a recorded revision.
3. Follow [adoption](references/adoption.md) to verify the consumer's resolver,
   exact version or source commit, and installed/built artifact. A source
   manifest is not proof that a registry version exists.
4. Use a focused public entry from that suite, such as `@okikio/format/csv`
   when the personal Format package owns the operation. If no verified
   package fits, keep the smallest task-specific code and record the gap.
5. Trace acquisition, borrowing, cancellation, disposal and result settlement.
   Test the success, rejection and cleanup paths in the claimed runtime.

The packages of `okikio/utils` are on npm, and some are on JSR. The
[package map](references/packages.md) has the versions of 2026-12-25. They need
Node 26 or later: an older Node installs an empty `0.0.0`. Check the registry again
when you add or upgrade a package.

## Choose the lifetime before the mechanism

The following concrete package names belong to the personal suite. Apply the
same ownership questions to Kaiju work, then verify its exact implementation.

- Use ordinary values or iterables when the operation needs no live owner.
- Use `@okikio/dispose` for owned cleanup; use `/once` when close callers must
  share one completion receipt. Repeated stack disposal does not supply that join.
- Use `@okikio/context` for cancellation, deadlines and scoped cleanup;
  `/state` lends read-only observations while the cell keeps write authority.
- Use `@okikio/capability/resource` for typed lazy acquisition and borrowing.
- Use Task for one cooperative local operation. Use Workflow and a verified
  durable adapter only when the recovery contract requires them.
- Treat effects as required announcements and telemetry as observation.
  Neither an Observable nor an in-memory emitter supplies durable delivery.

Keep standalone libraries such as `@okikio/observables`, Undent, SPARQL,
Wikitext and OPFS under [use-okikio](https://github.com/okikio/skills/blob/f87b6d8be913b4291ea90217739fd399cebd75bd/standard/skills/use-okikio/SKILL.md). Context and Input
reuse Observables; do not invent a replacement `utils/observables` entry.

## References and completion

- [project selection](references/projects.md): utility source by project,
  distinct suite contracts and workspace import ownership.
- [packages](references/packages.md): source identities, public subpaths,
  ownership and missing counterparts.
- [adoption](references/adoption.md): publication evidence, resolver checks,
  environment/schema example and migration procedure.
- [services](references/services.md): definitions, binding, compilation,
  resources, HTTP, queries and effects.
- [workflows](references/workflows.md): cleanup, state, Task, workflow,
  dispatch, history and durable acceptance.
- [resource index](references/resources.md): conditional navigation.

Report the source and resolver checked, behavior exercised, cleanup outcome and
remaining runtime or publication limits. Do not call source inspection an
installed-package, database, browser or deployment test.

## Work with the collection

Apply [shared quality standards](references/shared/guides/software-quality.md). Use the [skill map](references/shared/START.md) for related decisions. Look up companions by name in the installed catalog. If a required skill is missing, identify the gap before claiming full coverage. Keep one plan and one verification result.

## Optional companion skills

Links to other skills identify optional collaborators. Use a companion only when it is installed and relevant; otherwise perform the required checks with the available capabilities. Shared documents required by this skill are included in this bundle. Companion skills are not installed implicitly.

- `build-apis`
- `build-data`
- `build-workflows`
- `deno-software`
- `plan-changes`
- `prepare-pull-requests`
- `rust-software`
- `test-code`
- `use-okikio`
