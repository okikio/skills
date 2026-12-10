# Integrate and verify fetch and state

Integration recipes, excluded guarantees, failure signatures, tests and source freshness.

Read the [guide index](../unjs-fetch-state.md) to select adjacent decisions. The
[shared quality contract](../../../../guides/software-quality.md) owns common engineering obligations.
Use the target project's current instructions and selected tools.

Read the [scope and evidence limit](fetch.md#version-and-evidence-limit) first.
Package names do not establish network, durability, identity or lifecycle
guarantees. Load the adjacent owner when a request, cache or hook crosses it.

## Integration patterns

### HTTP cache with validated values

1. application normalizes request and authorization scope.
2. ohash fingerprints a versioned non-secret identity.
3. unstorage reads cache value.
4. runtime schema validates cached envelope and expiry.
5. ofetch performs a signal-bound, explicitly retried request on miss.
6. runtime schema validates remote response.
7. unstorage writes through a driver with proven retention semantics.
8. LogTape records redacted cache/request outcome.

Do not assume every driver honors `ttl`. Store an application expiry in the
validated envelope when expiry correctness must be portable, and treat backend
TTL as cleanup optimization unless its semantics were verified.

Avoid a cache stampede with an application-owned single-flight or lease. Neither
`ohash` nor `unstorage` gives cross-process compare-and-set through the generic
surface.

### Resumable import

1. CLI validates request and resolves source identity.
2. ohash produces versioned request fingerprint.
3. unstorage loads and schema-validates committed checkpoint.
4. application rejects incompatible fingerprint/version.
5. ofetch resumes from the remote cursor with one composed signal.
6. domain commit succeeds.
7. checkpoint advances after commit, never before.
8. reconciliation proves ambiguous external effects.

This can support application recovery only when the selected driver survives the
claimed failure, writes meet the required consistency guarantee, domain effects
are idempotent or reconcilable, and crash tests prove the order. Calling the
state a checkpoint does not make it durable.

### Extensible fetch lifecycle

Keep transport and product extension separate:

- use `ofetch` interceptors for transport-local request/response mechanics;
- use Hookable for documented application extension points;
- pass a projected immutable payload to product hooks;
- do not register the same concern in both systems;
- map hook and transport failures through the command's one public error owner.

For example, an `import:before-commit` product hook should not mutate
`FetchOptions`; an `onRequest` transport interceptor should not decide whether a
domain import may commit.

### Shutdown

At the composition root:

1. signal stops new work.
2. active fetches observe the composed signal.
3. hook registration closes to new extensions.
4. bounded in-flight hooks settle or cancel.
5. committed state is flushed/verified according to driver contract.
6. unstorage.dispose() releases mounted drivers.
7. network dispatcher/client resources close.
8. LogTape sinks dispose last.

Do not call `process.exit()` before asynchronous disposal. Bound shutdown and
report which resources were closed, timed out, or left ambiguous.

## Exclusions and non-capabilities

Do not use these packages as substitutes for:

- runtime response/config/checkpoint schemas;
- an OAuth, signing, secret-storage, or credential-refresh implementation;
- a transactional database or compare-and-set API;
- a durable queue, event log, workflow engine, or Temporal service;
- exactly-once effects;
- distributed leases without backend atomic operations and clock policy;
- a cryptographic MAC, password hash, signature, or integrity proof;
- a plugin loader, permission sandbox, module integrity system, or dependency
  injection architecture;
- stable CLI result/diagnostic transport;
- domain retry, reconciliation, and recovery policy.

Choose native `fetch` when the application does not need `ofetch` parsing,
retry, base/query, raw-response, or interceptor behavior. Choose a direct backend
client when unstorage hides a required transaction, conditional write, streaming,
query, or consistency primitive. Choose Web Crypto or a reviewed security
construction when an adversary is in the threat model. Choose explicit service
interfaces instead of Hookable when extension cardinality is known and ordered.

## Failure signatures

| Signature | Likely cause | Next verification |
|---|---|---|
| Request ignores configured deadline | `signal` and `timeout` supplied together under ofetch 1.5.1 | Inspect options at the adapter and test composed cancellation with a stalled server |
| Mutation runs twice | numeric ofetch retry enabled for a payload method | Capture attempts and prove remote idempotency/reconciliation |
| 404 is treated as valid data | `ignoreResponseError` suppressed status mapping | Test status matrix and require explicit expected-status policy |
| Typed response fails later | generic type asserted without runtime parse | Fetch `unknown` and validate hostile fixtures |
| Secret appears in diagnostics | complete FetchError/options/body or hook payload logged | Test redaction and project logged properties |
| Checkpoint vanishes after restart | default memory or other process-local driver | Kill the process and resume from the installed artifact |
| Write resolves but value is unchanged | driver lacks `setItem` or uses `readOnly` no-op | Read back through a fresh driver instance and verify identity |
| Clear reports success but data remains | filesystem driver has `noClear` or read-only policy | Exercise clear under selected options and assert retained keys |
| Watch misses external change | driver has no native watcher or only same-instance events observed | Change backend from another process/client |
| Batch partially applies | experimental batch/fallback has no atomic contract | Inject failure at each write and inspect all keys |
| Snapshot mixes generations | concurrent writes during enumerate/read | Run snapshot under concurrent mutation and use backend-native backup if required |
| TTL never expires | selected driver ignores TTL options | Inspect driver flags/source and test real elapsed expiry |
| Resume accepts a different request | fingerprint omits tenant/input/version | Mutate each material field and assert rejection |
| Stable data becomes unreachable after upgrade | persisted ohash output changed across major/version | Run golden vectors and version the key algorithm |
| Later hook never runs | earlier sequential hook rejected | Assert ordering and select fail-fast versus collection policy |
| Parallel hooks leave partial effects | one Promise.all branch rejected after another committed | Inject per-handler failure and add compensation or serialize |
| Raw console output bypasses LogTape | Hookable debugger/deprecation or Redis `preConnect` path used | Capture stdout/stderr on all error/deprecation paths |
| Typecheck rejects Hookable helper | copied v6 `HookableCore`, `clearHook`, or `callHookWith` shape into v5 | Inspect installed declaration and keep version adapter local |
| Alpha package behaves differently | stable manual applied to ofetch/unstorage 2 alpha | Inspect exact alpha exports/source and write a separate migration plan |

## Testing and verification

### Version and export verification

Run against the repository's package manager and lockfile. Useful independent
checks are:

```bash
npm view ofetch dist-tags --json
npm view unstorage dist-tags --json
npm view ohash dist-tags --json
npm view hookable dist-tags --json
```

For reproducible source inspection, fetch the exact package version, record its
registry integrity, and inspect the packaged `package.json`, declarations,
README, and implementation. Do not inspect `main` and assume it matches a lock.

Typecheck exact imports in the owning workspace package. Verify the selected
runtime and packaged CLI, not only an editor language server.

### ofetch tests

Use a local controlled HTTP server and assert:

- JSON, text, binary, empty, malformed, and schema-invalid responses;
- 2xx and every mapped 4xx/5xx class;
- actual attempt count for safe and payload methods;
- retry delay/deadline interaction;
- root cancellation, deadline cancellation, and cancellation during retry
  delay;
- headers/query/baseURL without logging credentials;
- `onResponse`/`onResponseError` order and `ignoreResponseError` behavior;
- `raw` headers plus `_data` parsing;
- stream cancellation and reader cleanup;
- proxy/dispatcher behavior only in the runtime that owns it.

### unstorage tests

Run the same contract suite for every supported driver, plus driver-specific
checks:

- missing item is `null` and `undefined` writes remove;
- value round trip followed by runtime schema validation;
- canonical keys, mount precedence, prefix views, and traversal rejection;
- read-only/no-clear behavior;
- batch partial failure and lack of assumed atomicity;
- metadata and TTL only where documented;
- same-instance and external-process watch behavior;
- process kill/restart at each checkpoint commit point;
- corrupted and old-version values;
- optional peer missing, authentication failure, network partition, and
  permission denial;
- unmount and final disposal leave no open handles;
- read-back from a fresh client proves a critical write.

### ohash tests

Maintain golden vectors per fingerprint version and package version. Prove:

- object key ordering behaves as expected for the normalized input;
- every material field changes the fingerprint;
- presentation-only fields do not when intentionally excluded;
- old checkpoint/cache keys remain readable or are deliberately invalidated;
- no secret or low-entropy sensitive value is exposed through a public hash;
- `diff` diagnostics are redacted before rendering.

Golden vectors detect compatibility changes; they do not prove collision
resistance for the serializer or make the construction secure.

### Hookable tests

Assert:

- registration order and sequential awaiting;
- fail-fast rejection and which later handlers did not run;
- parallel partial effects and the chosen policy;
- unregister, `hookOnce`, bulk add/remove, and shutdown cleanup;
- signal/timeout propagation in every async handler;
- reentrant calls and recursive hook policy;
- typed payload plus runtime validation at external plugin interfaces;
- no `console.*` output on production paths;
- compatibility against every supported installed major.

Do not run a broad Markdown formatter as part of these checks. Preserve authored
reference layout and inspect the focused diff.

## Sources and freshness

Verified 2026-07-17 from primary package artifacts and official documentation:

- `ofetch@1.5.1` registry artifact:
  <https://registry.npmjs.org/ofetch/-/ofetch-1.5.1.tgz>, integrity
  `sha512-2W4oUZlVaqAPAil6FUg/difl6YhqhUR7x2eZY4bQCko22UXg3hptq9KLQdqFClV+Wu85UX7hNtdGTngi/1BxcA==`.
- Official ofetch repository/tag and v1 documentation line:
  <https://github.com/unjs/ofetch/tree/v1.5.1> and
  <https://github.com/unjs/ofetch/tree/v1>.
- `unstorage@1.17.5` registry artifact:
  <https://registry.npmjs.org/unstorage/-/unstorage-1.17.5.tgz>, integrity
  `sha512-0i3iqvRfx29hkNntHyQvJTpf5W9dQ9ZadSoRU8+xVlhVtT7jAX57fazYO9EHvcRCfBCyi5YRya7XCDOsbTgkPg==`.
- Official unstorage guide and custom-driver contract:
  <https://unstorage.unjs.io/guide> and
  <https://unstorage.unjs.io/guide/custom-driver>.
- `ohash@2.0.11` registry artifact:
  <https://registry.npmjs.org/ohash/-/ohash-2.0.11.tgz>, integrity
  `sha512-RdR9FQrFwNBNXAr4GixM8YaRZRJ5PUWbKYbE5eOsrwAjJW0q2REGcf79oYPsLyskQCZG1PLN+S/K1V00joZAoQ==`.
- Official ohash v2.0.11 source and migration line:
  <https://github.com/unjs/ohash/tree/v2.0.11>.
- `hookable@6.1.1` registry artifact:
  <https://registry.npmjs.org/hookable/-/hookable-6.1.1.tgz>, integrity
  `sha512-U9LYDy1CwhMCnprUfeAZWZGByVbhd54hwepegYTK7Pi5NvqEj63ifz5z+xukznehT7i6NIZRu89Ay1AZmRsLEQ==`.
- Official Hookable v6.1.1 source:
  <https://github.com/unjs/hookable/tree/v6.1.1>.
- Historical version scope: CLI, application, auth-integration, site, and motion
  lockfile reviews from 2026-07-17, adapted into the anonymized graph examples
  above. Verify the active lockfile and consumer imports before adoption.

Freshness limitations:

- npm dist-tags and official `main` documentation can change after the review
  date; exact-version package artifacts control the examples above.
- the stable `ofetch` and `unstorage` examples do not describe their v2 alpha
  lines.
- only representative unstorage drivers were inspected in detail; verify the
  exact selected driver, peer package, and backend behavior.
- package presence in historical example locks is not evidence that application code uses
  the package directly or relies on the behavior documented here.
- no claim is made that a generic storage driver supplies transactions,
  compare-and-set, durable watches, or workflow recovery without backend-level
  proof.
