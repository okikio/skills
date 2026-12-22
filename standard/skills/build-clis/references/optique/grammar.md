# Optique grammar and sparse source contracts

Version evidence, package capabilities, parser structure, typed grammar, precedence and schemas.

Read the [guide index](../optique.md) to select adjacent decisions. The
[shared quality contract](../../../../guides/software-quality.md) owns common engineering obligations.
Use the target project's current instructions and selected tools.

Read [version and grammar evidence](grammar.md#evidence-and-version-discipline)
before copying an API. Load [configuration policy](../c12-defu.md) when sources
merge, and [the stack handoff](../five-library-stack.md) when several libraries
share the command path.

## Optique command-system manual

### Contents

- [Evidence and version discipline](grammar.md#evidence-and-version-discipline)
- [Package capability map](grammar.md#package-capability-map)
- [Parser architecture](grammar.md#parser-architecture)
- [Typed grammar](grammar.md#typed-grammar)
- [Sparse sources and precedence](grammar.md#sparse-sources-and-precedence)
- [Schemas and validation](grammar.md#schemas-and-validation)
- [Version-specific features](integration.md#version-specific-features)
- [Discovery, running, and packaging](integration.md#discovery-running-and-packaging)
- [Help, completion, and manuals](integration.md#help-completion-and-manuals)
- [Prompts and interaction adapters](integration.md#prompts-and-interaction-adapters)
- [Logging, time, and Git integrations](integration.md#logging-time-and-git-integrations)
- [Error ownership](integration.md#error-ownership)
- [Testing and verification](integration.md#testing-and-verification)
- [Failure signatures](integration.md#failure-signatures)
- [Sources and freshness](integration.md#sources-and-freshness)

### Evidence and version discipline

Use the active repository's CLI architecture. The implementation examples are
anonymized illustrations from historical CLI reviews. A package's presence in a
manifest or guide does not prove that its features work in the active consumer.

Historical integration examples mixed stable Optique 1.1.1 packages with prerelease 1.2 builds. The recorded official documentation review on 2026-08-19 identified 1.2.1 as stable and 1.3 material as unreleased. Before editing any repository, verify the installed line rather than assuming this guidebook or a previous lockfile is current:

1. inventory the root manifest, CLI manifest, import map, and lockfile;
2. group every `@optique/*` package by the exact resolved version;
3. inspect the package export map or type declarations for the installed build;
4. keep core, runner, discovery, and integration packages on compatible lines;
5. run the packaged executable because a type-compatible dev build can still
   fail during bundling, discovery, or completion generation.

Do not normalize a prerelease version to a caret range or stable line without a
documented migration. Do not copy a current documentation example into an older
installed version without checking its exports. When the installed stable line already provides the required behavior, prefer its native feature over a project-local compatibility shim.

### Package capability map

Select packages by owned capability. Do not install the entire ecosystem.

| Capability | Package or integration | Ownership |
|---|---|---|
| Grammar algebra and value parsing | `@optique/core` | Options, arguments, commands, constructs, modifiers, values, usage metadata |
| Executable runner | `@optique/run` | Argument execution, help/version/completion behavior where used directly |
| Command modules and program runner | `@optique/discover` | Command definition, program metadata, registration/discovery, dispatch |
| Environment values | `@optique/env` | Typed environment and dotenv-backed source context |
| Configuration values | `@optique/config` | Binding parser terms to a loaded configuration context |
| Derived fallbacks | `@optique/derived-defaults` | Values computed after a first parse without becoming CLI values |
| Zod value parsing | `@optique/zod` | Zod diagnostics, transformations, and schema-derived metadata |
| Valibot value parsing | `@optique/valibot` | Modular validation and picklist-derived metadata where available |
| Validator-neutral validation seam | Standard Schema integration | Interoperable validation; not rich completion metadata by itself |
| Prompts | `@optique/prompt` | Missing-value prompt binding and prompt contract |
| Clack presentation | `@optique/clack` | Clack-backed implementation of Optique prompt behavior |
| Inquirer presentation | Optique Inquirer integration | Alternative prompt renderer; verify exact installed package/export |
| Diagnostics options | `@optique/logtape` | Verbosity and diagnostic destination parser terms, not LogTape configuration |
| Temporal values | `@optique/temporal` | Duration, instant, and plain-date value parsers |
| Manuals | `@optique/man` | Roff manual generation from the parser/program document |
| Git values | Optique Git integration | Git-aware parsers/completion; verify exact package and repository requirement |

The audit guidebook also names completion, configuration, environment, derived
defaults, prompt, Git, Clack, Inquirer, LogTape, Temporal, Zod, Valibot, and
Standard Schema integrations. Treat that as an ecosystem-discovery requirement,
not proof of the precise import path in an arbitrary installed revision.

### Parser architecture

Keep four models separate:

1. tokens and structural grammar.
2. sparse source patch.
3. resolved request schema.
4. portable command handler.

Optique owns the first arrow and may own typed adapters for other sources. It
does not own domain orchestration, persistence, retry policy, risk policy, or
process-global logging configuration.

Define a portable command independently when commands must be exercised outside
the CLI:

```ts
import type { StandardSchemaV1 } from "@standard-schema/spec";

/** Portable command contract; the executable owns parsing, capabilities, and output. */
export interface Command<TPatch, TRequest, TResult> {
	/** Canonical command segments used by registration and generated help. */
	readonly path: readonly string[];
	/** Sparse source validation; must not invent runtime defaults. */
	readonly patchSchema: StandardSchemaV1<unknown, TPatch>;
	/** Complete request validation after source precedence is resolved. */
	readonly requestSchema: StandardSchemaV1<unknown, TRequest>;
	/** Stable output contract before the executable renders or publishes it. */
	readonly resultSchema: StandardSchemaV1<unknown, TResult>;
	/** Executes with borrowed capabilities and returns data without exiting the host. */
	run(request: TRequest, context: CommandContext): Promise<TResult>;
}
```

Let the executable adapter:

1. parse raw tokens;
2. load source contexts once;
3. construct a sparse patch;
4. resolve precedence and defaults;
5. validate the complete request;
6. call the portable command;
7. route its typed outcome.

Do not read `Deno.args`, `process.argv`, environment variables, or config files
inside the domain handler.

### Typed grammar

Use the smallest grammar that prevents invalid structures before execution.
The historical integration example used these public subpaths:

```ts
import { merge, object } from "@optique/core/constructs";
import { optional } from "@optique/core/modifiers";
import { message } from "@optique/core/message";
import { negatableFlag, option } from "@optique/core/primitives";
import { choice, integer, string } from "@optique/core/valueparser";
```

Preserve absence for source-bearing values:

```ts
import { object } from "@optique/core/constructs";
import { optional } from "@optique/core/modifiers";
import { option } from "@optique/core/primitives";
import { string } from "@optique/core/valueparser";

/** Parses only explicitly supplied synchronization options. */
export const syncPatchParser = object({
	/** Service address contribution; validated by the complete request schema. */
	endpoint: optional(option("--endpoint", string({ metavar: "URL" }))),
	/** Destination path interpreted relative to the documented command directory. */
	output: optional(option("--output", string({ metavar: "DIRECTORY" }))),
});
```

Do not add `withDefault()` to a value that should fall through to environment or
configuration. Use `withDefault()` only for parser-local behavior or when the
parser is intentionally the sole source owner. For source-bearing values,
document defaults in help/man output without materializing them into the parsed
patch.

Represent alternatives structurally. Prefer a parser result that already
selects one branch:

```ts
/** One resolved output destination; incompatible destination fields cannot coexist. */
type OutputType =
	| {
		/** Selects the borrowed process output stream. */
		readonly mode: "stdout";
		/** Framing expected by the caller reading the stream. */
		readonly format: "json" | "jsonl";
	}
	| {
		/** Selects committed file artifacts under one directory. */
		readonly mode: "directory";
		/** Resolved directory path owned by the artifact writer. */
		readonly path: string;
	}
	| {
		/** Selects the injected remote publisher. */
		readonly mode: "remote";
		/** Validated destination; authentication stays in a separate capability. */
		readonly endpoint: URL;
	};
```

Do not independently parse `--stdout`, `--output`, and `--endpoint` into three
optional properties and defer impossible combinations to the handler when the
grammar can exclude them.

Keep long names canonical. Attach a short alias to the same term. Model visible,
hidden compatibility, and deprecated aliases deliberately. Never accept
arbitrary command prefixes or reinterpret an unknown command silently.

### Sparse sources and precedence

Use one visible fallback chain:

```text
explicit CLI
  > environment
  > resolved configuration
  > derived default
  > final request-schema default
```

Use an Optique source context for each non-token source. The illustrative
integration composes them as follows:

```ts
import { createConfigContext } from "@optique/config";
import { createDerivedDefaults } from "@optique/derived-defaults";
import { createEnvContext } from "@optique/env";

/** Environment source policy selected once by the executable. */
export const envContext = createEnvContext({
	prefix: "APP_",
	envFile: [".env", ".env.local"],
});

/** Reads the already loaded sparse snapshot rather than evaluating config again. */
export const configContext = createConfigContext({ schema: PatchSchema });

/** Supplies a deterministic low-priority identifier only when authored sources omit it. */
export const derived = createDerivedDefaults({
	runId: (parsed: unknown) => deriveRunId(parsed),
});

/** Source contexts shared by the same parser invocation. */
export const contexts = [envContext, configContext, derived.context] as const;
```

Bind one parser term to a source rather than parsing the same setting in
uncoordinated loaders:

```ts
/** Gives explicit tokens precedence over this term's configured fallback sources. */
const output = bindEnv(
	bindConfig(option("--output", outputParser), {
		context: configContext,
		key: (config) => config.output,
	}),
	{
		context: envContext,
		key: "OUTPUT",
		parser: outputParser,
	},
);
```

Check actual wrapper nesting and source-context precedence in the installed
version. Encode the intended winner order in tests rather than inferring it from
visual nesting.

Two-pass parsing is legitimate when an early token such as `--config` determines
which source to load. Keep the first pass minimal. Load dynamic configuration
once and reuse its result. Do not execute an async config factory before parsing
and then execute it again inside a command. When using `@optique/discover`,
thread the loaded snapshot through `runProgram()` hooks or an equivalent
composition-root resource.

Derived defaults consume first-pass values but remain lower precedence than
authored sources. They must be deterministic for the same input and must not
perform unbounded network or filesystem work.

### Schemas and validation

Use parser structure for token-language validity and schemas for value/domain
validity.

Choose adapters intentionally:

- use Zod v4 when schemas own transformations, codecs, JSON Schema, complex
  refinements, or broad server-side integration;
- use Valibot when modular imports and client bundle size materially matter;
- accept Standard Schema at portable library and plugin APIs;
- use the Optique-specific Zod or Valibot adapter when it provides richer
  diagnostics or completion metadata than the generic schema adapter.

Example Zod parser:

```ts
import { zod } from "@optique/zod";
import * as z from "zod";

/** Validates an explicit URL token without supplying a source fallback. */
const endpoint = option(
	"--endpoint",
	zod(z.url(), { placeholder: "https://example.com" }),
);
```

Do not assume Standard Schema exposes enum choices, labels, JSON Schema, or
completion metadata. Store explicit completion hints beside a generic schema or
use the richer adapter.

Keep schema stages distinct:

- authored schema: ergonomic config syntax, operations, and shorthands;
- sparse patch schema: normalized values without defaults;
- resolved request schema: defaults, cross-field refinements, brands, and
  executable domain values.

When composing Zod objects from `.shape`, `pick`, `extend`, or manual fields,
audit refinements and transformations. Reapply cross-field rules to the final
schema and test the exact composed schema.

Remote/asynchronous validation used for completion must be bounded, cached, and
optional. Completion should degrade to no dynamic suggestions rather than block
ordinary parsing or hang the shell.

