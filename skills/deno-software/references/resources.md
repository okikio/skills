# Conditional resource lookup

Read the entrypoint and shared quality contract first. Select a resource only
for its affected decision; this inventory is not a mandatory reading order.
Historical entrypoints are retained in Git.

| Resource | When to use it |
| --- | --- |
| [assets/icon.svg](../assets/icon.svg) | Render the skill's supplied interface icon; it is not implementation guidance. |
| [deno.json](../deno.json) | Run this skill's structure, type, lint, formatting, and audit tasks. |
| [evals/cases.json](../evals/cases.json) | Evaluate skill behavior against the preserved scenarios; do not rewrite cases to match an answer. |
| [examples/cli.ts](../examples/cli.ts) | Implement borrowed stdout and stderr streams, argument status, and awaited output failure. |
| [examples/config.ts](../examples/config.ts) | Parse environment values with schema-owned defaults and inferred application types. |
| [examples/server.ts](../examples/server.ts) | Start a Deno HTTP listener with caller-owned cancellation and awaited shutdown. |
| [references/01-foundations.md](01-foundations.md) | Choose project mode, runtime ownership, and default Deno engineering contracts. |
| [references/02-releases.md](02-releases.md) | Verify the version and stability of a recently introduced Deno feature. |
| [references/03-repository-discovery.md](03-repository-discovery.md) | Locate manifests, tasks, imports, runtime realms, tests, and actual repository authority. |
| [references/04-packages.md](04-packages.md) | Design imports, manifests, dependency sources, locks, compiler options, and package exports. |
| [references/05-workspaces.md](05-workspaces.md) | Configure workspace members, inheritance, package imports, and shared dependency ownership. |
| [references/06-security.md](06-security.md) | Scope permissions, private dependencies, subprocesses, FFI, and supply-chain controls. |
| [references/07-quality.md](07-quality.md) | Select test runners, browser and worker lanes, benchmarks, lint, and CI verification. |
| [references/08-node-compatibility.md](08-node-compatibility.md) | Investigate Node resolution, lifecycle scripts, native addons, and cross-runtime behavior. |
| [references/09-libraries.md](09-libraries.md) | Design JSR, npm, private package, and clean-consumer publication contracts. |
| [references/10-artifacts.md](10-artifacts.md) | Build and verify bundles, compiled binaries, desktop outputs, and deployment artifacts. |
| [references/11-delivery-playbooks.md](11-delivery-playbooks.md) | Plan a Deno feature, replacement, migration, review, or debugging task. |
| [references/12-verification.md](12-verification.md) | Match claimed behavior to native runtime, type, lifecycle, and artifact evidence. |
| [references/13-command-reference.md](13-command-reference.md) | Find the right command family, then confirm flags against the selected Deno version. |
| [references/14-sources.md](14-sources.md) | Resolve uncertain Deno claims with repository evidence and current primary sources. |
| [references/15-decision-cases.md](15-decision-cases.md) | Resolve ambiguous manifest, runtime, task, portability, or publication ownership. |
| [references/16-standalone.md](16-standalone.md) | Apply the full delivery workflow when Deno is the only selected implementation capability. |
| [scripts/audit.ts](../scripts/audit.ts) | Collect a read-only manifest and verification-file inventory with explicit heuristic limits. |
| [scripts/validate.ts](../scripts/validate.ts) | Check this skill's required files, frontmatter, and local reference targets. |
| [templates/ci.yml](../templates/ci.yml) | Start a Deno CI workflow, then align tool pins, tasks, and permissions with the repository. |
| [templates/deno-package.jsonc](../templates/deno-package.jsonc) | Start a workspace package with public exports and explicit publication inclusion. |
| [templates/deno-workspace.jsonc](../templates/deno-workspace.jsonc) | Start a workspace root with shared imports, permission sets, tasks, and dependency policy. |
| [templates/deno.jsonc](../templates/deno.jsonc) | Start a small Deno package and adapt its exports, tests, and checks to real files. |
