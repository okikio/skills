---
name: python-software
description: Apply the existing Python runtime, package, test and lifecycle contract when Python code is in scope. Use with the affected domain/capability; do not introduce Python or replace its toolchain merely because this skill exists.
---

# Python software

## Read the applicable contracts

Read this entrypoint, [software quality](../../guides/software-quality.md), and
[applying standards](../../guides/applying-standards.md) before domain work.
Comments, documentation, naming, imports, readability, and correctness apply
without a separate companion selection. Read required references and the detailed
rules for each decision in scope; recover truncated reads and report material
unavailable guidance. Select domain and runtime companions by the contracts being
changed, and keep one discovery pass, plan, and completion verdict. Stop loading
references once the applicable rules and source behavior are understood. If a
companion is unavailable, use the bundled defaults and repository instructions.

Read [Python engineering](references/python.md) before making Python decisions. Inspect pyproject, supported versions, locks, runner, public modules and task ownership; preserve the deliberately selected toolchain. Keep Python identifiers idiomatic while preserving provider/wire/database field names exactly until an explicit transformation.

Use the project's data model and infer types from runtime schemas where it owns them; do not force TypeScript/Zod conventions into Python. Keep deterministic logic separable from I/O. Preserve cancellation, borrowing/ownership, context-manager cleanup and primary errors through partial failure. Explain important internal parsing, retry, checkpoint and lease invariants in local prose.

Use test-code, benchmark-code or verify-behavior for their actual tasks, and the relevant domain owner. Run the installed public module/CLI or packaged consumer for runtime claims, not only compilation. This skill changes guidance only; selecting it never authorizes adding a Python toolchain to a repository.

## Resource navigation

The [complete resource index](references/resources.md) lists this capability’s maintained detail and assets. Use it only to
locate a decision-specific resource; it is not a reading checklist.
