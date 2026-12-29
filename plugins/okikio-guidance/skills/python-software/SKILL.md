---
name: python-software
description: Apply the existing Python runtime, package, test and lifecycle contract when Python code is in scope. Use with the affected domain/capability; do not introduce Python or replace its toolchain merely because this skill exists.
---

# Python software

Use [software quality](references/shared/guides/software-quality.md) for shared obligations
and [applying standards](references/shared/guides/applying-standards.md) to find the owners
of decisions that cross domains.

Read [Python engineering](references/python.md) before making Python decisions. Inspect pyproject, supported versions, locks, runner, public modules and task ownership; preserve the deliberately selected toolchain. Keep Python identifiers idiomatic while preserving provider/wire/database field names exactly until an explicit transformation.

Use the project's data model and infer types from runtime schemas where it owns them; do not force TypeScript/Zod conventions into Python. Keep deterministic logic separable from I/O. Preserve cancellation, borrowing/ownership, context-manager cleanup and primary errors through partial failure. Explain important internal parsing, retry, checkpoint and lease invariants in local prose.

Use test-code, benchmark-code or verify-behavior for their actual tasks, and the relevant domain owner. Run the installed public module/CLI or packaged consumer for runtime claims, not only compilation. This skill changes guidance only; selecting it never authorizes adding a Python toolchain to a repository.

## Resource navigation

The [complete resource index](references/resources.md) lists this capability’s maintained detail and assets. Use it only to
locate a decision-specific resource; it is not a reading checklist.

## Work with the collection

Apply [shared quality standards](references/shared/guides/software-quality.md). Use the [skill map](references/shared/START.md) for related decisions. Look up companions by name in the installed catalog. If a required skill is missing, identify the gap before claiming full coverage. Keep one plan and one verification result.

## Optional companion skills

Links to other skills identify optional collaborators. Use a companion only when it is installed and relevant; otherwise perform the required checks with the available capabilities. Shared documents required by this skill are included in this bundle. Companion skills are not installed implicitly.

- `build-apis`
- `deno-software`
- `plan-changes`
- `prepare-pull-requests`
- `rust-software`
- `test-code`
- `use-okikio`
- `use-utils`
