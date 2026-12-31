/** The engineering rules that a linter can check, for Deno lint and Oxlint.
 * @module
 * Both linters read the same rules. A rule reads the tree of a file, and a rule
 * about paths also reads folder names and manifests. No rule writes; `--fix` does.
 */
import type { Rule } from "./engine/rule.ts";
import { copiedDocs } from "./rules/comments/copied-docs.ts";
import { exportDocs } from "./rules/comments/export-docs.ts";
import { plainComments } from "./rules/comments/plain-comments.ts";
import { usefulDocs } from "./rules/comments/useful-docs.ts";
import { booleanFields } from "./rules/data/boolean-fields.ts";
import { everyRow } from "./rules/data/every-row.ts";
import { outerDatabase } from "./rules/data/outer-database.ts";
import { rawSql } from "./rules/data/raw-sql.ts";
import { schemaPlace } from "./rules/data/schema-place.ts";
import { zodForm } from "./rules/data/zod-form.ts";
import { zodTrap } from "./rules/data/zod-trap.ts";
import { fileName } from "./rules/files/file-name.ts";
import { fileSize } from "./rules/files/file-size.ts";
import { folderName } from "./rules/files/folder-name.ts";
import { folderPrefix } from "./rules/files/folder-prefix.ts";
import { handlerPair } from "./rules/files/handler-pair.ts";
import { oneOperation } from "./rules/files/one-operation.ts";
import { typescript } from "./rules/files/typescript.ts";
import { bareImport } from "./rules/imports/bare-import.ts";
import { fileExtension } from "./rules/imports/file-extension.ts";
import { namedTypes } from "./rules/imports/named-types.ts";
import { namespaceExport } from "./rules/imports/namespace-export.ts";
import { noSkillImport } from "./rules/imports/no-skill-import.ts";
import { packageImport } from "./rules/imports/package-import.ts";
import { packageUrl } from "./rules/imports/package-url.ts";
import { rootImport } from "./rules/imports/root-import.ts";
import { compact } from "./rules/layout/compact.ts";
import { guard } from "./rules/layout/guard.ts";
import { hoverOnly } from "./rules/layout/hover-only.ts";
import { memberAccess } from "./rules/layout/member-access.ts";
import { plainTernary } from "./rules/layout/plain-ternary.ts";
import { abortTimeout } from "./rules/modules/abort-timeout.ts";
import { delay } from "./rules/modules/delay.ts";
import { inertModule } from "./rules/modules/inert-module.ts";
import { keptFormat } from "./rules/modules/kept-format.ts";
import { noEnum } from "./rules/modules/no-enum.ts";
import { noProgram } from "./rules/modules/no-program.ts";
import { taskArguments } from "./rules/modules/task-arguments.ts";
import { usingEscape } from "./rules/modules/using-escape.ts";
import { exactName } from "./rules/names/exact-name.ts";
import { nameCase } from "./rules/names/name-case.ts";
import { schemaName } from "./rules/names/schema-name.ts";
import { shortName } from "./rules/names/short-name.ts";
import { booleanProps } from "./rules/react/boolean-props.ts";
import { effectCleanup } from "./rules/react/effect/cleanup.ts";
import { effectEvent } from "./rules/react/effect/event.ts";
import { effectParent } from "./rules/react/effect/parent.ts";
import { effectStore } from "./rules/react/effect/store.ts";
import { lateEvent } from "./rules/react/late-event.ts";
import { modernReact } from "./rules/react/modern-react.ts";
import { renderedZero } from "./rules/react/rendered-zero.ts";
import { solidAccessor } from "./rules/solid/accessor.ts";
import { solidAttribute } from "./rules/solid/attribute.ts";
import { solidDeps } from "./rules/solid/deps.ts";
import { solidFor } from "./rules/solid/for.ts";
import { solidProps } from "./rules/solid/props.ts";
import { solidReturn } from "./rules/solid/return.ts";
import { solidSnapshot } from "./rules/solid/snapshot.ts";
import { solidWrite } from "./rules/solid/write.ts";
import { optionOrder } from "./rules/tanstack/option-order.ts";
import { queryClient } from "./rules/tanstack/query/client.ts";
import { queryDeps } from "./rules/tanstack/query/deps.ts";
import { queryKey } from "./rules/tanstack/query/key.ts";
import { queryOptions } from "./rules/tanstack/query/options.ts";
import { queryRest } from "./rules/tanstack/query/rest.ts";
import { queryResult } from "./rules/tanstack/query/result.ts";
import { stableRows } from "./rules/tanstack/stable-rows.ts";
import { stateSelect } from "./rules/tanstack/state-select.ts";
import { benchSetup } from "./rules/tests/bench-setup.ts";
import { benchmarkOnly } from "./rules/tests/benchmark-only.ts";
import { blindEqual } from "./rules/tests/blind-equal.ts";
import { keptResult } from "./rules/tests/kept-result.ts";
import { plainBench } from "./rules/tests/plain-bench.ts";
import { portableTest } from "./rules/tests/portable-test.ts";
import { stdExpect } from "./rules/tests/std-expect.ts";

