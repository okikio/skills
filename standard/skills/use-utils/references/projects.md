# Select the project's utility source

Use the project identity to choose where to look for generic mechanics before
adding a local replacement. This choice selects a source to inspect. It does
not prove package publication or authorize replacing an existing dependency.

| Project | Reuse source | Verify before integration |
| --- | --- | --- |
| Kaiju project | [Kaiju-Ind/Utils](https://github.com/Kaiju-Ind/Utils), with focused `@kaiju-ind/<package>` exports | Its own manifests, actual consumer resolution, registry access, supported host and behavior. |
| Other project | [okikio/utils](https://github.com/okikio/utils), with focused `@okikio/<package>` exports | The personal suite's exact source or release, public export map and consumer artifact. |

Inspect current project instructions and existing callers to establish which
row applies. Preserve an explicitly selected capability owner unless the task
requires its replacement. Reuse suitable verified utilities for generic
mechanics; keep product policy with the application. If a suite lacks the
needed behavior, name the gap and keep the smallest task-specific code or
propose the change to its real owner.

## Keep the suites distinct

The personal [package map](packages.md), [adoption examples](adoption.md),
[service recipes](services.md) and [workflow recipes](workflows.md) describe
`okikio/utils`. Use them directly only when that suite owns the consumer's API.
For Kaiju work, inspect the corresponding Kaiju source and resolved package.
Do not translate an import scope and assume the behavior moved with it.

Source checks resolved these distinct revisions, for the personal suite on 2026-12-25
and for Kaiju on 2026-12-07:

| Source | Checked commit | Example source manifest |
| --- | --- | --- |
| Personal utilities | `41d097db844e438722d0ae96ca587deddd3ce5dc` | [`@okikio/context` 0.1.4](https://github.com/okikio/utils/blob/41d097db844e438722d0ae96ca587deddd3ce5dc/packages/context/package.json) |
| Kaiju utilities | `f7135abf954c6d75d6feba0514d2a85b75570e11` | [`@kaiju-ind/context` 1.0.4](https://github.com/Kaiju-Ind/Utils/blob/f7135abf954c6d75d6feba0514d2a85b75570e11/packages/context/package.json) |

Both checked Context manifests expose `/state`, but they declare different
versions and dependency graphs. That shared spelling establishes neither
interchangeability nor registry availability. Recheck source and installed
artifacts when the consumer changes. Keep repository, commit, package name,
version, subpath and resolved artifact together in the evidence record.

## Consume the public package contract

Use the chosen suite's smallest verified public export, such as
`@okikio/context/state` or `@kaiju-ind/context/state` when that exact package
exports it. Declare the consumer's dependency through its existing workspace
or package resolver. A workspace link does not remove package ownership.
Do not cross into another package through `../../other-package/src/...` or
an alias that only disguises that access.

Follow the shared [import rules](../../../guides/naming-and-folder-structure-guide.md)
for package ownership and local paths. Relative imports inside one package can
remain appropriate. Tests and benchmarks that consume another owner should
exercise its declared export. Owner-local algorithm tests may inspect a stable
internal unit when that is the contract being tested.

TypeScript `paths` alone does not rewrite emitted imports or exercise a
package's export conditions. Use the actual runtime and workspace resolver,
then verify the packaged consumer when publication is part of the task.
[TypeScript's module reference](https://www.typescriptlang.org/docs/handbook/modules/reference.html#paths-does-not-affect-emit),
[Deno workspaces](https://docs.deno.com/runtime/fundamentals/workspaces/) and
[Node package exports](https://nodejs.org/api/packages.html#package-entry-points)
define those mechanisms. Do not add a second alias graph to conceal a missing
public entry or dependency declaration.

During a utility migration, compare return shapes, validation, errors,
cancellation, cleanup, persistence and supported hosts at the actual resolved
versions. Move code, exports, tests, benchmarks, fixtures, docs, task selection
and lockfiles together. Remove obsolete owners after their consumers move.
Source inspection alone cannot establish browser, database or deployment behavior.
