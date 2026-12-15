# Engineering standards

Select the decisions affected by the task. Read the review chapter first, then the owners below. Shared obligations remain in software-quality.md; these chapters explain their rationale and application.

[Software quality](software-quality.md) owns common obligations. This index
selects the detailed authored owner; it does not replace that owner's rules.
Read the relevant chapter before changing the contract it governs.

| Decision | Read |
| --- | --- |
| Source identity, reader needs and the system review before editing. | [Engineering review and authority](engineering/review.md) |
| Dependency direction, composition, observation, lifetimes and compatibility removal. | [Architecture, state and resource ownership](engineering/ownership.md) |
| Contextual names, fields, validated data and deliberate public exports. | [Names, schemas and public contracts](engineering/contracts.md) |
| Structural formatting, public and internal comments, mental models and visuals. | [Formatting and useful documentation](engineering/documentation.md) |
| Logging, CLI grammar, configuration, compiler tooling, UI lifecycle and library reuse. | [Integrations retain their selected owners](engineering/integrations.md) |
| Tests, property checks, workloads, bounds, native tooling, artifacts and completion evidence. | [Verify behavior and the delivered artifact](engineering/verification.md) |

## Apply the guide to the actual task

Start with [review and authority](engineering/review.md), then load the chapters
for affected contracts. Follow actual project package exports, selected tools
and resource lifetimes. Architecture examples do not prescribe a new layout.
For broader design choices, use the [library architecture guide](library-first-architecture-guidebook.md).
