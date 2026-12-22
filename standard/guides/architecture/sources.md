# Architecture sources and research notes

The dated primary references supporting the guide, to be rechecked for version-sensitive work.

Read the [guide index](../library-first-architecture-guidebook.md) to select adjacent decisions. The
[shared quality contract](../software-quality.md) owns common engineering obligations.
Use the target project's current instructions and selected tools.

Read the [programming model and acceptance criteria](model.md) first. Adapt the
examples to the actual consumer, dependency graph and resource owners.

## Sources and research notes

### parnas

D. L. Parnas, “On the Criteria To Be Used in Decomposing Systems into Modules,” *Communications of the ACM*, 1972. https://wstomv.win.tue.nl/edu/2ip30/references/criteria_for_modularization.pdf

### swift-api

Swift.org, “API Design Guidelines,” especially “clarity at the point of use.” https://swift.org/documentation/api-design-guidelines/

### esbuild-tree

Esbuild API documentation, “Tree shaking” and conservative side-effect detection. https://esbuild.github.io/api/#tree-shaking

### node-exports

Node.js documentation, “Modules: Packages,” package `exports` and subpath exports. https://nodejs.org/api/packages.html#exports

### logtape-library

LogTape documentation, “Using in libraries.” https://logtape.org/manual/library

### logtape-adapters

LogTape documentation, “Adapters.” https://logtape.org/manual/adaptors

### logtape-lazy

LogTape documentation, “Lazy evaluation.” https://logtape.org/manual/lazy

### logtape-config

LogTape documentation, “Configuration,” including disposal of sink and filter resources. https://logtape.org/manual/config

### optique

Optique documentation, composable parsers, generated surfaces, and opt-in ecosystem packages. https://optique.dev/

### whatwg-streams

WHATWG, “Streams Standard.” https://streams.spec.whatwg.org/

### dod

Richard Fabian, *Data-Oriented Design*, definition and hardware-guided transforms. https://www.dataorienteddesign.com/dodbook/node2.html

### v8-properties

V8, “Fast properties in V8.” https://v8.dev/blog/fast-properties

### v8-elements

V8, “Elements kinds in V8.” https://v8.dev/blog/elements-kinds

### c12

UnJS c12 repository and README. https://github.com/unjs/c12

### defu

UnJS defu repository and README. https://github.com/unjs/defu

### unstorage

UnJS unstorage documentation and repository. https://unstorage.unjs.io/ and https://github.com/unjs/unstorage

### hookable

UnJS Hookable repository and README, including `HookableCore`. https://github.com/unjs/hookable

### erm-spec

TC39, “ECMAScript Explicit Resource Management.” https://tc39.es/proposal-explicit-resource-management/

### typescript-erm

TypeScript 5.2 release notes, explicit resource management. https://www.typescriptlang.org/docs/handbook/release-notes/typescript-5-2.html

### mdn-erm

MDN, “JavaScript resource management” and compatibility notes. https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Resource_management

### deno-bench

Deno documentation, `deno bench`, distributions, baselines, and critical sections. https://docs.deno.com/runtime/reference/cli/bench/

### temporal-workflow

Temporal documentation, Workflow Execution and replay. https://docs.temporal.io/workflow-execution

### temporal-heartbeat

Temporal documentation, Tasks and activity heartbeat payloads across retries. https://docs.temporal.io/tasks
