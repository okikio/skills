# Conditional resource lookup

Read the entrypoint and shared quality contract first. Select a resource only
for its affected decision; this inventory is not a mandatory reading order.
Historical entrypoints are retained in Git.

| Resource | When to use it |
| --- | --- |
| [references/artifacts.md](artifacts.md) | Define durable dataset files, manifests, checksums, checkpoints, and bounded processing. |
| [references/clickhouse-adapter.md](clickhouse-adapter.md) | Review ClickHouse adapter types, codecs, SQL generation, and engine-specific behavior. |
| [references/clickhouse.md](clickhouse.md) | Choose ClickHouse table layout, ingestion, query, and verification contracts for analytics. |
| [references/drizzle-architecture.md](drizzle-architecture.md) | Assign schema, query, migration, and adapter ownership in a Drizzle architecture. |
| [references/failures.md](failures.md) | Investigate storage, migration, query, projection, or transaction failures against explicit invariants. |
| [references/postgres-drizzle.md](postgres-drizzle.md) | Configure PostgreSQL pools, Drizzle schemas, migrations, constraints, and shutdown. |
| [references/projections.md](projections.md) | Separate authoritative writes from rebuildable indexes and define idempotent apply receipts. |
| [references/queries.md](queries.md) | Design filters, cursors, pagination, stable sorting, and tenant-safe query translation. |
| [references/storage-ownership.md](storage-ownership.md) | Choose the authoritative store and distinguish durable data from caches and projections. |
