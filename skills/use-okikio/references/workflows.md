# Current Task, activity, workflow, and effect ownership

## Choose by the recovery claim

| Need | Owner | What it does not establish |
| --- | --- | --- |
| Cancel/deadline/cleanup for one scope | Context | Persisted execution |
| Pause/resume/cancel one local operation and await cleanup | Task | Restart on another process |
| Typed job with resources and placement | Activity and selected engine/provider | Durable dispatch without a durable adapter |
| Named program yielding recorded instructions | Workflow and scheduler | Exactly-once arbitrary external effects |
| Recorded completions | History | Atomicity with an external write |
| Admission/claim/attempt ownership | Dispatch and executor | Persistence from an in-memory implementation |
| Required consequence announcement | Effect emitter/outbox | Automatic transaction with earlier business writes |
| Optional lifecycle diagnostics | Observer/telemetry | Authoritative acceptance or terminal result |

The current `okikio/utils` workspace uses singular `workflow`, separate
`activity`, and the Context/Task/resource model. Choose these current public
contracts rather than an application-specific worker loop or archived adapter.

## Local Task mental model

`task.start()` accepts an ordinary work function and returns a live control
handle. `pause()` needs a cooperative checkpoint; it cannot freeze an arbitrary
provider call. `resume()` releases that gate. `cancel()` communicates through
the lifetime signal. `done` settles after Task-owned cleanup. A Task borrows an
injected resource collection; it does not independently dispose its clients.

A process-local Task is useful for an interactive import without a persisted
scheduler. Do not add a workflow engine when those weaker semantics suffice.
Conversely, a Task cannot satisfy a cross-process restart requirement by being
named or by retrying an async function.

## Workflow instruction mental model

An import-safe definition declares ID, version, input/result schemas,
activities, and dependencies. An implementation is a generator program that
yields requests such as `yield* activity.request(Definition, input)`. The
scheduler resolves instruction identity against history, reuses compatible
completion, or admits new work to dispatch. An executor supplies a selected
provider/engine and publishes the admitted attempt's result.

The generator is not a live stack snapshot. Replay restores accepted instruction
results. Inspect instruction keys, path identity, version/input compatibility,
bounded parallelism, cancellation, and failure/compensation semantics before
claiming recoverability. A new definition object with an equal ID is not
automatically the trusted original.

The current workspace README example uses `dispatch.memory()` and
`history.memory()`. Replaying the same logical run while those stores are alive
can reuse completed jobs. It does not demonstrate persistence across owner
process loss or recovery from a crash between an external write and recording
its completion. Production needs compatible durable history/dispatch owners,
attempt fencing, and replay-safe external effects.

## Exact exports and identities

The focused `@okikio/{task,workflow,activity,context,resource,effect}` packages
are experimental at inspected `0.0.0`. Workflow publicly exports `/dispatch`
and `/history`. Applications can use the corresponding `@okikio/utils/*`
facades. Resolve exact root/subpath exports; no local manifest proves release.

`@okikio/effect` is a declared side-effect announcement model. The separate
`effect` npm ecosystem is a computation/runtime library. A service using the
former does not therefore need Effect Layers or `@effect/workflow`.

## Acceptance and crash windows

An emitter's successful return means it accepted responsibility under its own
contract. A memory callback, durable queue, and transactional outbox provide
different guarantees. Reuse a stable logical occurrence key across retries;
an attempt number is not the logical side-effect identity.

Inspect the exact transition from business write to acceptance, from claim to
external effect, and from effect to recorded completion. A queue adapter and
stable key alone cannot create exactly-once semantics at an arbitrary sink.
After durable acceptance, caller cancellation must follow the operation's
continuation policy rather than pretending it revokes an accepted fact.

## Verification ladder

For a local Task, test checkpoints, cancellation, cleanup, and `done` settlement
with explicit signals instead of timing guesses. For workflow/recovery claims,
test history replay, changed version/input, duplicate/stale claims, provider
failure, cancellation, and the affected crash window. Add real process-loss
and fresh-owner reconstruction when claiming persistence. Use the actual adapter
and authoritative sink for transaction and fencing claims.

Select the current package implementation and adapter for the required recovery
claim. Historical repair has its own explicitly selected source. Compose
`build-workflows` for durable design and `build-libraries` for public utility API
and lifecycle changes. Report source inspection separately from runtime proof.

## Sources and freshness

Inspected 2026-10-14: current `okikio/utils` Task, workflow,
activity, history, dispatch, Context, resource, and effect manifests/public
modules and relevant README examples. Workspace examples demonstrate local
behavior; no complete suite, external adapter, or deployment was run here.
