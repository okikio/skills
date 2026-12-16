# Conditional resource lookup

Read the entrypoint and shared quality contract first. Select a resource only
for its affected decision; this inventory is not a mandatory reading order.
Historical entrypoints are retained in Git.

| Resource | When to use it |
| --- | --- |
| [Lint plugin](../assets/lint/plugin.ts) and [Oxlint preset](../assets/lint/oxlint.json) | Review the shared rules before enabling them in a project’s Deno lint or Oxlint configuration. |
| [references/generated-artifacts.md](generated-artifacts.md) | Define generator ownership, deterministic check/write modes, atomic output, and drift verification. |
| [references/hygiene.md](hygiene.md) | Review repository contents, ignore rules, generated files, archive size, and safe cleanup. |
| [references/mise-aube.md](mise-aube.md) | Design Mise task ownership and Aube release workflows against the selected versions. |
| [references/packaging.md](packaging.md) | Verify build outputs, export maps, package contents, and clean installed consumers. |
| [references/performance.md](performance.md) | Measure build, startup, runtime, and packaging costs with reproducible workloads. |
| [references/releases.md](releases.md) | Design release versions, changelogs, provenance, promotion, and artifact verification. |
| [references/toolchains.md](toolchains.md) | Select and integrate compilers, linters, formatters, bundlers, and task authority. |
