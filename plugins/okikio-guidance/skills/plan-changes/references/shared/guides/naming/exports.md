# Imports, public exports and naming review

Package paths, public entry points and the final naming and placement checks.

Read the [guide index](../naming-and-folder-structure-guide.md) to select adjacent decisions. The
[shared quality contract](../software-quality.md) owns common engineering obligations.
Use the target project's current instructions and selected tools.

Read the [current naming contract](names.md) before applying these examples.
Use [engineering contracts](../engineering/contracts.md) for schema and field ownership.

## Imports and module paths

Use ESM and explicit TypeScript file extensions.

Across package owners, import through the declared workspace package and its
public export or subpath. Declare the consumer dependency using the repository's
supported workspace mechanism. Do not reach into another owner's private source
with a relative path or a broad source alias. A workspace dependency protocol,
where supported, does not change the public package name used in an import.

Relative imports within one package owner remain appropriate. Local aliases
must resolve under that owner's actual configuration. The aliases below show
one project's convention; they do not require unrelated projects to rename
their configured aliases.

```ts
import { captureRoute } from './capture-route.ts';
import { RouteSchema } from '#/contracts/routes/schema.ts';
```

When this project selects `#/`, use that configured source alias:

```ts
import { RouteSchema } from '#/contracts/routes/schema.ts';
```

Do not retain its retired `#src/` alias after that project's complete cutover:

```ts
import { RouteSchema } from '#src/contracts/routes/schema.ts';
```

Prefer package exports or source aliases over deep relative paths.

```ts
import { defineResource } from '@example/resource';
import { RouteSchema } from '#/contracts/routes/schema.ts';
```

Avoid:

```ts example=counterexample
import { RouteSchema } from '../../../../contracts/routes/schema.ts';
```

Use `import type` for type-only imports when required by the compiler configuration and `verbatimModuleSyntax`.

## Public APIs and exports

Export a subpath when another package imports it, and not before. A tool that finds unused code treats every entry of a
package as used, because somebody outside could import it. In a private workspace nobody is outside. So an entry without
an importer hides everything behind it, and a test beside that code makes it look alive. Check the entries with a test
that compares `exports` with the imports of the repository. Leave out the packages that other people install.

Public APIs should expose focused contracts, factories, schemas, and types.

Prefer focused package entry points:

```text
@example/browser/capture
@example/browser/pool
@example/db/clickhouse
```

Avoid one giant package entry point that exposes unrelated implementations and creates accidental coupling.

Use explicit exports when they make the supported API clear.

```ts
export { create } from './create.ts';
export { OptionsSchema } from './schemas.ts';
export type { Pool, OptionsType } from './types.ts';
```

Do not preserve obsolete aliases, duplicate exports, or compatibility wrappers unless backward compatibility is explicitly required.

### Service definitions and published contract packages

An owning service can keep its pure endpoint schemas and definitions next to
the operations that use them. `packages/contracts/` is a public export facade
for those **same** source definitions, generated OpenAPI, and optional clients.
It must not author a duplicate catalog that the service imports to discover
its own routes. Keep the pure contract dependency graph separate from runtime
handlers, process configuration, and resource acquisition. Choose a focused
`definition.ts` or a cohesive endpoint module from actual use, not from a
mandatory multi-level folder template.

## Practical decision table

