# Format code to reveal structure

Use the project formatter and preserve technical meaning. Read the expressions chapter for scope and line-breaking choices; read the structure chapter for control flow, comments, JSX and final review.

[Software quality](software-quality.md) owns common obligations. This index
selects the detailed authored owner; it does not replace that owner's rules.
Read the relevant chapter before changing the contract it governs.

| Decision | Read |
| --- | --- |
| Formatting scope, calls, objects, arrays, function signatures, imports and type expressions. | [Format expressions and signatures](formatting/expressions.md) |
| Control flow, blank lines, comments, callbacks, chains, JSX and review priorities. | [Format control flow and narrative structure](formatting/structure.md) |

## Apply the guide to the actual task

The configured formatter and current repository instructions govern mechanical
style. The [lint rules](../references/tools/lint.md) check short calls, one-line
guards and imports by name, and repair most of them; run the repair before you
format by hand. Keep behavior changes separate from unrelated formatting. Use the
[engineering documentation chapter](engineering/documentation.md) for comment
and explanation obligations; formatting alone does not make a contract clear.
