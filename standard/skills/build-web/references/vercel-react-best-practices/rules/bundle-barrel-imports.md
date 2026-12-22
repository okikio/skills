---
title: Choose Public Imports from Measured Evidence
impact: CRITICAL
impactDescription: measure the affected route and runtime
tags: bundle, imports, tree-shaking, barrel-files, performance
---

## Choose public imports using the measured dependency graph

A barrel re-exports several modules. Its cost depends on package exports,
side effects, tree shaking, externalization and the installed build tool. Keep
workspace and package boundaries intact while investigating import cost. Read
[analyzable paths](bundle-analyzable-paths.md) for dynamic imports and the shared
[import contract](../../../../../guides/naming/modules.md) for public owners.

Where the package documents typed subpaths, import from those public paths.
For example, these MUI exports avoid private distribution paths:

```ts
import Button from "@mui/material/Button";
import TextField from "@mui/material/TextField";
```

Do not reach into a package's `src` or `dist` directory merely to shorten a graph.
Such paths may bypass supported exports, types or side-effect setup. A relative
path across workspace packages has the same problem.

Next.js can optimize named package imports through version-specific build
configuration. Inspect the installed documentation and existing defaults before
adding an entry. The documented option is experimental; enabling it is a project
decision, not a universal requirement.

Record the affected development startup, build or runtime trace, then compare
the same command and environment after the change. Inspect emitted code as well
as source imports. Historical vendor benchmark percentages are evidence for
that benchmark; they are not a prediction for this repository.

References: [Next.js optimizePackageImports](https://nextjs.org/docs/app/api-reference/config/next-config-js/optimizePackageImports),
[MUI bundle size guidance](https://mui.com/material-ui/guides/minimizing-bundle-size/).
