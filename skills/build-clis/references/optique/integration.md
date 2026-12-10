# Optique integration and verification

Version-specific features, discovery, packaging, help, prompts, integrations, errors and verification.

Read the [guide index](../optique.md) to select adjacent decisions. The
[shared quality contract](../../../../guides/software-quality.md) owns common engineering obligations.
Use the target project's current instructions and selected tools.

Read [version and grammar evidence](grammar.md#evidence-and-version-discipline)
before copying an API. Load [configuration policy](../c12-defu.md) when sources
merge, and [the stack handoff](../five-library-stack.md) when several libraries
share the command path.

## Version-specific features

Use `negatableFlag()` for paired Boolean options:

```ts
/** Keeps an omitted cache option distinct from either explicit Boolean choice. */
export const cachePatch = object({
	/** Overrides inherited cache policy only when one registered flag is present. */
	rangeCacheEnabled: optional(negatableFlag({
		positive: "--range-cache",
		negative: "--no-range-cache",
	}, {
		description: message`Enable or disable range-cache reuse.`,
	})),
});
```

This produces one tri-state patch field: absent, explicitly `true`, or
explicitly `false`. Do not parse `--cache` and `--no-cache` as two independent
flags and reconcile them later.

Use `choice(schema.options, { suggest: "nearest" })` for enum-like CLI
languages when the Zod schema exposes the option list. Let Optique see the
choices natively so help, completion, and spelling suggestions are generated
from the parser. Use `@optique/zod` for richer scalar schemas such as URLs,
branded values, transformations, or diagnostics that are not just an enum.

Use `deferredValue()` only when the fallback belongs at handler time:
interactive prompt fallback, secret lookup, expensive project discovery,
handler-scoped services, or values that need a runtime context. The parsed field
is a `DeferredValue` function; calling it returns the specified value or runs
the fallback. This is not an ordinary defaulting mechanism and should not be
used for static config defaults.

Optique 1.2-era value parsers carry type-appropriate placeholders used during
deferred prompt resolution. The placeholder exists to keep first-pass parsing
and `map()` transforms structurally valid. It is not user intent and must not
be serialized into sparse patches, provenance, or final command requests.

Use `runProgram()` hooks to thread one resolved snapshot to a handler. This
fragment borrows a logger configured by the executable. `applyConfigPatch` uses
the loaded source snapshot rather than evaluating a dynamic factory again.

```ts example=fragment
await runProgram<CommandResource>({
	commands,
	metadata,
	hooks: {
		/** Resolves the command patch against the shared source snapshot. */
		beforeEach(invocation) {
			const config = applyConfigPatch(loaded.config, invocation.value);
			const logger = getLogger(["app", "cli"]);
			return { resource: { config, logger } };
		},
	},
});
```

The executable remains responsible for resource acquisition and cleanup. See
[one-snapshot execution](../five-library-stack/execution.md#one-snapshot-execution-recipe)
for LogTape disposal and error handling. A `Logger` instance does not own a
`flush()` method.

## Discovery, running, and packaging

Use explicit command imports for bundlers and standalone executables:

```ts
import browserDetect from "./commands/browser/detect.ts";
import configShow from "./commands/config/show.ts";
import configValidate from "./commands/config/validate.ts";

/** Static imports keep every released command reachable to the compiler. */
export const commands = [browserDetect, configShow, configValidate] as const;
```

The illustrative CLI passes a static registry to `runProgram()` even though it
uses `@optique/discover` command definitions. This preserves visibility to Deno
compile and bundlers.

```ts
await runProgram({
	commands,
	args,
	metadata,
	help: "both",
	completion: "both",
	contexts,
	contextOptions: {
		/** Reuses the command's one loaded source snapshot. */
		async load(parsed) {
			return loadSourcesOnce(parsed);
		},
	},
});
```

Runtime directory scanning is acceptable only when the installed environment
retains the directory and supports dynamic imports. Prove it in the packed or
compiled artifact. A generator may create the static registry, but commit or
generate it before compilation and add drift detection.

Use `@optique/run` for a direct parser runner where a command-module program is
unnecessary. Do not add both runners without an explicit composition seam.

## Help, completion, and manuals

Generate these surfaces from the same parser document:

- root and subcommand help;
- help command and/or `--help` according to product policy;
- shell completion for every shell claimed by the release;
- roff man pages through `@optique/man`;
- command examples, aliases, choices, defaults, and deprecations.

The illustrative implementation uses `createProgramParser()` and
`generateManPageAsync()`. Verify their signatures against the installed
prerelease before copying that pattern.

Help, version, completion, and manual generation must run without a valid
project config unless their content truly depends on it. A malformed config
should not prevent the user from discovering how to repair configuration.

Test Bash, zsh, fish, PowerShell, and Nushell only when claimed. Parse or source
the generated artifact with the real shell where available. Snapshot tests alone
do not prove scripts are syntactically valid.

## Prompts and interaction adapters

Optique prompt integrations bind a missing value to an interaction adapter.
They do not own the product's automation policy.

Gate every prompt on:

- stdin is an appropriate TTY;
- CI and non-interactive policy;
- `--no-input` or equivalent;
- output mode and redirection;
- cancellation;
- secret-input requirements.

The observed `config init` command imports `prompt` from `@optique/clack`.
Treat this as evidence of an adapter, not proof that every command is safe in
CI. Test the actual command with closed stdin and `--no-input`.

Choose Clack or Inquirer as presentation alternatives. Do not install both
without a concrete interaction requirement. Keep parser and handler independent
from the renderer so tests can inject answers without terminal automation.

## Logging, time, and Git integrations

Use `@optique/logtape` for parser terms such as repeated verbosity and log
destination. Configure LogTape itself at the executable composition root.
`verbosity()` and `logOutput()` do not establish categories, sinks, redaction,
or flushing.

Use `@optique/temporal` to parse authored durations, instants, and dates into
semantic Temporal values. Do not immediately turn a duration back into a loose
string. Validate supported units, zero/negative behavior, and serialization.

Use Git-aware integration only when Git concepts are public command inputs or
completion targets. Inject repository discovery and subprocess capabilities;
do not make ordinary help depend on a repository. Verify exact package exports
because the guidebook records the integration family, not a stable universal
import path.

## Error ownership

Optique may render syntax and value-parser failures. The application entrypoint
owns merged-source validation, domain failures, public diagnostics, and exit
classes.

Do not:

- catch Optique stderr text and wrap it repeatedly;
- log a parse error and rethrow it to a second logger;
- collapse all failures to exit 2;
- silently reinterpret typos;
- expose raw schema internals without a user-facing path and correction.

Normalize Deno task separators only at the executable entrypoint if tasks inject
an extra `--`. Keep that compatibility adapter outside the domain parser and
test direct binary and task invocation separately.

## Testing and verification

Add tests at five levels:

1. parser algebra: option order, aliases, exclusions, missing values, and sparse
   output;
2. source contexts: CLI/environment/config/derived/default precedence and one
   source load;
3. resolved request: refinements, transformations, and default timing;
4. generated surfaces: help, completion, man, and registry drift;
5. subprocess/package: stdout, stderr, exit status, signals, and static command
   reachability in the artifact users install.

Use table-driven tests for every public term:

| Case | Expected proof |
|---|---|
| flag absent, config present | config survives sparse CLI patch |
| flag and environment present | flag wins and provenance records both |
| first-pass config selector | factory executes once |
| mutually exclusive terms | parser rejects before handler |
| malformed config | help/version still work |
| hidden alias | parses but does not clutter normal help |
| completion network unavailable | completion returns promptly |
| compiled binary | every statically registered command is reachable |

## Failure signatures

| Signature | Likely cause | Next inspection |
|---|---|---|
| Config value disappears when no flag is passed | Parser default polluted sparse patch | Search `withDefault`, `??`, and defaulted patch schemas |
| Dynamic config runs twice | Two parser/resolver passes reload sources | Trace source-context loading, `runProgram()` hooks, and handler config reads |
| Command works from source but not binary | Dynamic discovery or asset graph is invisible | Inspect registration and compiled contents |
| Final schema accepts an invalid combination | Object composition lost a refinement | Inspect `.shape`, `pick`, `extend`, and final `superRefine` |
| Completion hangs | Remote validation/provider is unbounded | Add deadline, cache, and empty fallback |
| Help fails on malformed project config | Bootstrap surfaces load domain config too early | Split early controls from source-bearing execution |
| Prompt hangs in CI | TTY/no-input policy is outside prompt adapter | Trace interaction policy before prompt binding |
| `-v` and configured level disagree | Verbosity and source level have no explicit algebra | Define winner/raising semantics and test repeats |
| Alias appears as a new canonical command | Compatibility alias lacks visibility/deprecation metadata | Inspect command metadata and generated docs |
| Stable and dev packages resolve together | Optique package lines are incompatible | Compare import map and lockfile exact versions |

## Sources and freshness

- Portable guidance: [CLI architecture](../architecture.md) and the
  [CLI policy audit](../../../../guides/cli-guidelines-audit-and-expansion.md).
- Historical source scope: CLI integration reviews from 2026-07-17 and
  2026-07-22, adapted here into anonymized examples.
- Official project documentation: <https://optique.dev/>, discovery pointer for current APIs; re-verify against the installed package exports.
- Official source: <https://github.com/dahlia/optique>, discovery pointer for package/version history and implementation details.
- Official Optique documentation and changelog were rechecked on 2026-08-19. Stable 1.2.1 fixes shell-completion descriptions; unstable 1.3 material must not be treated as released behavior.

Freshness status: package names and architectural capabilities are grounded in
the historical integration review plus the recorded 2026-08-19 official Optique review. Exact
examples remain version-bound evidence. Inspect the current official docs,
installed types, and lockfile before implementation.
