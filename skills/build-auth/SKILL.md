---
name: build-auth
description: Configure or review authentication, sessions, magic links, passkeys and provider integration with Better Auth. Use for auth configuration and auth-schema reconciliation; compose with API/data owners rather than treating login as per-record authorization.
---

# Build authentication contracts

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

Read [Better Auth integration review](references/better-auth.md) for version lookup, adapter/schema reconciliation, session storage and revocation, providers, hooks and verification. Resolve exact APIs against the installed package and matching primary documentation. The reference contains no automatic installation or migration workflow.

Inspect the real auth configuration, adapter, generated review candidate, physical schema and migration owner. Where Better Auth generation produces a candidate and Drizzle owns PostgreSQL migration generation/application, reconcile names, keys, relations, defaults, indexes and plugin tables without overwriting the physical schema or migration history. Never run push/migrate against ambient credentials. A schema review does not authorize database redesign or execution.

Choose build-apis for endpoint/cookie/session and record-policy decisions, build-data for storage/migration decisions, use-utils for current service/gateway contracts, and build-web/build-web-apps only when client changes are authorized. Authentication establishes identity; resource access still needs current membership and record authorization. Do not infer an enabled Google/mail/passkey provider from a product plan.

Keep secrets in the host's established environment owner, providers explicit, callbacks/imports inert and errors free of credentials. Verify relevant expiry, replay, failure, logout and access-denial behavior with the owner's disposable fixtures. State exact configured versus planned capabilities. Do not install packages or regenerate/apply schemas merely to inspect them.

## Resource navigation

The [complete resource index](references/resources.md) lists this capability’s maintained detail and assets. Use it only to
locate a decision-specific resource; it is not a reading checklist.
