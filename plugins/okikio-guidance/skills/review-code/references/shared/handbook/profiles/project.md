# Record selected project contracts

Complete these fields in the existing project record. Leave an irrelevant field out; mark an unresolved required choice with its owner and next evidence step.

| Field | Project value and authority |
| --- | --- |
| Intended users and first useful action | |
| Repository, branch, current source and decision records | |
| Supported runtimes, platforms and minimum versions | |
| Package manager, lockfiles and task entrypoint | |
| Maintained dependencies and public export owners | |
| Utility source, exact package scope and resolved consumer version | |
| Guidance installation form, source revision and selected profile | |
| Required host capabilities and prohibited assumptions | |
| Data classification, retention and access model | |
| Deployment environments and borrowed platform resources, if any | |
| Required checks and evidence owners | |
| Artifact, publication and promotion identities | |
| Change, publication and operational authorization | |
| Recovery, backup and temporary-resource ownership | |
| Active task record and durable recovery location | |

For each selected dependency or provider, record why the project needs it, the relevant current contract and the consumer that proves it works. Provider-specific setup belongs in the project's own instructions, with current primary-source links and verified commands.

Resolve utilities through [project utility selection](https://github.com/okikio/skills/blob/73258d72bdfd625b8644dc724db73f8ca5e6317c/standard/skills/use-utils/references/projects.md).
For a guidance submodule, record the committed gitlink and initialized state;
for a generated installation, record its manifest and source revision. Keep
project-specific checker settings and decisions outside the shared source tree.

Review this profile when a supported host, dependency, data contract or delivery promise changes. Update affected consumers and checks together. An old successful run can remain evidence for its recorded conditions without proving the new configuration.

## Identify connected systems

A repository is a system, not an assumption of independence. Use the project-owned
`relatedSystems` inventory in `.config/guidance/project.json` when available.
Each entry names a repository and the contracts it supplies. Treat it as a
routing aid, not a claim that all its contracts are used or that its current
main branch is deployed. Inspect actual workflow `uses` references, lockfiles,
exports, clients, infrastructure configuration and callers to select the relevant
repositories and revisions. Record missing sources and their effect on the task.
For public and authorized private sources use the available Git, GitHub connector,
or registry tools. Prefer read access for research and scoped write access for
an authorized publication. Never copy credential values into project records.

Keep the inventory small and maintained by the project. A change to shared tooling
requires checking its consumers, while a local wording change need not inspect
all connected systems. Use the system plan for relationships, the workstream
plan for coordinated changes and the task plan for executable details.
