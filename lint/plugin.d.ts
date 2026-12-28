/** The engineering rules that a linter can check, for Deno lint and Oxlint.
 * @module
 * Both linters read the same rules. A rule reads the tree of a file, and a rule
 * about paths also reads folder names and manifests. No rule writes; `--fix` does.
 */
import { SourceCode as SourceCode$1, Visitor } from "@oxlint/plugins";
/** A place in the text: the first position, and the one after the last. */
interface Ranged {
  range: [number, number];
}
/** The text and the tree of one file. */
type SourceCode = Pick<SourceCode$1, "ast" | "getAllComments" | "getCommentsInside" | "getText" | "text">;
/** New text for one place. */
interface Edit extends Ranged {
  text: string;
}
/** What both linters accept in a report. */
interface Diagnostic {
  /** Both linters read only its range, so a part of a comment fits here too. */
  node: Ranged;
  message: string;
  fix?: () => Edit;
}
/** What a rule gets for each file. */
interface Context {
  /** Absolute path. */
  readonly filename: string;
  readonly sourceCode: SourceCode;
  report(diagnostic: Diagnostic): void;
}
/** One rule. A linter calls `create` once for each file. */
interface Rule {
  readonly meta: {
    /** `problem` can be a bug, `suggestion` is a better way, `layout` is shape. */
    readonly type: "layout" | "problem" | "suggestion";
    /** Oxlint refuses a repair from a rule that does not say this. */
    readonly fixable?: "code";
  };
  create(context: Context): Visitor;
}
/** What each linter reads: Deno the `name`, and Oxlint the one in `meta`. */
export interface EngineeringPlugin {
  readonly name: string;
  readonly meta: {
    readonly name: string;
  };
  readonly rules: Readonly<Record<string, Rule>>;
}
/** The plugin. Each project turns on the rules that it wants. */
declare const plugin: EngineeringPlugin;
export { plugin as default };