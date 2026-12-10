# Library-first architecture

Begin with the intended consumer and its useful capability. Select the relevant ownership, data, resource, performance or migration chapter; the application layout is illustrative, not a required directory taxonomy.

[Software quality](software-quality.md) owns common obligations. This index
selects the detailed authored owner; it does not replace that owner's rules.
Read the relevant chapter before changing the contract it governs.

| Decision | Read |
| --- | --- |
| The problem, desired consumer, acceptance criteria and capability depth. | [A library provides a useful programming model](architecture/model.md) |
| Composition at each scale, ecosystem semantics, explicit exports and tree-shaking verification. | [Composition and selective adoption](architecture/composition.md) |
| Values, arrays, iterables, streams, batching, transformation graphs and hot data. | [Data shape and data-oriented work](architecture/data.md) |
| Selected ecosystem owners, scoped resources, partial construction, ownership transfer and cancellation. | [Ecosystem integration and resource lifetime](architecture/lifetime.md) |
| Workload-specific performance, admission, buffering, checkpoints, effects and actual recovery guarantees. | [Performance, recovery and durability](architecture/operations.md) |
| Ownership map, composition roots, use cases, observable stages and runtime scope. | [Application composition over libraries](architecture/applications.md) |
| Staged consumer cutover, verification matrix, anti-patterns, decision checks and final principles. | [Migrate and verify the architecture](architecture/migration.md) |
| The dated primary references supporting the guide, to be rechecked for version-sensitive work. | [Architecture sources and research notes](architecture/sources.md) |

## Apply the guide to the actual task

Begin with the [programming model](architecture/model.md). Inspect the desired
consumer before choosing abstractions, then read data and lifetime chapters
when the capability owns records, streams or resources. Use the migration
chapter for a complete cutover. Source notes preserve the original research
context; verify version-sensitive claims against current primary evidence.