| Question | Preferred decision |
| --- | --- |
| Is the name generic or ambiguous? | Replace it with the concrete domain concept or runtime resource |
| Can the name be shorter without losing meaning at its definition or call sites? | Use the shorter form and preserve context through the namespace, type, module, or documentation |
| Does an operation retrieve an addressable value? | Prefer `get`; reserve `read` for files, streams, cursors, and sequential sources |
| Is the value executable at runtime? | Use `camelCase` |
| Is it a type, schema, class, or domain abstraction? | Use `PascalCase` |
| Is it a true fixed constant or protocol key? | Use `UPPER_SNAKE_CASE` |
| Can the parent path make a folder name unambiguous? | Prefer one concrete word; use multiword kebab-case only when needed |
| Is the entry inside an auto-discovered command, route, or plugin tree but should not be discovered? | Prefix the narrowest support file or folder with `_` and verify the loader ignores it |
| Is it a short project-owned filename or a genuinely multiword folder? | Use kebab-case |
| Does the module work without product-specific knowledge? | Use the repository's generic library owner |
| Does it implement a concrete capability or integration? | Use a focused domain package or module |
| Is it a declarative definition interpreted elsewhere? | Keep it with the definition owner |
| Does it parse commands or compose an executable? | Use the executable owner |
| Is a folder named `shared`, `common`, or `misc`? | Identify and use its actual responsibility |
| Is a resource called a worker? | Name the actual process, thread, task, tab, or queue consumer |
| Is a package importing CLI code? | Move the reusable logic into the package and keep CLI composition separate |
| Does a namespace improve the call site's meaning? | Use a short, concrete namespace and keep its exported operations coherent |
| Is an imported namespace being re-exported? | Review the complete runtime API and prefer explicit exports unless the namespace is intentionally public |

## Review checklist

Before accepting naming or structural changes, verify:

- Names identify concrete domain concepts, operations, and runtime resources.
- Shortened names remain unambiguous both where they are defined and at every usage.
- Generic verbs and nouns have been replaced where they hide meaning.
- One-word names are preferred where context carries the rest; names longer than three project-owned words were reviewed for design/naming problems.
- `get` is preferred for addressable retrieval; `read` is reserved for actual reading or sequential consumption.
- Processes, threads, tasks, browser tabs, and queue consumers are not collapsed into `worker`.
- Runtime identifiers use `camelCase`; types and schemas use `PascalCase`.
- Every Zod schema constant ends in `Schema`; project-owned schema-derived data types normally end in `Type`.
- Behavior interfaces/classes use the concrete domain noun without `Type`, and schema-owned records are not duplicated as interfaces.
- `UPPER_SNAKE_CASE` is reserved for genuine constants and protocol keys.
- Internal domain models use `camelCase`, with external names isolated to adapters and codecs.
- Folder names use one concrete word wherever the parent path preserves the full meaning.
- Multiword folders use concise kebab-case only when one word would be ambiguous, inaccurate, or detached from necessary context.
- Underscore prefixes appear only in verified auto-discovered trees and clearly mean that the entry must not be discovered.
- Underscore-prefixed modules are not treated as private or exported as public APIs.
- Files and genuinely multiword folders use concise kebab-case unless ecosystem conventions require otherwise.
- Parent folder context is not repeated unnecessarily in every descendant name.
- Broad `helpers`, `utils`, `common`, `shared`, `misc`, and root-level `types` files have been avoided.
- Generic primitives and concrete capabilities follow the repository's actual ownership layout.
- Declarative definitions remain separate from runtime orchestration.
- CLI modules compose packages rather than owning domain implementations.
- Dependencies follow the library-first direction and do not create cycles.
- Public entry points expose intentional APIs without accidental wildcard exports.
- Namespace imports create coherent call sites rather than hiding oversized modules.
- Namespace re-exports have been reviewed as public runtime APIs, including type-only exports, cycles, side effects, and tree shaking.
- Comments and TSDoc explain domain-specific terminology, lifecycle, ownership, and shortened names without compensating for vague naming.
- Imports use ESM, explicit extensions, and the `#/` alias where appropriate.
- Obsolete compatibility aliases were not preserved without an explicit requirement.
- Formatting follows the Code Formatting Guide, especially compact call sites and flat extra-short structures.

## Summary rule

Name the exact concept, resource, operation and result. Shorten a name only when
its declaration and every use preserve the meaning. Use namespaces for coherent
operations, and document the ownership or terminology a name cannot explain.

Let parent folders provide context. Use the repository's existing locations for
generic libraries, domain capabilities, definitions and executable composition.
The `utils/`, `packages/`, `registry/` and `clis/` layout is one example, not a
required directory tree. Preserve intentional exports and one-way dependencies.
