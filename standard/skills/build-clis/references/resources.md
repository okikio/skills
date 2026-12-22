# Conditional resource lookup

Read the entrypoint and shared quality contract first. Select a resource only
for its affected decision; this inventory is not a mandatory reading order.
Historical entrypoints are retained in Git.

| Resource | When to use it |
| --- | --- |
| [references/architecture.md](architecture.md) | Split command parsing, application execution, configuration, and output into explicit owners. |
| [references/audit.md](audit.md) | Review a CLI end to end, including inputs, outputs, lifecycle, distribution, and evidence. |
| [references/benchmarking.md](benchmarking.md) | Measure command startup, configuration, output, and packaged behavior with comparable fixtures. |
| [references/c12-defu.md](c12-defu.md) | Route to c12 loading, application merge policy, and configuration provenance details. |
| [references/casebook.md](casebook.md) | Trace a concrete CLI design through grammar, configuration, staged work, extension, and failure cases. |
| [references/cli-testing.md](cli-testing.md) | Test grammar, output, prompts, cancellation, broken pipes, and installed command behavior. |
| [references/commands.md](commands.md) | Design command names, aliases, options, exit codes, and discoverable help. |
| [references/config.md](config.md) | Specify configuration sources, precedence, absence, defaults, validation, and secret handling. |
| [references/defaults-provenance.md](defaults-provenance.md) | Keep source patches sparse and record field contributions while resolving defaults and merges. |
| [references/distribution.md](distribution.md) | Package, install, update, and verify a CLI in each supported execution environment. |
| [references/ecosystems.md](ecosystems.md) | Compare CLI packages by the specific grammar, configuration, interaction, or output contract. |
| [references/five-library-stack.md](five-library-stack.md) | Compose Optique, Zod, c12, defu, and LogTape with separate application responsibilities. |
| [references/integration.md](integration.md) | Connect parsers, configuration, handlers, result writers, and diagnostics without duplicate ownership. |
| [references/interaction.md](interaction.md) | Design prompts, confirmations, non-interactive behavior, accessibility, and terminal capabilities. |
| [references/lifecycle.md](lifecycle.md) | Own signals, cancellation, resources, cleanup failures, and process exit across a command. |
| [references/logtape.md](logtape.md) | Configure optional diagnostics or a selected result sink with redaction and explicit failure handling. |
| [references/optique.md](optique.md) | Route to Optique grammar, contexts, deferred values, and execution integration. |
| [references/output.md](output.md) | Specify stdout, stderr, structured results, rendering, redaction, and write completion. |
| [references/unjs-build-release.md](unjs-build-release.md) | Review UnJS dependency installation, config editing, preferences, packaging, and release adapters. |
| [references/unjs-fetch-state.md](unjs-fetch-state.md) | Route to ofetch cancellation, hooks, storage drivers, and persistence limits. |
| [references/unjs-runtime-config.md](unjs-runtime-config.md) | Route to c12 watchers, config formats, filesystem paths, and runtime configuration. |
| [references/unjs.md](unjs.md) | Map each selected UnJS package to its application contract and version-specific evidence. |
