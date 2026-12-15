# Adopt UX checks without replacing the project's linter

Use the [Outtrue 1.1.0 rule set](https://github.com/jakubkrehel/outtrue/tree/e3e630c989e185b8e5a2a9ca381c4a935498f07d)
to catch candidate UX defects in web UI source. It is an ESLint-compatible
JavaScript plugin, not a Deno lint plugin. Its [published options](https://github.com/jakubkrehel/outtrue/blob/e3e630c989e185b8e5a2a9ca381c4a935498f07d/OPTIONS.md)
define the project settings.

The [UX pilot configuration](../assets/oxlint-ux.json) explicitly accounts for
all 81 rules in the pinned release: 29 warnings and 52 disabled rules. It turns
off Oxlint's default correctness category because this is a separate UX pass.
Do not extend or replace a project's existing lint configuration with this
file without reconciling its categories. Neither the configuration nor a skill
installation changes application files, installs dependencies, or runs hooks.

## Select the host and scope

- For a Solid or React JSX/TSX frontend using Tailwind, use Oxlint 1.98.0 and
  Outtrue 1.1.0 as a paired, reviewed pilot. Solid component wrappers, generated
  classes, custom variant builders and portal semantics require separate
  fixtures. A React-specific rule does not become a Solid rule.
- For Astro, Vue or Svelte markup, use the matching ESLint parser where needed.
  Oxlint's script coverage is not proof that it checked template markup.
  Do not deploy the pilot unchanged to those projects.
- Keep Deno's native lint task, custom Deno plugins and type checks. Deno's
  plugin API has a different AST and lifecycle. Run Oxlint as a separate
  task through the existing package manager in a frontend workspace.
- A service, library, Rust crate or infrastructure repository without a web UI
  does not need this pass. A monorepo scopes it to actual frontend packages.

Verify the resolved dependency versions and peer constraints before use.
For example, from a pnpm frontend workspace:

```sh
pnpm add -D -E oxlint@1.98.0 outtrue@1.1.0
```

Copy the [pilot asset](../assets/oxlint-ux.json) to a new
`.oxlintrc.ux.json` in that workspace. Review source and change the
`ignorePatterns` to exclude only reviewed generated files or non-shipping test
fixtures. Do not hide production components from the check. Set `settings.outtrue` to the verified theme
stylesheets, primitive folder and import aliases when applicable. For example,
a Tailwind package with a real `src/ui` registry and `src/styles/app.css` may use:

```json
{
  "settings": {
    "outtrue": {
      "primitives": "src/ui",
      "theme": ["src/styles/app.css"],
      "alias": { "#/": "src/" }
    }
  }
}
```

This is a configuration fragment, not a complete replacement. Add it to the
pilot asset only if the paths match. Run from the package that owns the config.
The plugin resolves theme files, aliases and primitive folders using the
working directory and nearest package metadata. Run from the same directory
in CI. Restrict the command to actual UI sources, for example:

```sh
pnpm exec oxlint --config .oxlintrc.ux.json src
```

## Move a warning into a gate only after evidence

Check a positive and a negative fixture for every rule you promote, including
actual primitives and framework syntax. Collect the initial report, fix real
defects, measure runtime and triage false positives. Keep the ordinary lint,
type, build, browser, and accessibility checks. Use a documented, scoped
exception with a reason and an owner when a rule cannot express the actual
contract; never use a blanket suppression or an unreviewed baseline.

The initial configuration uses warnings, not errors. It explicitly selects
WCAG AA for text contrast instead of the plugin's default APCA calculation.
The image-name rule does not check native img alternative text in this
release; keep the existing alt-text check. The icon-button rule defaults to
components named Button; configure actual wrappers and native buttons when
needed. The sticky-hover detector understands a React state setter, not a
Solid signal. Closed-variant checks need the actual primitive folder.
Transition-list diagnostics are
heuristic, not CSS validity proof. Rendered contrast, keyboard behavior, touch,
names, focus, visual layout and motion still need [browser verification](verification.md).

The disabled rules include project-specific naming, class, token, registry,
import, and composition conventions; framework-specific checks; and visual
judgment that needs human review. Configure a rule only if its implied
architecture matches the real project. Map restricted classes to verified
local design decisions. Check dev-only imports and debug routes against the
built production artifact; a dynamic import alone does not exclude code.
Image sizing and lazy motion features depend on the actual renderer and
animation runtime. Never enable `outtrue/no-comments`:
the [comment contract](../../../references/comments.md) requires useful
TSDoc and explanations of non-obvious invariants. Do not treat warnings as
errors by adding a global deny-warnings switch before the pilot is reviewed.

Retest the complete rule inventory and fixtures when upgrading either host or
plugin. New rules stay disabled until explicitly reviewed. No automatic fix,
package install, generated-file edit or CI policy change follows from reading
this reference.
