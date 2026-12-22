# Conditional resource lookup

Read the entrypoint and shared quality contract first. Select a resource only
for its affected decision; this inventory is not a mandatory reading order.
Historical entrypoints are retained in Git.

| Resource | When to use it |
| --- | --- |
| [references/auth.md](auth.md) | Compose identity, sessions, tenant authorization, and resource policy before handlers run. |
| [references/contracts.md](contracts.md) | Define request parsing, coercion, defaults, response schemas, and public failure shapes. |
| [references/deployment.md](deployment.md) | Assign listener, pool, health, readiness, and shutdown ownership for a deployed API. |
| [references/effect-services.md](effect-services.md) | Compose Effect services, typed failures, layers, and resource scopes when Effect is already selected. |
| [references/failures.md](failures.md) | Trace a concrete endpoint defect through validation, policy, storage, and response mapping. |
| [references/gateways.md](gateways.md) | Integrate service gateways, mounts, middleware ordering, and edge-specific policy. |
| [references/queries.md](queries.md) | Design authorized filters, stable ordering, pagination, and field selection for collection endpoints. |
| [references/runtime.md](runtime.md) | Choose the Fetch runtime adapter and verify request, error, cancellation, and resource behavior. |
| [references/service-modules.md](service-modules.md) | Define endpoint modules, implementations, registries, and generated service contracts. |
| [references/streaming.md](streaming.md) | Design SSE event schemas, scoped cursors, replay, disconnect cleanup, and slow-client limits. |
