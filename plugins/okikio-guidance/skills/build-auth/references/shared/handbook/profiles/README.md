# Bind the method to the project

A profile records the project's selected contracts. It keeps an example's runtime, provider or package choice from becoming an accidental requirement elsewhere.

Skills: `plan-changes`.

Use the [generic profile](generic.md) for the shared method. Apply the [Kaiju
profile](kaiju.md) to Kaiju work and use the personal utility route for other
projects, as defined by [project utility selection](https://github.com/okikio/skills/blob/f87b6d8be913b4291ea90217739fd399cebd75bd/standard/skills/use-utils/references/projects.md).
This chooses where to research reuse; it does not authorize a dependency install,
replace a working capability or change a project's public package scope.

Fill the [project profile](project.md) only where current repository instructions
or accepted decisions require a concrete choice. Reuse an existing project
contract instead of creating a second record. Whole-project installations keep
their selected profile and checker configuration under `.config/guidance/`,
outside any shared guidance submodule.

The folder name, origin of a guide or presence of a dependency does not select a profile. A profile must name the actual supported outcome, tools, hosts and owners. Version-sensitive facts come from current source, installed dependencies and primary documentation.

Changes to a profile can affect consumers, tests, deployment, recovery and acceptance evidence. Trace those effects before applying a new requirement to existing work.
