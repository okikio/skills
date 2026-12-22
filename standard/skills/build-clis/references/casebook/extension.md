# Extend a field through diagnostics

Field-extension cutover, result writers, optional LogTape diagnostics, and redaction.

Read the [guide index](../casebook.md) to select adjacent decisions. The
[shared quality contract](../../../../guides/software-quality.md) owns common engineering obligations.
Use the target project's current instructions and selected tools.

Read the [casebook scope](map.md#use-this-casebook) before adapting these
historical examples. Select [the library stack](../five-library-stack.md) for
shared handoffs and follow the current project's actual source and runtime.

## Field-extension checklist

Use this whenever adding a flag, env variable, config key, runtime field, output
field, plan field, checkpoint field, or provenance path. Most CLI bugs in this
stack happen because a new field is added in one layer and silently omitted from
another.

### 1. Classify the field before writing code

| Question | If yes | Owner |
|---|---|---|
| Does it change parser/bootstrap behavior before config is valid? | early control | root parser/entrypoint |
| Can it come from CLI, env, config, or default? | source-bearing config | Optique adapter + config resolver + Zod runtime schema |
| Is it a domain target/request input? | domain request | command adapter + domain schema |
| Does it alter output transport or shape? | result/diagnostic selector | awaited result writer and selected diagnostic routes |
| Does it mutate external state? | operation policy input | plan/risk/confirmation schema |
| Does it persist between runs? | state/checkpoint/config location field | storage/path/config adapter |
| Is it secret or sensitive? | secret reference | `SecretSource` + redaction policy |

If the field is source-bearing, fill this map before implementation:

```text
public spelling:
  CLI flags:
  env var:
  config path:
  default documentation:

schemas:
  authored layer:
  sparse patch:
  complete runtime:

merge category:
  scalar | object | plain array | operation array | atomic union

provenance:
  canonical path:
  aliases:
  redaction:

consumers:
  handler:
  source package:
  result/stage/artifact:

tests:
  parser:
  sparse adapter:
  merge:
  defaults:
  provenance:
  subprocess:
```

### 2. Put defaults in the right layer

| Default need | Correct placement | Test oracle |
|---|---|---|
| Help text says what will happen if omitted | Optique documentation metadata such as `documentDefault()` | help contains value; parse output omits field |
| Invocation-local Boolean/output default | Optique `withDefault()` on non-source-bearing control | omitted parse has safe control value; config cannot own it |
| CLI-only expensive/secret/interactive fallback | Optique `deferredValue()` or prompt integration gated by policy | fallback function runs only when handler needs it |
| Runtime config fallback | complete Zod schema `.default()` or `.prefault()` after merge | sparse patch omits field; runtime config contains fallback |
| Transformed default input | Zod `.prefault()` | fallback passes through transform/refinement |
| Malformed recovery | Zod `.catch()` only when recovery is explicit product policy | invalid value produces recovery record or expected fallback |

Do not move a runtime default into Optique because help cannot display it. Fix
the help metadata instead.

### 3. Add schema shapes deliberately

For source-bearing config, three shapes should exist or be consciously rejected:

| Shape | Field form | Defaults? | Validation job |
|---|---|---|---|
| authored layer | sparse values plus optional operation envelopes and c12 controls | no runtime defaults | accept config-file language |
| sparse patch | ordinary sparse values after operations/c12 controls are gone | no runtime defaults | accept CLI/env/file contribution |
| complete runtime | complete normalized values | yes | contract consumed by handlers/source packages |

Example for an operation-capable array:

```ts
/** Validates ordered absolute routes; duplicates remain meaningful to the product. */
const RoutesSchema = z.array(z.url());
/** Accepts exactly one operation so malformed mixed envelopes cannot lose intent. */
const OperationSchema = z.union([
  z.strictObject({
    /** Discards every inherited route, including when this array is empty. */
    $replace: RoutesSchema,
  }),
  z.strictObject({
    /** Places these routes after inherited entries. */
    $append: RoutesSchema,
  }),
  z.strictObject({
    /** Places these routes before inherited entries. */
    $prepend: RoutesSchema,
  }),
]);

/** File syntax before source layers and array operations have resolved. */
const AuthoringSchema = z.object({
  /** Optional route contribution; absence contributes no policy. */
  routes: z.union([RoutesSchema, OperationSchema]).optional(),
});

/** Normalized source contribution with all operation envelopes lowered. */
const PatchSchema = z.object({
  /** Complete route contribution when this source supplies it. */
  routes: RoutesSchema.optional(),
});

/** Executable browser policy after precedence and final defaults. */
const BrowserSchema = z.object({
  /** Resolved workload; an empty array requests no routes. */
  routes: RoutesSchema.default([]),
});
```

### 4. Register merge category and provenance at the same time

Adding the schema without merge/provenance rules is incomplete.

| Field category | Merge behavior | Provenance granularity |
|---|---|---|
| scalar | higher defined wins; preserve false/0/empty string if schema allows it | leaf path |
| ordinary object | recursive per-property merge | leaf paths |
| plain array | higher array replaces; empty clears | owning array path |
| operation array | operation transforms inherited array; lowered to plain array | owning array path plus operation source when explain supports it |
| atomic union | higher object replaces whole variant | union owner path |
| secret reference | merge reference, never secret value | reference path, redacted |

If a field has aliases, add them to the explicit CLI-provenance map while the
parser is changed. Provenance cannot be reliably reconstructed later from the
final value because an explicit CLI value can equal a lower config value.

### 5. Extend Optique as grammar, not config resolver

Optique work for a new field should include:

- canonical long flag and reviewed aliases;
- value parser or `@optique/zod` adapter for one-token validation when useful;
- `negatableFlag()` for tri-state Boolean overrides;
- source-context bindings only when the field truly belongs in env/config;
- help/man/completion metadata and examples;
- parser tests for omitted, explicit, invalid, alias, and source-context cases.

Optique work should not include:

- final runtime defaults for source-bearing config;
- operation-aware merging;
- secret values in argv;
- domain safety policy such as whether an action is severe.

### 6. Extend c12/defu/Zod as a staged resolver

For config-file fields:

1. add authored syntax;
2. add retained c12 layer validation;
3. add sparse patch schema;
4. classify merge behavior;
5. add standalone operation cleanup if operations are supported;
6. apply complete Zod defaults once;
7. add `config show` and `config explain` rendering with redaction.

Do not validate file layers with the complete runtime schema. That applies
defaults too early and makes absent config indistinguishable from authored
values.

### 7. Add output/stage/artifact behavior if the field affects observability

| If field changes... | Update |
|---|---|
| stable stdout result | result schema, renderer, JSON/plain fixtures |
| diagnostics | LogTape category/filter/formatter tests |
| persisted stage JSONL | stage payload schema, writer tests, migration/version note |
| artifact path/content | artifact manifest schema, digest/size/reference fields |
| support bundle/config explain | redaction and provenance rendering tests |

Never prove a field by checking only TypeScript types. A CLI field is public
only when help, parser, source resolution, runtime behavior, and observable
output agree.

### 8. Minimum behavior tests for every source-bearing field

| Behavior | Example assertion |
|---|---|
| no source | runtime default applies after sparse merge |
| config source | config value appears in runtime config and provenance |
| env source | env beats config |
| explicit CLI | CLI beats env/config and provenance says CLI |
| explicit CLI equal to config | final value equals config, but provenance still says CLI |
| omitted CLI | config/env provenance is preserved |
| invalid CLI | parser/schema reports public flag name |
| invalid config | c12/file path and Zod issue path are visible |
| help/default | help shows documented default while parse output stays sparse |
| redaction | sensitive field is hidden in config show/explain/logs |

## LogTape integration details

LogTape gives the CLI one structured observation graph. It does not replace
schemas, config merge, stage writers, or artifact storage.

### What LogTape does for the CLI

| Need | LogTape role |
|---|---|
| Stable stdout, when explicitly selected | isolated raw sink plus a checked completion/failure contract |
| Human diagnostics | pretty/plain stderr sink with levels and categories |
| Machine diagnostics | JSON/JSONL diagnostic sink |
| Redaction | apply a route-specific policy before serialization; prove known secrets are hidden without removing required diagnostic evidence |
| Bootstrap failures | minimal early configuration from raw logging flags |
| Library logging | packages receive loggers or structural logger contracts, not sink setup authority |
| Testability | recorder/test sinks assert category and structured properties |
| Lifecycle | `reset()`/flush/disposal prevents duplicate process-global sinks |

### Result route

Stable results must be pipe-safe. This application-owned `writer` accepts the
whole string or rejects; its caller awaits publication before reporting success.

```ts
/** Publishes one rendered result after the caller applies its disclosure policy. */
export async function printResult(value: unknown, json: boolean, human: string): Promise<void> {
  const result = json ? `${JSON.stringify(value, null, 2)}\n` : `${human}\n`;
  await writer.write(result);
}
```

If LogTape is selected for result transport, isolate its category:

```ts
/** Raw-result route; the owning adapter also observes buffered write failures. */
const resultRoute = {
  category: ["project", "result"],
  sinks: ["result"],
  parentSinks: "override",
};
```

If `parentSinks` is omitted or equivalent isolation is absent, JSON output can
inherit diagnostic prefixes and break automation.

Isolation does not prove delivery. The result adapter must also report sink
failure and bound queued records; otherwise use the awaited writer directly.
See [result isolation](../logtape.md#stable-result-isolation).

### Diagnostic route

Diagnostics should carry structured properties:

```ts
getProgramLogger("cli", "entrypoint").error("{message}", {
  error,
  message: `Config failed: ${error.message}`,
  command,
});
```

Do not stringify the entire error/config/result before redaction. Field-based
redaction must see nested keys such as `authorization`, `password`, `cookie`,
`token`, and secret URLs before formatting.

### Bootstrap failure route

Some failures occur before the full parser or loaded config exists. The example
uses a small raw-argv recovery path:

1. Recover only logging controls from raw arguments.
2. Configure the minimal diagnostic route.
3. Record one redacted entrypoint error.
4. Dispose the owned logging configuration.
5. Return the documented usage or configuration failure status.

This bootstrap parser should recover only logging controls such as
`--log-level`, `--log-format`, `--log-output`, and `--silent`. It must not
duplicate the whole domain parser.

### What LogTape must not do

- It must not be the durable stage writer.
- It must not store raw WARC/browser bytes.
- It must not decide config precedence.
- It must not apply runtime defaults.
- It must not be configured by reusable packages.
- It must not emit stable results through diagnostic formatters.

