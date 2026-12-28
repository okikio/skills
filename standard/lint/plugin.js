/** The engineering rules that a linter can check, for Deno lint and Oxlint.
 * @module
 * Both engines read the same visitors. A rule reads the file, and a rule about
 * paths also reads folder names and manifests. No rule writes; `--fix` does.
 */
import * as data from "./rules/data.js";
import * as docs from "./rules/docs.js";
import * as files from "./rules/files.js";
import * as format from "./rules/format.js";
import * as imports from "./rules/imports.js";
import * as names from "./rules/names.js";
import * as runtime from "./rules/runtime.js";
import * as tests from "./rules/tests.js";

/** Oxlint uses `meta.name` for the prefix and needs `fixable` before it accepts a fix.
 * @param {Deno.lint.Rule} rule */
const fixable = (rule) => ({ meta: { fixable: "code" }, ...rule });

/** The plugin. Each project turns on the rules that it wants. */
const plugin = {
  name: "okikio",
  meta: { name: "okikio" },
  rules: {
    "bare-import": fixable(imports.bareImport),
    "benchmark-only": fixable(tests.benchmarkOnly),
    "blind-equal": tests.blindEqual,
    "compact": fixable(format.compact),
    "delay": runtime.delay,
    "exact-name": names.exactName,
    "export-docs": docs.exportDocs,
    "file-extension": fixable(imports.fileExtension),
    "file-name": files.fileName,
    "file-size": files.fileSize,
    "folder-name": files.folderName,
    "folder-prefix": files.folderPrefix,
    "guard": fixable(format.guard),
    "handler-pair": files.handlerPair,
    "inert-module": runtime.inertModule,
    "kept-result": tests.keptResult,
    "member-access": fixable(format.memberAccess),
    "name-case": names.nameCase,
    "named-types": fixable(imports.namedTypes),
    "namespace-export": fixable(imports.namespaceExport),
    "no-enum": runtime.noEnum,
    "no-program": runtime.noProgram,
    "no-skill-import": imports.noSkillImport,
    "package-import": fixable(imports.packageImport),
    "package-url": imports.packageUrl,
    "plain-comments": fixable(docs.plainComments),
    "plain-ternary": format.plainTernary,
    "portable-test": fixable(tests.portableTest),
    "raw-sql": data.rawSql,
    "root-import": fixable(imports.rootImport),
    "schema-name": names.schemaName,
    "short-name": names.shortName,
    "std-expect": tests.stdExpect,
    "typescript": runtime.typescript,
    "useful-docs": docs.usefulDocs,
  },
};
export default plugin;
