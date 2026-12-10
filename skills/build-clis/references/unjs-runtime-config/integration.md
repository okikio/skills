# Integrate and verify runtime configuration

Complete integration patterns, failure signatures, semantic tests and source freshness.

Read the [guide index](../unjs-runtime-config.md) to select adjacent decisions. The
[shared quality contract](../../../../guides/software-quality.md) owns common engineering obligations.
Use the target project's current instructions and selected tools.

Read the [dated version evidence](loading.md#verified-versions-and-evidence-limit)
first. Load [application merge policy](../c12-defu.md) for field semantics and
provenance, and [output ownership](../output.md) when a dependency writes diagnostics.

## Complete integration patterns

### Trusted TypeScript config in a monorepo CLI

1. invocation cwd.
2. pkg-types returns workspace candidates and manifest evidence.
3. repository instructions select the owning package/root.
4. pathe resolves the explicit config under that root.
5. lexical and canonical containment checks pass.
6. c12 loads one required config with RC/package/dotenv/env disabled.
7. custom jiti import evaluates the trusted TypeScript module.
8. c12 inheritance is disabled or restricted by declared policy.
9. every authored layer is schema-validated.
10. defu custom merger resolves explicit field semantics.
11. sparse-patch schema rejects loader metadata and operation objects.
12. runtime schema applies defaults once.
13. command receives runtime config plus config/layer provenance.

Tests must cover a nested package invocation, an explicit missing file, a
config outside the root, a module with side effects, a bad default export,
array replacement, atomic union replacement, and both c12 lines if both remain
supported.

### Human-authored JSONC config

1. read original text.
2. confbox parseJSONC with error collection.
3. reject every syntax error.
4. authored schema validation.
5. application mutation on a copy.
6. runtime/sparse schema validation.
7. show lossiness and exact diff.
8. approved atomic write.
9. public c12 resolver reload.
10. compare effective config and provenance.

Because comments and trailing commas are not preserved, do not call this a
source-preserving edit. If preserving comments is a requirement, select an AST
editor that supports the exact format and verify it with fixtures.

### Config-derived endpoint

1. c12/confbox/jiti yields unknown config value.
2. URL schema accepts an absolute allowed scheme.
3. native URL parses the authority.
4. ufo encodes application path/query components.
5. native URL resolves against the approved base.
6. origin/network policy validates the result.
7. original and canonical forms remain distinct.
8. redacted diagnostic records the approved destination class.

Never feed an unvalidated config URL into a fetch client merely because ufo
parsed or normalized it.

## Failure signatures

| Signature | Likely cause | Next inspection |
| --- | --- | --- |
| Required config cannot be resolved | `configFileRequired` is true but the base/path or extension does not resolve | Log the redacted resolved candidate and inspect c12's `configFile`/`_configFile` for the installed version |
| TypeScript config loads on one runtime only | Native import succeeded in one environment while another needed jiti or a different syntax transform | Pin jiti, inspect `jitiOptions`/custom import, and execute both runtime paths |
| Config code runs twice | Module cache disabled, watch reload, or multiple jiti instances/loaders | Trace loader instance and cache ownership; make side effects idempotent or remove them |
| jiti debug lines bypass LogTape | `debug` or `JITI_DEBUG` enabled | Disable it or explicitly adapt/isolate output before claiming a sole transport |
| Unexpected `.toolrc` values | c12 generated an RC name because `rcFile` was not false | Make the RC source policy explicit and report provenance |
| Test/production values appear unexpectedly | `envName` defaulted from `NODE_ENV` | Pass `envName: false` or a validated explicit environment |
| Network or package installation occurs during config load | c12 `extends` reached giget or an install-enabled source | Disable extends/giget, pin presets, and audit source options before loading |
| Watch mode fails to start | c12 v4 optional `chokidar` peer is absent | Install/pin the peer only if watch is a supported capability |
| Watcher object is a promise or fields are undefined | `watchConfig()` was not awaited | Follow the installed declaration, not the faulty README snippet |
| Reload warning bypasses structured diagnostics | c12 watcher emitted internal `console.warn()` | Isolate/adapt the dependency or document and test the exception |
| Array contains inherited and authored entries | defu concatenated arrays | Add a field-specific replace/operation rule and a conflict test |
| Discriminated union contains fields from two variants | defu recursively merged an atomic union | Replace the complete union at its exact path |
| `null` did not clear a value | defu skips nullish higher-priority values | Add an explicit clear operation or choose a patch algebra that defines deletion |
| “Strict JSON” accepted `TRUE`, `NaN`, or `undefined` | `safeDestr()` was mistaken for exact JSON | Use exact JSON parsing and a runtime schema |
| A warning appears while parsing an untrusted scalar | loose destr dropped a suspicious key | Use strict parsing and map the error through the output owner |
| Malformed JSONC becomes `{}` or a partial object | confbox parse errors were not collected and rejected | Pass `errors`, reject non-empty results, and test malformed fixtures |
| Comments disappear after a config edit | confbox serialization is not a lossless AST round trip | Restore the original, disclose lossiness, or use a verified format-specific editor |
| Package metadata stays stale after mutation | pkg-types global/read cache was enabled | Use an invocation-scoped cache and invalidate the changed path |
| Package file is truncated after interruption | pkg-types direct write was treated as atomic | Use an application-owned temp-file, sync, rename, and recovery policy |
| Operation runs at the wrong monorepo root | `findWorkspaceDir()` heuristic found an outer marker | Reconcile markers with workspace membership, instructions, and requested scope |
| Path passes string containment but escapes through a symlink | pathe resolves lexical strings only | Canonicalize the existing root/parent with host filesystem APIs and address races |
| Windows path comparisons differ from display output | pathe normalized separators while another layer used native/canonical form | Select one internal identity and test drive, UNC, case, and separator behavior |
| `isScriptProtocol(fullURL)` returns false | ufo 1.6.4 expects the protocol token, despite its README example | Parse first and call `isScriptProtocol(parsed.protocol)`, then apply an allowlist |
| Signed URL or cache key changes after cleanup | ufo normalization changed encoding or slash identity | Preserve the original; use only the product's versioned canonicalization |

## Testing and verification

### Version and export verification

Record the owning manifest and lockfile result, then inspect exact artifacts:

```bash
npm view jiti version dist-tags
npm view c12 version dist-tags peerDependencies
npm view defu version
npm view destr version
npm view confbox version
npm view pkg-types version
npm view pathe version
npm view ufo version
```

For reproducible source inspection, use the versioned published tarball or a
matching immutable repository tag. Verify imports with the project's own
typechecker; do not infer exports from a website navigation list.

### Resolver matrix

Exercise the application resolver, not only each library:

| Axis | Required cases |
| --- | --- |
| invocation | workspace root, nested package, outside repository, symlinked path |
| source | missing explicit file, TS module, JSON, malformed JSONC, YAML/TOML if supported |
| c12 policy | RC disabled/enabled, package field disabled/enabled, env disabled/named, extends disabled/local/remote-denied |
| jiti | native success, transform fallback, cache on/off, bad export, thrown side effect |
| merge | scalar conflict, nested object, replace/append/prepend array, atomic union, explicit clear |
| validation | bad authored layer, bad merged sparse patch, defaulted runtime config |
| mutation | dry run, rejected consent, validation failure, interrupted write, reload |
| output | stdout result remains clean, diagnostics redacted, dependency warnings accounted for |

### Package-specific executable checks

At the verified versions, smoke tests should prove at least:

| Probe | Observed result or required interpretation |
| --- | --- |
| `defu({ items: ["high"] }, { items: ["low"] })` | `{ items: ["high", "low"] }` |
| `defu({ value: null }, { value: 1 })` | `{ value: 1 }` |
| `safeDestr("TRUE")` | `true` |
| `parseJSONC(malformed, { errors })` | A returned value does not prove success; reject reported syntax errors. |
| `withQuery("/x?a=1", { a: 2, b: "ok" })` | `"/x?a=2&b=ok"` |
| `isScriptProtocol("javascript:alert(1)")` | `false` in the inspected ufo 1.6.4 API |
| `isScriptProtocol(parseURL("javascript:alert(1)").protocol)` | `true` in the inspected ufo 1.6.4 API |

These outputs were executed against the version-pinned npm packages while
writing this reference. Keep them as regression expectations only for the
pinned versions; rerun them when versions change.

### Completion standard

Do not report this subsystem verified until:

1. installed versions and optional peers are known;
2. the public resolver passes the source/precedence matrix;
3. every loaded value crosses a runtime schema;
4. merge decisions pass field-specific conflict tests;
5. config edits pass recovery and reload tests;
6. path and URL policies pass adversarial cases;
7. dependency-originated stdout/stderr is observed and reconciled with the
   CLI output contract;
8. the actual command uses the resolved config successfully.

## Sources and freshness

The recorded 2026-07-17 review used primary published artifacts and historical project source.

- jiti 2.7.0: [official repository](https://github.com/unjs/jiti),
  [published tarball](https://registry.npmjs.org/jiti/-/jiti-2.7.0.tgz).
- c12 4.0.0-beta.5: [official repository](https://github.com/unjs/c12),
  [published tarball](https://registry.npmjs.org/c12/-/c12-4.0.0-beta.5.tgz).
- c12 3.3.4 comparison line: npm `3x` tag and
  [published tarball](https://registry.npmjs.org/c12/-/c12-3.3.4.tgz).
- defu 6.1.7: [official repository](https://github.com/unjs/defu),
  [published tarball](https://registry.npmjs.org/defu/-/defu-6.1.7.tgz).
- destr 2.0.5: [official repository](https://github.com/unjs/destr),
  [published tarball](https://registry.npmjs.org/destr/-/destr-2.0.5.tgz).
- confbox 0.2.4: [official repository](https://github.com/unjs/confbox),
  [published tarball](https://registry.npmjs.org/confbox/-/confbox-0.2.4.tgz).
- pkg-types 2.3.1: [official repository](https://github.com/unjs/pkg-types),
  [published tarball](https://registry.npmjs.org/pkg-types/-/pkg-types-2.3.1.tgz).
- pathe 2.0.3: [official repository](https://github.com/unjs/pathe),
  [published tarball](https://registry.npmjs.org/pathe/-/pathe-2.0.3.tgz).
- ufo 1.6.4: [official repository](https://github.com/unjs/ufo),
  [published tarball](https://registry.npmjs.org/ufo/-/ufo-1.6.4.tgz).
- Historical CLI review, adapted into anonymized manifest, configuration
  resolver, merge, and test owners under `packages/config`.
- Historical ClickHouse tooling review, adapted into an anonymized loader
  example for jiti/c12 loading followed by schema validation.

Freshness rules:

- recheck c12 before every update while the selected v4 line remains beta;
- recheck package exports and declarations rather than relying on README code;
- rerun the ufo protocol smoke case until its README and runtime agree;
- rerun confbox malformed JSONC behavior and comment-loss fixtures on update;
- rerun jiti default-export, cache, and runtime-fallback tests on update;
- keep c12 3 and c12 4 expectations separate wherever both resolve in one
  workspace;
- label any API not present in the installed declarations as unresolved rather
  than reconstructing it from ecosystem familiarity.
