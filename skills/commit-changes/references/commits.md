# Write accurate commit messages

Use these rules for commit messages. Begin with the actual coherent source change, then choose a subject and body that explain its reason and effect.

[Software quality](../../../guides/software-quality.md) owns shared obligations. This task index
selects the detailed owner; read the relevant chapter before changing its
contract. Preserve current project choices and verify version-sensitive APIs.

| Decision | Read |
| --- | --- |
| Commit composition, evidence, concrete actors, causal explanation and a readable series. | [Derive the commit from the source](commits/source.md) |
| Message shape, subject rules, affected surface and precise documentation verbs. | [Write a concrete commit subject](commits/subjects.md) |
| Body narrative, scopes, plans, rollback, types, breaking changes and final verification. | [Explain the commit and review the series](commits/bodies.md) |

## Read adjacent owners when the contract crosses them

Read [source and scope](commits/source.md) first. These conventions apply to commit
messages; PRs, changelogs and other writing retain their own methods.
