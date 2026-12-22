# Compose the five selected CLI libraries

Trace one source value through parser, loader, merge policy, runtime schema and execution. Each library retains one selected responsibility; use only the portions the active project needs.

[Software quality](../../../guides/software-quality.md) owns shared obligations. This task index
selects the detailed owner; read the relevant chapter before changing its
contract. Preserve current project choices and verify version-sensitive APIs.

| Decision | Read |
| --- | --- |
| Scope, source data shapes, default categories and Optique integration. | [Assign ownership before composing the stack](five-library-stack/model.md) |
| Loader control fields, sparse patches, merge algebra and configuration ownership. | [Compose c12 and defu under application policy](five-library-stack/merging.md) |
| LogTape, Zod, execution recipe, value traces, audits, verification and failures. | [Validate and execute one resolved snapshot](five-library-stack/execution.md) |

## Read adjacent owners when the contract crosses them

Read the [scope and ownership model](five-library-stack/model.md#use-this-reference) first. These
are illustrative historical examples. Load [default and provenance rules](defaults-provenance.md)
when defaults or source evidence change, and [benchmarking](benchmarking.md)
only for a concrete performance question.
