# Storage capabilities and guarantees

unstorage drivers, namespaces, lifetime, serialization and backend-dependent guarantees.

Read the [guide index](../unjs-fetch-state.md) to select adjacent decisions. The
[shared quality contract](../../../../guides/software-quality.md) owns common engineering obligations.
Use the target project's current instructions and selected tools.

Read the [scope and evidence limit](fetch.md#version-and-evidence-limit) first.
Package names do not establish network, durability, identity or lifecycle
guarantees. Load the adjacent owner when a request, cache or hook crosses it.

## unstorage

### Exact stable surface

The verified 1.17.5 root exports include:

```ts
import {
  createStorage,
  defineDriver,
  prefixStorage,
  restoreSnapshot,
  snapshot,
  type Driver,
  type Storage,
  type StorageMeta,
  type StorageValue,
} from "unstorage";

import fsDriver from "unstorage/drivers/fs";
import fsLiteDriver from "unstorage/drivers/fs-lite";
import denoKvDriver from "unstorage/drivers/deno-kv";
import httpDriver from "unstorage/drivers/http";
import memoryDriver from "unstorage/drivers/memory";
import redisDriver from "unstorage/drivers/redis";
```

Drivers are default exports from `unstorage/drivers/<name>`. Some drivers need
optional peer dependencies even though the driver module is listed in the
package export map. Verify and install the selected driver's peers in the owning
workspace package.

### Core value and key semantics

`createStorage()` uses an in-memory driver when none is supplied. Normal item
writes serialize non-string values; normal reads parse through `destr`. Missing
items resolve to `null`, not `undefined`. Writing `undefined` removes the item.
Raw reads and writes bypass the normal value path where the selected driver
supports them or use the core fallback serialization.

Keys normalize into colon-delimited segments. The docs accept slash-like input,
but use one canonical key builder in the application and reserve namespaces:

```text
cache:http:v2:<fingerprint>
checkpoint:import:v3:<run-id>
lease:import:v1:<run-id>
```

Include the value-schema version in the namespace or envelope. Do not store
tokens, passwords, or secret response bodies merely because a driver is local.

A TypeScript generic constrains callers; it does not validate data loaded from
disk, a remote store, an older application version, or another process:

```ts
const storage = createStorage({
  driver: fsDriver({
    base: config.stateDirectory,
    noClear: true,
  }),
});

const checkpoints = prefixStorage<CheckpointType>(storage, "checkpoint:import:v3");
const raw: unknown = await checkpoints.getItem(runId);

if (raw !== null) {
  const parsed = CheckpointSchema.safeParse(raw);
  if (!parsed.success) {
    throw new InvalidCheckpoint({ cause: parsed.error, runId });
  }
}
```

`CheckpointType`, `CheckpointSchema`, and `InvalidCheckpoint` are application-owned.
The schema must reject incompatible request identity, not silently coerce it.

### Mounts and prefixes

`storage.mount(base, driver)` routes keys with the matching normalized prefix to
that driver; more-specific mountpoints take precedence. An unmounted key uses
the default driver. `storage.unmount(base, dispose)` defaults to disposing the
removed driver. The root mount cannot be unmounted.

```ts
const storage = createStorage();
storage.mount(
  "checkpoint:import",
  fsDriver({ base: config.checkpointDirectory, noClear: true }),
);
storage.mount(
  "cache:http",
  memoryDriver(),
);

await storage.setItem("checkpoint:import:run-42", checkpoint);
await storage.setItem("cache:http:job-42", cachedResponse);
```

This example deliberately gives checkpoints and cache different owners. The
memory mount does not become durable because another mount uses the filesystem.
Use `getMount()` and `getMounts()` in diagnostics/tests when a key could route to
the wrong backend.

`prefixStorage(storage, base)` provides a smaller typed view; it is namespacing,
not isolation. The underlying driver, lifecycle, consistency, and permissions
are unchanged.

### Stable and experimental operations

The stable 1.17.5 storage surface includes `hasItem`, `getItem`, `setItem`,
`removeItem`, `getMeta`, `setMeta`, `removeMeta`, `getKeys`, `clear`, `dispose`,
`mount`, `unmount`, `getMount`, `getMounts`, `watch`, and `unwatch`, plus short
aliases such as `get`, `set`, `has`, `del`, and `remove`.

In the 1.17.5 declarations, these are explicitly experimental:

- `getItems` and `setItems`;
- `getItemRaw` and `setItemRaw`.

Do not make an experimental batch/raw API part of a stable public library
contract without pinning the version and owning a compatibility adapter.

The internal type is named `TransactionOptions`, but it is an open option bag
passed to drivers. That name does not establish begin/commit/rollback,
compare-and-set, multi-key atomicity, serializability, or exactly-once behavior.
The core `setItems` fallback performs writes in parallel, and a driver-specific
batch method still has only that driver's guarantees.

### Driver capability contract

The core `Driver` requires `hasItem`, `getItem`, and `getKeys`. Mutation,
metadata, raw, batch, watch, clear, and dispose methods are optional. The driver
may expose `flags.maxDepth` and `flags.ttl`, its original `options`, and a native
instance through `getInstance`.

Capability-check the actual driver at construction time when the application
requires a feature. In the verified 1.17.5 core, a normal `setItem` returns
without writing if the driver has no `setItem`; some read-only options also make
driver mutations no-ops. A resolved promise is not proof that state changed.
For critical state, write, read back, and verify identity/version at the claimed
consistency guarantee.

Representative verified drivers:

| Driver | Exact import/options | Guarantees to avoid inventing |
|---|---|---|
| memory | default or `unstorage/drivers/memory` with no options | process-local `Map`; `dispose()` clears it; no restart durability |
| fs | `fsDriver({ base, ignore?, readOnly?, noClear?, watchOptions? })` | colon keys map to paths; rejects `..` key segments; `readOnly` mutations and `noClear` clearing are no-ops; watch uses Chokidar |
| fs-lite | `fsLiteDriver({ base?, ignore?, readOnly?, noClear? })` | smaller filesystem surface; do not assume watch parity with `fs` |
| redis | `redisDriver({ url?, host?, cluster?, clusterOptions?, base?, ttl?, scanCount?, preConnect? })` plus `ioredis` peer | per-item/default TTL in seconds; key enumeration uses `SCAN`; no multi-key transaction is exposed by the storage API |
| Deno KV | `denoKvDriver({ base?, path?, openKv?, ttl? })` plus `@deno/kv` peer as required by this package line | backend is Deno KV, but the adapter surface does not expose Deno atomic operations |
| HTTP | `httpDriver({ base, headers? })` | maps storage operations to its HTTP protocol; not a generic REST contract or offline store |

`preConnect` in the verified Redis driver initializes inside a `try/catch` that
writes a failure with `console.error`. In a LogTape-only CLI, avoid relying on
that path for lifecycle reporting; initialize/health-check the native client at
an owned component or verify a later operation and map the error through the
CLI's diagnostic transport.

Driver options and peer ranges are version-sensitive. The table is not a reason
to pass every option supported by the native backend through configuration.
Expose only product-owned, schema-validated choices.

### Metadata, TTL, watch, and disposal

`getMeta()` combines native driver metadata with custom metadata stored under a
`$`-suffixed item unless `nativeOnly` is requested. Native fields and TTL support
vary by driver. Do not use an `mtime`, `ttl`, or custom metadata field for lease
correctness until the backend's atomic update and clock semantics are proven.

`watch(callback)` returns an async-compatible unwatch function. If a driver has
no native watcher, the core can emit changes caused through the same storage
instance; it cannot observe external processes changing that backend. A watch
event contains only `"update" | "remove"` and a key. It is not a durable event
stream, replay log, or guaranteed exactly-once notification.

Always call `storage.dispose()` from the composition root. It disposes mounted
drivers and clears the default memory driver's data. Disposing a storage is not
equivalent to flushing application work unless the selected driver explicitly
documents such a contract.

### Snapshots and custom drivers

`snapshot(storage, base)` enumerates keys and reads them in parallel.
`restoreSnapshot(storage, snapshot, base)` writes entries in parallel. The
snapshot does not include a transaction scope, metadata protocol, or
concurrent-writer exclusion. Use it for controlled fixtures, migrations under a
lock, or best-effort cache transfer, not as a database backup or crash-consistent
checkpoint.

Define a custom driver only to adapt a backend whose semantics are understood.
This in-memory example has no persistence or namespace option; the storage
instance owns key normalization and any mounted prefix.

```ts
/** Creates a process-local driver whose values are discarded on disposal. */
export const customDriver = defineDriver((): Driver => {
  // Normal storage writes pass serialized strings to the driver.
  const values = new Map<string, string>();

  return {
    name: "example",
    /** Checks this map without inventing a value for a missing key. */
    hasItem(key) {
      return values.has(key);
    },
    /** Returns the serialized value or the protocol's null sentinel. */
    getItem(key) {
      return values.get(key) ?? null;
    },
    /** Replaces one serialized value in this process only. */
    setItem(key, value) {
      values.set(key, value);
    },
    /** Removes one value; repeated removal has no additional effect. */
    removeItem(key) {
      values.delete(key);
    },
    /** Lists keys under a normalized prefix; omission lists the whole map. */
    getKeys(base = "") {
      return [...values.keys()].filter((key) => key.startsWith(base));
    },
    /** Removes the requested prefix without touching other keys. */
    clear(base = "") {
      for (const key of values.keys()) {
        if (key.startsWith(base)) values.delete(key);
      }
    },
    /** Releases all values when the owning storage closes. */
    dispose() {
      values.clear();
    },
  };
});
```

The normal driver `setItem` receives the core's serialized string, not the
original object. Normalize keys to the package convention, release watchers and
handles in `dispose`, expose native capabilities only when the backend actually
has them, and add real backend integration tests. A custom driver is an adapter,
not a place to simulate unsupported transactions.

