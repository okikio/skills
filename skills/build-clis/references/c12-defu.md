# Resolve configuration with explicit policy

Separate source loading from application merge semantics and final validation. Verify the selected c12, defu and jiti versions before applying their example APIs.

[Software quality](../../../guides/software-quality.md) owns shared obligations. This task index
selects the detailed owner; read the relevant chapter before changing its
contract. Preserve current project choices and verify version-sensitive APIs.

| Decision | Read |
| --- | --- |
| Version evidence, ownership, configuration shapes, stages, loader capabilities and two mergers. | [Load sources without losing control fields](c12-defu/loading.md) |
| Implementation algorithm, dynamic factories, evaluation order, algebra, arrays, unions and provenance. | [Evaluate and merge configuration deliberately](c12-defu/merging.md) |
| Mutation policy, validation stages, testing, failure signatures, extension checks and sources. | [Mutate and verify configuration safely](c12-defu/verification.md) |

## Read adjacent owners when the contract crosses them

Read [version and ownership evidence](c12-defu/loading.md#evidence-and-version-lines)
first. Load [the runtime/config cluster](unjs-runtime-config.md) when module
loading, syntax formats, package metadata, filesystem paths or URLs also change.
