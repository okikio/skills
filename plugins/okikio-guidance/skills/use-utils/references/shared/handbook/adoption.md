# Adopt the guidance in an existing project

Adoption should make the next real task easier to perform and verify. Begin with
the target repository's current instructions, source revision, local changes,
installed guidance and task commands. Preserve existing decisions that still
apply. The shared source is personal engineering guidance; the
[project profile](profiles/README.md) selects any organization-specific contract.

## Start with native skills

Use one Mise declaration for `standard/` and sync the locked collection.
Keep the consumer's startup instructions and checks in its own repository.
Point them at the installed startup contract and router. Give agents a
[lint task of their own](../references/tools/lint.md#turn-it-on), and prove with an
undocumented export that it reports. The source checkout's README gives the
declaration and paths.

## Move a project from the managed installation

1. Record the old revision, profile and generated file list from the project's
   receipt. Compare each managed path with Git and its recorded digest. Stop on
   local changes. Preserve local research, scripts and bindings.
2. Move project decisions into repository-owned instructions and CI. Remove
   generated task imports, workflow steps and startup markers only after their
   callers use project commands. Keep local instructions for both hosts.
3. Remove only reviewed generated paths. Choose one installation route from the
   source README. Commit its lock and declaration together. On a fresh checkout
   restore the catalog and open `.agents/work-standard/START.md`.
   Follow its links to the handbook and the selected project profile.
4. Verify all expected skills in each supported host, run the project's existing
   checks and repeat the restore with unrelated instructions in place. For a
   collision, preserve the existing path and resolve its owner before retrying.
   Restore the prior Git revision and its lock together to roll back.

The collection publisher owns distribution integrity and guidance example checks.
The consumer controls its dependency updates and qualification policy. Installing
a skill must never rewrite a project configuration.

## Verify the installed route with a real task

Check the exact generated or checked-out tree: links, metadata, resources,
profile identity, native entry points and source revision. Start a fresh host
session and choose one small representative task. Confirm that the agent locates
the current source, loads the relevant method and uses existing tooling. Inspect
the result and the evidence behind its decision.

Then use a bounded case with a missing prerequisite or unexpected result. The
agent should preserve the observation and select a valid next action. It should
not invent a command, claim that documentation executed or introduce unrelated
infrastructure. Record installation checks, observed host loading and task
behavior separately. Repeat the relevant checks when those contracts change.

## Maintain one connected source

Update the owning guide or reference first, then its routes, generated outputs,
examples and applicable evaluations. Keep generated copies reproducible. Retire
obsolete entry points after migrating their current consumers.

Keep project facts in project records and reusable methods in the collection.
Historical reports, private incident evidence, credentials and session-specific
storage links do not belong in a public guidance package.

## Use a reproducible guidance toolchain

The source collection's `mise.toml` pins Deno for the tooling and Node for
evaluation fixtures. From its root, `mise install` prepares both runtimes.
Run `mise run check` for the source checks. CI uses the same frozen Deno task
graph and reuses downloaded dependencies. A fresh cache needs registry access.

Run `mise run distribution` in the source checkout to exercise both installers,
and `mise run standard:install-test` for the lint rules. Never import a remote task folder to use the catalog.

## Turn a recurring failure into a project check

Start with the consumer's existing `.config/guidance/project.json`. Suppose a
web package reaches into a server directory, generated types appear beside
handwritten code and a release loses the document that identifies its owners.
The following example selects checks for that repository. Replace the example
names with the package names and paths in the consumer.

```json
{
  "schemaVersion": 1,
  "profile": "personal",
  "utilities": "okikio/utils",
  "maxPackageDepth": 4,
  "scriptNaming": "kebab-case",
  "requiredFiles": ["deno.json", "docs/ownership.md"],
  "artifacts": [{ "suffix": ".generated.ts", "directory": "generated" }],
  "forbiddenDependencies": [{ "from": "@fixture/web", "to": "@fixture/server" }],
  "exceptions": [{
    "rule": "file-name",
    "path": "web/legacy_route.ts",
    "reason": "Web maintainers will rename the published route with its consumers in the next major release.",
    "expiresOn": "2027-03-01"
  }]
}
```

Review the policy change with the full maintained source. On subsequent runs,
the checker selects changed files. A manifest edit expands literal import checks
to unchanged consumers. Required files and expired exceptions are checked even
when the tree is clean. An exception stops applying at the start of its UTC date.
Resolve the violation or renew the decision with evidence. Never suppress all
violations in a package to accommodate one generated path.

- Each dot-separated script filename segment must follow the selected style,
  `kebab-case` or `snake_case`. Leave the option out for mixed framework naming.
- Required paths identify tracked or unignored ordinary UTF-8 text files.
  Artifact rules compare literal suffixes, longest first. Excluded trees stay
  outside artifact checks. Review `exclude` when generated output lives in `dist`.
- A dependency restriction uses manifest names. It covers literal package
  imports, including subpaths, and relative access to the prohibited owner.
  Check computed imports and resolver aliases with the target runtime.
- A cross-package diagnostic can suggest an unambiguous public entry point.
  Inspect its exported symbols and run a real consumer before replacing the
  import. A filename match cannot prove condition selection or API equivalence.
