# Mutate and verify configuration safely

Mutation policy, validation stages, testing, failure signatures, extension checks and sources.

Read the [guide index](../c12-defu.md) to select adjacent decisions. The
[shared quality contract](../../../../guides/software-quality.md) owns common engineering obligations.
Use the target project's current instructions and selected tools.

Read [version and ownership evidence](loading.md#evidence-and-version-lines)
first. Load [the runtime/config cluster](../unjs-runtime-config.md) when module
loading, syntax formats, package metadata, filesystem paths or URLs also change.

## Configuration mutation

Use configuration mutation only with explicit target and consent:

1. select the owned project or user file;
2. parse and validate its authored shape;
3. build the intended patch;
4. show a diff for `--dry-run` and interactive review;
5. write atomically;
6. preserve source style where practical;
7. reload through the public resolver;
8. report the exact changed path.

Use c12 creation/update hooks where supported. Use `magicast` for
source-preserving TypeScript/JavaScript edits and `confbox` for structured
formats such as JSONC/YAML/TOML. Do not apply a JSON serializer to a TypeScript
config or discard comments in a user-authored file without authorization.

`rc9` can own XDG-aware user RC reads/writes. Keep user config distinct from
project config and document their precedence and uninstall/preservation policy.

## Validation stages

Validate retained source layers, not only c12's final merged object. A malformed
scalar export can be hidden or collapsed during generic merging.

Use this order:

| Value being checked | Owning schema |
| --- | --- |
| Each authored export | Authoring schema |
| Merged and lowered operations | Resolved sparse patch schema |
| Defaults and transformations | Complete runtime schema |

Never pass authoring operation objects to source adapters. Use strict schemas to
reject unknown keys unless extension fields are deliberately supported.

Keep external source errors distinct:

- explicit config file missing;
- unsupported extension/format;
- evaluation/import failure;
- invalid factory return;
- cyclic or failed `extends`;
- malformed layer value;
- invalid merged patch;
- invalid complete runtime config.

Render the layer path and schema issue path without leaking secrets.

## Testing strategy

Test three stages:

1. merger unit tests: generic pair orientation, field exceptions, immutability,
   operations, arrays, and atomic unions;
2. public resolver tests: valid public authoring shapes, source precedence,
   defaults, provenance, and strict output;
3. c12 integration fixtures: real file discovery, formats, extends, environment
   layers, factories, malformed exports, and exact version behavior.

Required matrix:

- missing versus `false`, `0`, empty string, and empty array;
- ordinary nested object contribution from three layers;
- plain array replacement and empty-array clearing;
- replace/append/prepend with and without inheritance;
- operation-on-operation across file, environment, and CLI;
- atomic union branch changes;
- no input aliasing;
- defaults applied once after merge;
- explicit file required/missing;
- nested extends and path resolution;
- dynamic factory evaluated once;
- malformed scalar, array, and unknown-key exports;
- layer list, winner, shadowed value, and operation provenance;
- help/version behavior when config is invalid;
- c12 3 versus c12 4 behavior if both are supported.

Run type checking against the public types. defu's generic callback commonly
exposes `string | symbol` keys; use `String(key)` in diagnostics and isolate
indexed writes.

## Failure signatures

| Symptom | Likely cause | Corrective action |
|---|---|---|
| `$append` reaches runtime | Standalone operation was not normalized | Resolve operations after low-to-high traversal and validate patch |
| CLI append drops file values | Layers evaluated high-to-low | Reverse traversal and apply one higher layer at a time |
| Plain arrays concatenate | Inherited defu default was not overridden | Add explicit array replacement branch |
| Empty array fails to clear | Truthiness/missing logic treats it as absent | Distinguish `undefined` from valid empty values |
| Union contains fields from two variants | Recursive merge crossed atomic branch | Add precise path replacement |
| Factory side effect occurs twice | Source context and handler both reload c12 | Load once at composition root and reuse result |
| Defaults override an authored lower value | Patch schema injected defaults per layer | Keep sources sparse; default final runtime schema once |
| `config explain` lacks actual winners | Provenance discarded during merge | Track field contributions while resolving |
| `config files` shows one file | Only `_configFile` retained | Normalize all c12 layer metadata |
| Malformed scalar becomes empty config | Only final c12 result was validated | Validate retained source layers before normalization |
| Output mutates when input array changes | Merger retained caller reference | Clone arrays/operation payloads |
| TS error on `target[key]` | Generic defu indexed assignment | Use one documented mutation adapter |
| Config works on one package only | c12 major/prerelease lines diverge | Pin owner and run version-specific fixtures |
| `.env` winner differs by command | Multiple loaders own same environment setting | Create one source algebra and visible precedence |
| Remote preset changes without lock update | Mutable `extends` trust transition | Pin installed preset or require integrity/cache policy |

## Extension checklist

For each new field:

1. classify it as scalar, recursive object, plain array, operation array, atomic
   union, or specialized value;
2. add it to the authored schema;
3. add the normalized field to the sparse patch without defaults;
4. add the runtime field and defaults/transforms;
5. define `undefined`, `null`, falsy, empty, and deletion semantics;
6. define source precedence and enabled sources;
7. add a path-specific merger rule only when necessary;
8. add provenance rendering and redaction policy;
9. test one, two, and three conflicting layers through real c12 files;
10. confirm no authoring syntax reaches a runtime consumer.

For each new array operation, define behavior with no inherited array, order,
duplicates, immutability, serialization, provenance, and final-schema validity.
Reject operations whose semantics cannot be explained consistently in
TypeScript and JSONC.

## Sources and freshness

- Portable contract guidance: [configuration](../config.md) and [CLI architecture](../architecture.md).
- Historical source scope: configuration and CLI reviews from 2026-07-17 and
  2026-07-22, adapted here into an anonymized resolver example.
- c12 official source: <https://github.com/unjs/c12>, discovery pointer for current loader APIs and version history.
- defu official source: <https://github.com/unjs/defu>, discovery pointer for current merger callback behavior.
- jiti official source: <https://github.com/unjs/jiti>, discovery pointer for loader/runtime behavior.

Historical version scope: the resolver example used c12 3.3.4 and
4.0.0-beta.5, defu 6.1.7, and jiti 2.7.0. The recorded two-merger review concerned
c12 4 beta. This example does not prove current behavior. Verify layer metadata,
callback orientation, and both mergers with the active installed version.
