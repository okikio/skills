/** Rules for the place and the name of a file. They read folder names, not code.
 * @module
 */
import { basename, dirname, relative } from "node:path";
import { owner, siblings } from "./owners.js";
import { file, generated } from "./report.js";

/** Names that say nothing about what is inside. */
const vague =
  /^(?:helpers?|utils?|utilities|common|shared|misc|stuff|core|base|general)$/;
/** Folders that group code by the kind of syntax. */
const syntax = /^(?:classes|functions|interfaces|enums)$/;
/** Folders whose tree is the address of a page. */
const routes = /^(?:pages|routes|app)$/;
const kebab = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
/** Words that many sibling files share for a good reason: a protocol, and React hooks. */
const families = new Set(["oauth", "use"]);
/** Roles after a dot, such as `.test` in `queue.test.ts`. */
const stem = (/** @type {string} */ name) => name.split(".")[0] ?? "";

/** Name a file after its one concept, in kebab-case, without its folder's name.
 * A route file keeps the characters that its framework reads.
 * @type {Deno.lint.Rule} */
export const fileName = {
  create(context) {
    return {
      Program() {
        const name = basename(context.filename);
        const own = stem(name).replace(/^_+/, "");
        const folder = basename(dirname(context.filename));
        if (/^[[($+]/.test(name) || own === "") return;
        if (/\.spec\./.test(name)) {
          return file(
            context,
            `Name it ${
              name.replace(".spec.", ".test.")
            }. One suffix finds every test.`,
          );
        }
        // Deno's own suffix for a test is `_test`.
        // An Astro component has the name that a page writes: `<ButtonLink />`.
        const component = name.endsWith(".astro") && /^[A-Z]\w*$/.test(own);
        if (!component && !kebab.test(own.replace(/_(?:test|bench)$/, ""))) {
          return file(context, `Use kebab-case for the file name ${name}.`);
        }
        if (vague.test(own)) {
          return file(
            context,
            `"${own}" can hold anything. Name the file after what it does.`,
          );
        }
        const parent = folder.replace(/s$/, "");
        if (parent.length > 2 && own.startsWith(`${parent}-`)) {
          file(
            context,
            `The folder already says "${folder}". Name the file ${
              name.slice(name.indexOf(parent) + parent.length + 1)
            }.`,
          );
        }
      },
    };
  },
};

/** Give a folder one capability. Only the first code file of a folder reports, so
 * one wrong folder is one finding.
 * @type {Deno.lint.Rule} */
export const folderName = {
  create(context) {
    return {
      Program() {
        const folder = dirname(context.filename);
        const first = siblings(folder)[0];
        if (first && first !== basename(context.filename)) return;
        const root = owner(folder)?.root;
        if (!root) return;
        const parts = relative(root, folder).split(/[\\/]/).filter(Boolean);
        const last = parts.at(-1);
        const bad = parts.find((part) => vague.test(part));
        if (bad) {
          file(
            context,
            `The folder "${bad}" can hold anything. Name the capability, or move each file to its owner.`,
          );
        } else if (last && syntax.test(last)) {
          file(
            context,
            `Group by capability, not by kind of syntax ("${last}").`,
          );
        } else if (/^__(?:tests|mocks)__$/.test(last ?? "")) {
          file(context, "Put the test beside its source as `name.test.ts`.");
        } else if (
          /(?:^|\/)tests?\/(?:unit\/)?src(?:\/|$)/.test(parts.join("/"))
        ) {
          file(
            context,
            "Do not copy the source tree under tests. Put the test beside its source.",
          );
        } else if (
          parts.length > 4 && !parts.some((part) => routes.test(part))
        ) {
          file(
            context,
            `${parts.length} folders deep in its package. Four is the limit; let a parent carry less.`,
          );
        }
      },
    };
  },
};

/** Report `preview-page.ts`, `preview-size.ts` and `preview-theme.ts`. A prefix
 * that three files share is a folder that nobody made.
 * @type {Deno.lint.Rule} */
export const folderPrefix = {
  create(context) {
    return {
      Program() {
        const name = basename(context.filename);
        const [prefix, ...rest] = stem(name).split("-");
        if (!prefix || !rest.length || families.has(prefix)) return;
        const family = new Set(
          siblings(dirname(context.filename)).map(stem).filter((item) =>
            item.startsWith(`${prefix}-`)
          ),
        );
        // The first file reports for all of them.
        if (family.size < 3 || [...family][0] !== stem(name)) return;
        if (/\.(?:test|bench)\./.test(name)) return;
        file(
          context,
          `${family.size} files here start with "${prefix}-". Make the folder ${prefix}/ and drop the prefix.`,
        );
      },
    };
  },
};

/** Report a file of more than 500 lines. From about 300 lines, look for a second
 * responsibility: keep the main idea in the file and move the details out.
 * @type {Deno.lint.Rule} */
export const fileSize = {
  create(context) {
    return {
      Program() {
        if (generated.test(context.filename)) return;
        const lines = context.sourceCode.text.replace(/\r?\n$/, "")
          .split(/\r?\n/).length;
        if (lines > 500) {
          file(context, `${lines} lines exceed 500. Split by responsibility.`);
        }
      },
    };
  },
};

/** Report `pay.handler.ts` without `pay.definition.ts`. The definition says what
 * comes in and goes out, and the handler does the work. A reader who has one looks
 * for the other in the same folder, under the same name.
 * @type {Deno.lint.Rule} */
export const handlerPair = {
  create(context) {
    return {
      Program() {
        const [concept, role] = basename(context.filename).split(".");
        if (role !== "handler") return;
        const wanted = `${concept}.definition`;
        const near = siblings(dirname(context.filename));
        if (near.some((name) => name.startsWith(`${wanted}.`))) return;
        file(
          context,
          `Put ${wanted}.ts beside it. It says what the handler takes and gives.`,
        );
      },
    };
  },
};
