# Prove the needed access and report the missing result

Inspect the agreed repository, environment and service-specific configuration sources before declaring a credential or capability absent. Limit discovery to the task's scope.

Keep four results separate: a credential exists, the operator can retrieve it, the intended job can use it, and the destination accepts the required operation. A missing local file does not establish that the deployed application is unconfigured. A read error leaves state unknown.

Test access through the actual supported interface without printing secret values. Distinguish missing scope, expiry, entitlement, network and runtime constraints. Preserve the smallest useful error and non-secret request identity.

Report a concrete owner action as soon as it becomes known: the package and export to publish, the native generation job, the repository access to grant or the capability to enable. Include its verification and the work that can continue independently.

Reuse authorization already established for the same action and destination. When a genuinely new action needs a human decision, prepare the reviewable result first and explain the remaining choice. A procedure or historical command does not grant new authority by itself.

## Select credentials by capability

Use an already authorized read-only credential for package or repository reads
within its scope, even when write access is available elsewhere. Use the scoped
write credential or connected tool for the authorized target mutation. Broad
read entitlement and narrow write entitlement are compatible; do not infer one
from the other. Prefer the existing registry-scoped configuration or supported
credential broker. Do not print, copy into source, store in the plan, or send
credentials to another host. A user authorization does not override an actual
host permission restriction. Report the concrete missing capability and continue
independent work instead of repeatedly requesting the same authorization.
