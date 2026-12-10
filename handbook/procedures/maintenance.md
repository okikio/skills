# Maintain procedures from observed use

A maintained procedure must help its intended operator recognize the starting state, carry out the supported action and distinguish success from an incomplete result. Review it after a changed contract, incident, missing step or failed walkthrough.

1. Trace the real operation, its state transitions and external effects.
2. Put prerequisites before the steps that need them and bind commands to current source or help.
3. Give each consequential action an expected observation and a failure branch.
4. Exercise the procedure in an appropriate isolated environment when authorized. Record undocumented interventions as defects.
5. Test a relevant interruption, refusal or recovery case when it affects the contract.
6. Verify cleanup and the promised user outcome independently.
7. Record the exact revision, environment, checks and remaining limitations.
8. Update the procedure, authoritative defaults, examples and automation together.

Source review, local execution, a preview rehearsal and production execution establish different evidence. Label the level actually observed. A document review can find missing prerequisites without proving that a live operation works.

Select rehearsals from the changed risk: fresh dependency preparation, artifact admission, initial creation, ordinary update, interrupted migration, data restore or setup after a repaired default. A disposable reset does not prove restoration of retained data. An existing production override does not prove fresh-install instructions are correct.

Use the [procedure-writing guide](writing/README.md) to improve the instruction itself. Repeated operator errors may call for a stronger invariant or simpler command, with prose reserved for the judgment the operation still requires.

When maintaining this skills collection, run `deno task docs:check`, or run
`deno task validate`, which includes it. The source command uses the collection
layout, including source-only `docs/` and four required active tooling documents.
Review recommended code, named declarations, schema and interface fields, lists
and tables against their original standards. Use the
[documentation scope and example metadata contract](../../guides/writing/markdown.md#check-maintained-examples)
to identify maintained documents and label deliberately wrong examples.
The checker detects structural omissions; verify API behavior, naming and useful
explanations separately.

Rebuild and inspect the installed copies after changing an authored owner.
From a generated installation, run its documentation gate:

```sh
deno task --frozen-lockfile --config .agents/deno.json docs:check
```

The copied task selects `--layout installed` with the same command permissions.
Its script determines the `.agents` root; do not add `--root`. It checks installed
root Markdown and required skills, guides, references and handbook directories,
not arbitrary product Markdown or source-only `docs/`. A missing required
directory or unknown option must fail. Generated CI runs this gate between
`install:verify` and `project:check` for both profiles. Fix defects in the authored
source, then regenerate the immutable guidance rather than patching its copies.
Per-skill bundles do not install these project checks.
