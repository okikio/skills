/** The engineering rules that a linter can check, for Deno lint and Oxlint.
 * @module
 * Both linters read the same rules. A rule reads the tree of a file, and a rule
 * about paths also reads folder names and manifests. No rule writes; `--fix` does.
 */
import type { Rule } from "./engine/rule.ts";
import { exportDocs } from "./rules/comments/export-docs.ts";
import { plainComments } from "./rules/comments/plain-comments.ts";
import { usefulDocs } from "./rules/comments/useful-docs.ts";
import { everyRow } from "./rules/data/every-row.ts";
import { rawSql } from "./rules/data/raw-sql.ts";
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
import { delay } from "./rules/modules/delay.ts";
import { inertModule } from "./rules/modules/inert-module.ts";
import { noEnum } from "./rules/modules/no-enum.ts";
import { noProgram } from "./rules/modules/no-program.ts";
import { exactName } from "./rules/names/exact-name.ts";
import { nameCase } from "./rules/names/name-case.ts";
import { schemaName } from "./rules/names/schema-name.ts";
import { shortName } from "./rules/names/short-name.ts";
import { benchmarkOnly } from "./rules/tests/benchmark-only.ts";
import { blindEqual } from "./rules/tests/blind-equal.ts";
import { keptResult } from "./rules/tests/kept-result.ts";
import { plainBench } from "./rules/tests/plain-bench.ts";
import { portableTest } from "./rules/tests/portable-test.ts";
import { stdExpect } from "./rules/tests/std-expect.ts";

const rules: Record<string, Rule> = {
  "bare-import": bareImport,
  "benchmark-only": benchmarkOnly,
  "blind-equal": blindEqual,
  "compact": compact,
  "delay": delay,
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
  "kept-result": keptResult,
  "member-access": memberAccess,
  "name-case": nameCase,
  "named-types": namedTypes,
  "namespace-export": namespaceExport,
  "no-enum": noEnum,
  "no-program": noProgram,
  "no-skill-import": noSkillImport,
  "one-operation": oneOperation,
  "package-import": packageImport,
  "package-url": packageUrl,
  "plain-bench": plainBench,
  "plain-comments": plainComments,
  "plain-ternary": plainTernary,
  "portable-test": portableTest,
  "raw-sql": rawSql,
  "root-import": rootImport,
  "schema-name": schemaName,
  "short-name": shortName,
  "std-expect": stdExpect,
  "typescript": typescript,
  "useful-docs": usefulDocs,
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
