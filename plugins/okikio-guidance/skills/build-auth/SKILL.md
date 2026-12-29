---
name: build-auth
description: Configure or review authentication, sessions, magic links, passkeys and provider integration with Better Auth. Use for auth configuration and auth-schema reconciliation; compose with API/data owners rather than treating login as per-record authorization.
---

# Build authentication contracts

Use [software quality](references/shared/guides/software-quality.md) for shared obligations
and [applying standards](references/shared/guides/applying-standards.md) to find the owners
of decisions that cross domains.

Read [Better Auth integration review](references/better-auth.md) for version lookup, adapter/schema reconciliation, session storage and revocation, providers, hooks and verification. Resolve exact APIs against the installed package and matching primary documentation. The reference contains no automatic installation or migration workflow.

Inspect the real auth configuration, adapter, generated review candidate, physical schema and migration owner. Where Better Auth generation produces a candidate and Drizzle owns PostgreSQL migration generation/application, reconcile names, keys, relations, defaults, indexes and plugin tables without overwriting the physical schema or migration history. Never run push/migrate against ambient credentials. A schema review does not authorize database redesign or execution.

Choose build-apis for endpoint/cookie/session and record-policy decisions, build-data for storage/migration decisions, use-utils for current service/gateway contracts, and build-web/build-web-apps only when client changes are authorized. Authentication establishes identity; resource access still needs current membership and record authorization. Do not infer an enabled Google/mail/passkey provider from a product plan.

Keep secrets in the host's established environment owner, providers explicit, callbacks/imports inert and errors free of credentials. Verify relevant expiry, replay, failure, logout and access-denial behavior with the owner's disposable fixtures. State exact configured versus planned capabilities. Do not install packages or regenerate/apply schemas merely to inspect them.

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
