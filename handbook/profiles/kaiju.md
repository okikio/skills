# Kaiju project profile

Apply this profile to Kaiju work. It selects organization-specific identity;
the [generic method](generic.md), [required engineering contract](../start/required.md)
and current project instructions still govern how the work proceeds.

## Select the correct utility source

Research reusable Kaiju mechanics in [Kaiju-Ind/Utils](https://github.com/Kaiju-Ind/Utils).
Use its actual package manifests, exports, source, tests and resolved consumer
artifacts. Personal [okikio/utils](https://github.com/okikio/utils) is a separate
repository. Neither repository's package scope is an alias for the other.

Follow the shared [utility selection procedure](../../skills/use-utils/references/projects.md)
for evidence and compatibility checks. Personal API examples in the utility
skill do not become Kaiju APIs by replacing an import prefix. A source version
also does not prove registry publication, installed availability or runtime
compatibility. Keep a currently selected capability when it satisfies the task.

## Bind the remaining choices from the project

Record the source, branch, utility identity, installed versions, supported hosts,
commands and acceptance evidence in the existing [project contract](project.md).
The organization name does not determine deployment, database, queue, billing,
authentication or telemetry choices. Inspect the actual application and its
adjacent consumers before adding or changing any of those owners.

Keep current project facts and operational records in the project's own record
system. The shared public guidance must not import private incidents, secrets,
personal storage links or outdated service pins. Reusable lessons can be stated
without copying restricted evidence into this profile.

## Connected Kaiju systems

Use these repository roles as discovery candidates. Confirm the actual repository,
revision, ownership and dependency from source before changing a contract.

| Repository | Consult when the work affects |
| --- | --- |
| `Kaiju-Ind/GitHub` | Shared workflows, CI, package publishing, release and organization tooling |
| `Kaiju-Ind/Utils` | Reusable operations, exports, runtime support and package contracts |
| `Kaiju-Ind/Core` | Accounts, workspaces, gateway, API entrypoints and integrations |
| `Kaiju-Ind/Billing` | Products, plans, billing contracts and billing deployments |
| `Kaiju-Ind/Intelligence`, `Kaiju-Ind/Signals`, `Kaiju-Ind/Crawl` | Product-specific behavior and actual callers |
| `Kaiju-Ind/Infrastructure` | Deployment ownership, shared infrastructure, runtime and service configuration |

For CI use Ubicloud where the existing project selects it, or GitHub-hosted
runners when that is the verified contract. Inspect actual runner labels, prices,
queue times, machine limits and shared workflows. Do not change runner or cache
policy merely to match this profile. Use native GitHub PR stacks, favor rebase
merge where permitted, and follow the [PR delivery procedure](../../skills/prepare-pull-requests/references/pulls.md).
Keep private environment details and credential locations in the project-owned
record, not in public guidance.
