# Conditional resource lookup

Read the entrypoint and shared quality contract first. Select a resource only
for its affected decision; this inventory is not a mandatory reading order.
Historical entrypoints are retained in Git.

| Resource | When to use it |
| --- | --- |
| [tools/mise.md](../../../references/tools/mise.md) | Edit `mise.toml`, the lock, the environment or a CI workflow. |
| [tools/mise-tasks.md](../../../references/tools/mise-tasks.md) | Write a task, run it across packages, or decide its inputs, outputs and cache. |
| [tools/package-json.md](../../../references/tools/package-json.md) | Create a package, or change its exports, imports, dependencies, scripts or publication. |
| [tools/pnpm.md](../../../references/tools/pnpm.md) | Change a catalog, a workspace member, an override or the install policy. |
| [tools/tsdown.md](../../../references/tools/tsdown.md) | Decide if code needs a build, and build a package, a service or a worker. |
| [references/generated-artifacts.md](generated-artifacts.md) | Define generator ownership, deterministic check/write modes, atomic output, and drift verification. |
| [references/hygiene.md](hygiene.md) | Review repository contents, ignore rules, generated files, archive size, and safe cleanup. |
| [tools/lint.md](../../../references/tools/lint.md) | Turn on the style rules, run the repair, or answer a finding. |
| [tools/write-a-lint.md](../../../references/tools/write-a-lint.md) | Write a rule or a repair for Oxlint and Deno lint, in TypeScript, or make one faster. |
| [references/mise-aube.md](mise-aube.md) | Adopt Aube as the package manager, or settle who owns Node when Mise installs it. |
| [references/packaging.md](packaging.md) | Verify build outputs, export maps, package contents, and clean installed consumers. |
| [references/performance.md](performance.md) | Measure build, startup, runtime, and packaging costs with reproducible workloads. |
| [references/releases.md](releases.md) | Design release versions, changelogs, provenance, promotion, and artifact verification. |
| [references/toolchains.md](toolchains.md) | Select and integrate compilers, linters, formatters, bundlers, and task authority. |
