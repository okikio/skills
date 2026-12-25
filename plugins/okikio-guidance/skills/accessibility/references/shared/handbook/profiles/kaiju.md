# Kaiju project profile

Apply this profile to Kaiju work. It selects organization-specific identity;
the [generic method](generic.md), [required engineering contract](../start/required.md)
and current project instructions still govern how the work proceeds.

## Select the correct utility source

Research reusable Kaiju mechanics in [Kaiju-Ind/Utils](https://github.com/Kaiju-Ind/Utils).
Use its actual package manifests, exports, source, tests and resolved consumer
artifacts. Personal [okikio/utils](https://github.com/okikio/utils) is a separate
repository. Neither repository's package scope is an alias for the other.

Follow the shared [utility selection procedure](https://github.com/okikio/skills/blob/f87b6d8be913b4291ea90217739fd399cebd75bd/standard/skills/use-utils/references/projects.md)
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

Select the Kaiju profile in the consumer and run the
[discovery procedure](generic.md#pick-the-next-repository-to-inspect).
The [Kaiju candidates](systems.json) list shared tooling, service and
infrastructure responsibilities. Verify each relationship at the caller's
revision. Record project-specific consumers, integrations and migration
obligations in the project's `relatedSystems` entries.

For example, when a checkout change affects workspace access, trace the
caller in Core and the commercial contract in Billing. Check what each
side records when a request fails or repeats. If a release must change,
follow the actual workflow reference to its provider and inspect the
deployment configuration in the repository that owns it. Read only the
additional product or infrastructure sources that affect this path.

For CI use Ubicloud where the existing project selects it, or GitHub-hosted
runners when that is the verified contract. Inspect actual runner labels, prices,
queue times, machine limits and shared workflows. Do not change runner or cache
policy merely to match this profile. Use native GitHub PR stacks, favor rebase
merge where permitted, and follow the [PR delivery procedure](https://github.com/okikio/skills/blob/f87b6d8be913b4291ea90217739fd399cebd75bd/standard/skills/prepare-pull-requests/references/pulls.md).
Keep private environment details and credential locations in the project-owned
record, not in public guidance.
