# Conditional resource lookup

Read the entrypoint and shared quality contract first. Select a resource only
for its affected decision; this inventory is not a mandatory reading order.
Historical entrypoints are retained in Git.

| Resource | When to use it |
| --- | --- |
| [references/atomicity.md](atomicity.md) | Define transaction boundaries, acceptance, leases, waits, and durable commit invariants. |
| [references/control-plane.md](control-plane.md) | Design workflow registration, capabilities, policy, administration, and user-visible control. |
| [references/durability.md](durability.md) | Choose execution authority, identity, persistence, and replay behavior for durable work. |
| [references/effect-workflow.md](effect-workflow.md) | Use Effect workflow payloads, services, receipts, and runtime ownership in a selected Effect stack. |
| [references/failures.md](failures.md) | Trace duplicate work, lost progress, lease races, and recovery failures to their durable owner. |
| [references/pipelines.md](pipelines.md) | Compose bounded stages, checkpoints, sinks, backpressure, and cancellation for data pipelines. |
| [references/recovery.md](recovery.md) | Design checkpoints, resume rules, idempotency, and recovery from partial external writes. |
| [references/streams.md](streams.md) | Publish authorized workflow progress with stable event schemas and replay semantics. |
| [references/temporal.md](temporal.md) | Configure Temporal workflows, activities, workers, connections, signals, and shutdown. |
| [references/utility-workflows.md](utility-workflows.md) | Map the installed utility workflow API to application workers and persisted execution contracts. |
| [references/workers.md](workers.md) | Own worker polling, concurrency, leases, heartbeats, cancellation, and termination. |
