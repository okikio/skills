# Start with the task, then compose its owners

Skills tell you how to work. References resolve a specific contract. Guides
teach the reasoning behind a choice. Select by the decisions the task changes,
not by a fixed number of skills or every technology mentioned in the prompt.

1. Identify the requested mode: explanation, review, plan, change, or release.
2. Select the domain owner below. For repository work, add `deliver-software`
   for naming, schemas, tests, documentation, scope, and completion. Its name
   includes ordinary engineering work; it is not restricted to publishing.
3. Add `build-web` for renderer/browser contracts even inside one app, and
   `deno-software` for code run/tested by Deno or Deno/JSR package decisions.
   A manifest edit is not required. Add exact-library guidance for its API model.
4. Read the selected skill's short application guide, then only the references
   that resolve an open decision. Discover once, make one plan, give one verdict.

| Decision being changed | Skill |
| --- | --- |
| Reusable API or programming model | `build-libraries` |
| Command grammar, configuration, terminal output | `build-clis` |
| Endpoint, service, gateway, HTTP validation | `build-apis` |
| Persistence, query execution, migrations, projections | `build-data` |
| Durable coordination and recovery | `build-workflows` |
| Content publishing and site delivery | `build-sites` |
| Application routes, sessions, URL/cache/local state | `build-web-apps` |
| Shared browser semantics, renderer, assets, motion execution | `build-web` |
| Visual hierarchy, density, layout, polish, design critique | `design-interfaces` |
| Generators, toolchains, builds, release mechanics | `build-devtools` |
| Deno manifests, permissions, runtime or artifacts | `deno-software` |
| Current Okikio utility workspace and exact package APIs | `use-okikio` |
| Material dependency selection or integration | `explore-ecosystems` |

A test change still needs naming and documentation judgment. That does not make
test-runner imports a runtime operation namespace or a private fixture a public
API. A Solid UI change needs Solid's reactive ownership model, not a translation
of React effects. A gateway change needs forwarding policy as well as service
contracts. Load the owners of those decisions together.

If a companion is unavailable, use the installed skill's bundled defaults,
inspect the repository, and name the missing source of detail. Do not pretend
an unavailable skill ran. Selection does not authorize extra work.

For current utility contracts, use the `okikio/utils` repository and its
`packages/*` exports. Core utilities and application archives supply historical
context unless the task explicitly targets them. Package ownership is a
conceptual boundary; directory names vary between repositories.

For every task, identify the intended reader and their job before starting.
Before claiming completion, inspect whether they can understand, maintain, and
share the result without the chat. The delivery skill applies the
[readability and ownership standard](guides/readability-and-ownership.md),
including connected customer, user, and system flows for substantial work.

Canonical long guides live in `guides/`. Selected byte-identical copies inside
each skill keep independent installations portable. Edit canonical guides and
run `deno task guides:sync --write`; `deno task validate` rejects drift, orphan
guides, missing routes, and missing sourced evaluation coverage.
