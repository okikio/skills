# Naming and folder structure

Name each operation, value and owner before choosing its file or import path. Read the current naming contract, then select the chapter for the actual naming or placement decision.

[Software quality](software-quality.md) owns common obligations. This index
selects the detailed authored owner; it does not replace that owner's rules.
Read the relevant chapter before changing the contract it governs.

| Decision | Read |
| --- | --- |
| The current naming contract, contextual brevity, domain nouns, methods and runtime identifiers. | [Concrete names and operations](naming/names.md) |
| Types, booleans, collections, results, processes, contexts and useful terminology comments. | [Names for values and behavioral contracts](naming/contracts.md) |
| Operation namespaces, constants, exact external names, vague words and file ownership. | [Modules, imports and file names](naming/modules.md) |
| Folder placement, capability structure, generic mechanics, packages, registries and executable composition. | [Folders express capability and ownership](naming/folders.md) |
| Package paths, public entry points and the final naming and placement checks. | [Imports, public exports and naming review](naming/exports.md) |

## Apply the guide to the actual task

Read the [current naming contract](naming/names.md) before applying an older
example. The [engineering contract chapter](engineering/contracts.md) owns
cross-project schema, field and public export requirements. Keep local names
short when their actual namespace supplies the context. Rename consumers, tests
and benchmarks together when the concept changes. The [lint rules](../references/tools/lint.md)
check file names, folder names, depth, import paths and the length of a name. They
cannot tell whether a name is the word that the domain uses.
