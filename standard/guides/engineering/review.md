# Engineering review and authority

Source identity, reader needs and the system review before editing.

Read the [guide index](../engineering-standards.md) to select adjacent decisions. The
[shared quality contract](../software-quality.md) owns common engineering obligations.
Use the target project's current instructions and selected tools.


**Status:** current cross-project engineering standard  
**Revision:** 2026-08-19  
**Applies to:** TypeScript repositories using these standards; repository-specific instructions narrow their application

**Clarified on October 14, 2026:** functional composition, service-owned contracts, Mise tasks, and CI selection.

## Apply by purpose (2026-10-14)

Treat conventions as protections for a concrete contract. Namespace imports
make coherent runtime operation families legible; direct test-runner/assertion,
schema, and type imports remain appropriate. A private test fixture is not a
public API. Document test helpers when they own a non-obvious invariant, not to
meet a mechanical comment quota. Runtime schemas own validated serialized data,
not every ephemeral local object or live behavioral interface.

When using [okikio/utils](https://github.com/okikio/utils), read `use-utils`, the
consumer's resolved public exports and the relevant implementation/tests. Source
versions and published releases are separate evidence. Preserve the existing
dependency owner when it meets the task; historical workspace aliases do not
establish a current API.

## Relationship to the compact baseline

[Software quality](../software-quality.md) owns the shared obligations. The
[base reference](../../references/base.md) supplies the compact engineering detail;
this guide explains the rationale and examples. Use the owning project's
requirements for runtime, toolchain, schema and naming choices. Installed
bundles carry the same required sources with local links. Do not treat an older
handoff or a copied example as a newer contract.

## Why this standard exists

The engineering style has converged across several projects. Older guides still contain useful architecture and domain knowledge, but some defaults have changed enough that repeating them in every task creates drift.

This document makes the current cross-project rules explicit. It does not replace a package-specific architecture guide. It defines the common engineering model that package and repository guides build on.

The main idea is straightforward:

> A reader should be able to understand what the system owns, how data and resources move through it, what can fail, and how the implementation was verified without reconstructing the design from scattered code and chat history.

That affects architecture, names, schemas, comments, documentation, testing, logs, tooling, and the final artifact.

## Readability and ownership

Make every result clear enough for the user to understand, maintain, and share
with someone who has not read the chat. Essential understanding must not depend
on the author, an AI assistant, or missing conversation history. Apply this to
explanations, research, plans, progress updates, code, names, comments, tests,
interfaces, errors, documentation, commits, PRs, releases, and handoffs,
including delegated work when delegation is authorized.

Before starting, identify the intended reader, their task, the source of truth,
and the context needed to follow the work. Include an understandable explanation
and usable handoff in substantial acceptance criteria.

For work spanning a product or several components, explain three connected
views: the customer outcome and why it matters; the user's steps, visible
results, and recovery options; and the system's owners, data, state changes, and
failures. Trace one representative flow across them. Use concrete behavior
before implementation vocabulary, and connect each technical decision to its
effect on that flow. Do not substitute a list of components for the explanation.

Before finishing, inspect the actual deliverable as a reader with the expected
background who has not seen the conversation. Review words and names, sentences,
explanation order, document navigation, code and system traceability, and
ownership handoff. Lead with the concrete problem and behavior, then explain
mechanisms, reasons, constraints, tradeoffs, and failures. Preserve necessary
technical detail. The reader must be able to follow the steps, recognize the
outcome, distinguish evidence from assumptions, and maintain the behavior.

Revise essential gaps before claiming completion. Technical verification and
understandable, maintainable, shareable work are both required. Scale the review
to the task: a small answer needs a brief internal check, not a ritual checklist.
Do not claim that technical checks or an AI review prove human comprehension.

## Authority when sources disagree

Use this order:

1. the current explicit requirement;
2. the latest repository instructions and verified current implementation;
3. this current cross-project standard;
4. focused package, architecture, or workflow documentation;
5. older handoffs, examples, experiments, and historical code.

The current implementation is the source of truth for what the software does now. A newer design document can define what should replace it, but it does not make missing behavior real.

When a newer ZIP, branch, test result, or document is supplied, verify that it is the intended source before editing. Compare it with earlier material. Do not silently merge incompatible generations of the design.

## Review before editing

Do not edit from the requested symbol alone when the repository is available.

Trace the public API through its schemas, types, configuration and
implementation. Map the live resources, persistence, workers, external APIs and
UI or CLI consumers that the implementation connects. Then find the tests,
benchmarks, documentation and generated artifacts that depend on those owners.

For a non-trivial change, inspect enough of these to understand the real effect:

- current exports and public subpaths;
- imports and downstream consumers;
- schemas, types, fields, persisted records, and serialization;
- CLI, environment, configuration, and programmatic inputs;
- runtime entry points and composition roots;
- resource acquisition, ownership, cancellation, and disposal;
- state transitions and stale or concurrent work;
- failures, retries, partial results, cleanup, and recovery;
- tests, benchmarks, documentation, and examples;
- build output, declarations, package contents, and generated files;
- adjacent systems whose contract or lifecycle can change the correct solution.

A public operation should be traceable through its important internal dependencies. Review the normal path and the paths that can corrupt state, leak resources, leave stale work active, or disagree across runtimes.

