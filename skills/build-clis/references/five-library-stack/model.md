# Assign ownership before composing the stack

Scope, source data shapes, default categories and Optique integration.

Read the [guide index](../five-library-stack.md) to select adjacent decisions. The
[shared quality contract](../../../../guides/software-quality.md) owns common engineering obligations.
Use the target project's current instructions and selected tools.

Read the [scope and ownership model](model.md#use-this-reference) first. These
are illustrative historical examples. Load [default and provenance rules](../defaults-provenance.md)
when defaults or source evidence change, and [benchmarking](../benchmarking.md)
only for a concrete performance question.

## Optique, c12, defu, LogTape, and Zod stack

These are anonymized illustrative examples adapted from historical project
reviews. Local paths, identifiers, and commands describe example ownership;
they do not establish maintained APIs or executed evidence for this project.
Trace the active consumer, verify public package sources for the installed
version, and run the relevant checks before adoption.


### Use this reference

Load this reference when two or more of Optique, c12, defu, LogTape, and Zod
share a command's parsing, configuration, or logging decisions. Give each
decision one owner so an omitted option, source value, or default has one
meaning throughout the command.

The target mental model:

| Owner | Responsibility |
| --- | --- |
| Optique | Public terms, help, suggestions, completion, manuals, and sparse CLI contributions |
| Source adapters | Sparse environment, file, and derived contributions |
| c12 | File discovery, trusted evaluation, inheritance, environment branches, and layer metadata |
| Application merger | Explicit source precedence and field semantics, using defu where appropriate |
| Zod runtime schema | Validation, transformations, and final defaults |
| Executable | Injected capabilities, awaited result writes, and selected diagnostics |

If an implementation cannot draw this graph for one option, one config key, one
result, and one failure, it is not done.

### Contents

1. [The ownership map](model.md#the-ownership-map)
2. [Data shapes](model.md#data-shapes)
3. [Default taxonomy](model.md#default-taxonomy)
4. [Optique patterns](model.md#optique-patterns)
5. [c12 and defu patterns](merging.md#c12-and-defu-patterns)
6. [LogTape patterns](execution.md#logtape-patterns)
7. [Zod patterns](execution.md#zod-patterns)
8. [One-snapshot execution](execution.md#one-snapshot-execution-recipe)
9. [End-to-end trace and audit](execution.md#end-to-end-trace-example)
10. [Required tests and failure signatures](execution.md#required-test-matrix)

For the precise `.default()`/`.prefault()` rules, `@optique/zod` integration,
nested-object defaults, and field-level provenance algorithm, load
[defaults-provenance.md](../defaults-provenance.md). For performance work, load
[benchmarking.md](../benchmarking.md); a microbenchmark must not replace the
semantic matrix in this reference.

### The ownership map

| Decision | Owner | Good sign | Bad sign |
|---|---|---|---|
| What token shapes are accepted | Optique | Illegal forms are impossible or rejected before the handler | Handler receives `foo?: boolean`, `no_foo?: boolean`, and guesses intent |
| What users see in help/completion/man pages | Optique | Parser terms expose choices, aliases, metavars, hidden compatibility, documented defaults | Help text is handwritten and drifts from parsing |
| Which values were supplied by CLI | Optique parser output | Absent source-bearing options stay `undefined` | Parser default appears as a CLI value |
| Which files and layers exist | c12 | Explicit policy for discovery, `extends`, environment branches, dotenv, RC, package metadata | App code scans config files beside c12 or relies on c12 defaults accidentally |
| How loader control fields survive loading | c12-aware merger | `extends` and environment metadata survive until c12 consumes them | Strict app schema rejects `extends` before loading finishes |
| How app values merge | Application merger, using defu only internally | Field categories are explicit and tested | Public `defu(cli, env, file)` decides arrays, unions, and nulls |
| What complete runtime values mean | Zod complete schema | Defaults and transforms apply once after all sources merge | Sparse schemas contain `.default()` and mask lower layers |
| Where requested results go | Executable-selected result writer | Caller awaits completion and observes write failure | A queued log record is treated as a completed write |
| Where diagnostics go | LogTape composition root | Libraries receive loggers; executable configures sinks and redaction | Libraries configure LogTape globally |
| What the domain may do | Portable handler contract | Handler receives `{ config, logger, fs, fetch, signal }` or equivalent | Handler reads argv/env/config or exits the process |

### Data shapes

Use names that make source state obvious.

| Shape | Example fields | Defaults? | Owner |
|---|---|---|---|
| `CliOptions` | `outDir?: string`, `rangeCacheEnabled?: boolean` | No for source-bearing fields | Optique parser |
| `EnvPatch` | `logging?: { level?: string }` | No | env adapter |
| `ConfigAuthoringPatch` | ergonomic strings, `$append`, `extends`-adjacent authored data | No runtime defaults | c12 layer validation |
| `ConfigPatch` | normalized sparse ordinary data | No | application resolver |
| `AppConfig` | complete values consumed by handlers | Yes | Zod complete schema |
| `CommandResult` | stable machine output | Usually explicit defaults for arrays | Zod result schema |
| `DiagnosticEvent` | level, category, message, properties | Schema defaults only for stable event fields | LogTape formatter/sink handoff |

This counterexample fills both source shapes before precedence is known:

```ts example=counterexample
const CliOptionsSchema = z.object({
	outDir: z.string().default("./out"),
});

const parser = object({
	outDir: withDefault(option("--out-dir", string()), "./out"),
});
```

This creates two defaults before source precedence is known. The CLI default
can outrank config even when the user did not pass `--out-dir`.

Keep the source patch sparse and place the fallback in the final schema:

```ts
/** Contains only options supplied by this invocation. */
const CliPatchSchema = z.object({
	/** Output directory contributed by argv, if present. */
	outDir: z.string().optional(),
});

/** Supplies executable defaults after CLI, environment, and file precedence. */
const AppConfigSchema = z.object({
	/** Nonempty output path, relative to the command's documented working directory. */
	outDir: z.string().trim().min(1).default("./out"),
});

/** Leaves the source-bearing output option absent when no token supplies it. */
const parser = object({
	/** Path token; normalization and final defaults belong to config resolution. */
	outDir: optional(option("--out-dir", string({ metavar: "DIRECTORY" }))),
});
```

Document `./out` in help without returning it from the parser when the option is
absent.

### Default taxonomy

| Default kind | Example | Mechanism | Enters sparse patch? |
|---|---|---|---|
| Runtime fallback | default output directory | Zod `.default()` on complete schema | No |
| Transforming fallback | default string that must trim/case/codec | Zod `.prefault()` on complete schema | No |
| Parser-local fallback | `--color` defaults to `auto` and has no config/env source | Optique `withDefault()` | Yes, intentionally |
| Help-only default | show `default: 4` for omitted concurrency | Optique document metadata helper | No |
| Handler-time fallback | prompt for a token only when command actually runs | Optique `deferredValue()` | No scalar until handler calls it |
| Error recovery fallback | tolerate malformed optional legacy input | Zod `.catch()` with explicit policy | Not for normal config |
| Derived fallback | infer cache dir from project root | derived source below authored values | No, unless recorded as derived provenance |

Decision rule:

1. If the value should lose to config or env, it is not an Optique parser
   default.
2. If the fallback is an ordinary literal, it belongs in the complete schema.
3. If the fallback must run a transform, use `.prefault()`.
4. If the fallback requires a prompt, secret provider, expensive lookup, or
   handler context, use `deferredValue()`.
5. If the fallback should appear in help, add documentation metadata and test
   that parse output stays sparse.

### Optique patterns

#### Choices from schemas

Derive parser choices from the same vocabulary as the runtime schema:

```ts
/** Supported diagnostic levels for this CLI's public contract. */
const LogLevelSchema = z.enum(["debug", "info", "warning", "error"]);

/** Rejects unknown levels at token parsing and offers nearby choices. */
const logLevel = option(
	"--log-level",
	choice(LogLevelSchema.options, { suggest: "nearest" }),
);
```

Why:

- Zod owns the persisted/runtime enum contract.
- Optique owns spelling suggestions, choices, help, and completion.
- The option list has one literal source.

This counterexample accepts arbitrary strings until a later validation phase:

```ts example=counterexample
const logLevel = option("--log-level", string());
const LogLevelSchema = z.enum(["debug", "info", "warning", "error"]);
```

This forces Optique to treat `--log-level debgu` as any other string until a
later schema error. Users lose parser-aware suggestions.

#### Boolean overrides

Represent an explicit positive or negative override as one optional field:

```ts
/** Distinguishes omission from either explicit cache policy. */
const patch = object({
	/** Explicit cache choice; omission preserves lower-priority sources. */
	rangeCacheEnabled: optional(negatableFlag({
		positive: "--range-cache",
		negative: "--no-range-cache",
	})),
});
```

States:

| argv | patch |
|---|---|
| none | `{}` |
| `--range-cache` | `{ rangeCacheEnabled: true }` |
| `--no-range-cache` | `{ rangeCacheEnabled: false }` |
| both | parse error |

The complete schema can still default `rangeCacheEnabled` after config/env
precedence.

#### Deferred values

Use `deferredValue()` when an operation requires a handler-time secret. This
fragment omits the application-owned prompt and authenticated client. Do not
accept secrets directly in argv: they can appear in shell history and process
inspection. The optional selector below names a credential entry, not its value.

```ts example=fragment
/** Context used by the lazy credential resolver. */
interface CredentialContext {
	/** Provider namespace used to select the credential store or prompt. */
	readonly service: string;
}

/** Parses a credential selector while delaying secret access until execution. */
const parser = object({
	/** Provider supported by the application's authenticated client. */
	service: option("--service", choice(["github", "gitlab"] as const)),
	/** Resolves a named credential or prompts only when the handler asks for it. */
	credential: deferredValue(
		optional(option("--credential", string({ metavar: "NAME" }))),
		async ({ service }: CredentialContext) => await promptForCredential(service),
		{ memoize: true },
	),
});

/** Resolves the selected credential once and passes its secret to the client. */
async function connect(options: ParsedOptions) {
	const credential = await options.credential({ service: options.service });
	await authenticate(options.service, await readCredential(credential));
}
```

This counterexample defers an ordinary literal that belongs in the runtime schema:

```ts example=counterexample
deferredValue(optional(option("--timeout", integer())), () => 30);
```

That is a schema default pretending to be a handler-time fallback.

#### Help-only documented defaults

Use a local helper when the project needs default text in help but sparse parse
output:

```ts
/** Shows the runtime fallback in help while keeping parser output sparse. */
const parser = object({
	/** Optional timeout contribution measured in seconds. */
	timeoutSeconds: optional(documentDefault(
		option("--timeout", integer({ min: 1, metavar: "SECONDS" })),
		30,
	)),
});
```

Tests:

| Test | Assertion |
|---|---|
| `app --help` | contains `--timeout` and `default: 30` |
| `parse([])` | `timeoutSeconds` is absent or `undefined` |
| config has timeout 10 and CLI omits it | final config is 10 |
| CLI passes `--timeout 5` | final config is 5 |