const rules: Record<string, Rule> = {
  "abort-timeout": abortTimeout,
  "bare-import": bareImport,
  "bench-setup": benchSetup,
  "benchmark-only": benchmarkOnly,
  "blind-equal": blindEqual,
  "boolean-fields": booleanFields,
  "boolean-props": booleanProps,
  "compact": compact,
  "copied-docs": copiedDocs,
  "delay": delay,
  "effect-cleanup": effectCleanup,
  "effect-event": effectEvent,
  "effect-parent": effectParent,
  "effect-store": effectStore,
  "every-row": everyRow,
  "exact-name": exactName,
  "export-docs": exportDocs,
  "file-extension": fileExtension,
  "file-name": fileName,
  "file-size": fileSize,
  "folder-name": folderName,
  "folder-prefix": folderPrefix,
  "guard": guard,
  "handler-pair": handlerPair,
  "hover-only": hoverOnly,
  "inert-module": inertModule,
  "kept-format": keptFormat,
  "kept-result": keptResult,
  "late-event": lateEvent,
  "member-access": memberAccess,
  "modern-react": modernReact,
  "name-case": nameCase,
  "named-types": namedTypes,
  "namespace-export": namespaceExport,
  "no-enum": noEnum,
  "no-program": noProgram,
  "no-skill-import": noSkillImport,
  "option-order": optionOrder,
  "outer-database": outerDatabase,
  "one-operation": oneOperation,
  "package-import": packageImport,
  "package-url": packageUrl,
  "plain-bench": plainBench,
  "plain-comments": plainComments,
  "plain-ternary": plainTernary,
  "portable-test": portableTest,
  "query-client": queryClient,
  "query-deps": queryDeps,
  "query-key": queryKey,
  "query-options": queryOptions,
  "query-rest": queryRest,
  "query-result": queryResult,
  "raw-sql": rawSql,
  "rendered-zero": renderedZero,
  "root-import": rootImport,
  "schema-name": schemaName,
  "schema-place": schemaPlace,
  "short-name": shortName,
  "solid-accessor": solidAccessor,
  "solid-attribute": solidAttribute,
  "solid-deps": solidDeps,
  "solid-for": solidFor,
  "solid-props": solidProps,
  "solid-return": solidReturn,
  "solid-snapshot": solidSnapshot,
  "solid-write": solidWrite,
  "stable-rows": stableRows,
  "state-select": stateSelect,
  "std-expect": stdExpect,
  "task-arguments": taskArguments,
  "typescript": typescript,
  "useful-docs": usefulDocs,
  "using-escape": usingEscape,
  "zod-form": zodForm,
  "zod-trap": zodTrap,
};

/** What each linter reads: Deno the `name`, and Oxlint the one in `meta`. */
export interface EngineeringPlugin {
  readonly name: string;
  readonly meta: { readonly name: string };
  readonly rules: Readonly<Record<string, Rule>>;
}

/** The plugin. Each project turns on the rules that it wants. */
const plugin: EngineeringPlugin = {
  name: "okikio",
  meta: { name: "okikio" },
  rules,
};
export default plugin;
