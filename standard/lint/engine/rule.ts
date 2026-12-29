/** The part of a lint rule that Deno lint and Oxlint both understand.
 * @module
 * The types come from Oxlint, because its tree is described completely. This file
 * leaves out what Deno does not have: tokens, scopes, options and message ids. A rule that needs one of them does not compile, so nobody finds out
 * in the other linter. Neither linter gives a rule the types of the program.
 */
import type {
  ESTree,
  SourceCode as OxlintSource,
  Visitor,
} from "@oxlint/plugins";

export type { ESTree, Visitor };

/** Any part of the tree. `type` tells which one. */
export type Node = ESTree.Node;

/** A name in the code. A property, a type and a variable all have this shape. */
export type Identifier = Extract<Node, { type: "Identifier" }>;

/** A place in the text: the first position, and the one after the last. */
export interface Ranged {
  range: [number, number];
}

/** The text and the tree of one file. */
export type SourceCode = Pick<
  OxlintSource,
  "ast" | "getAllComments" | "getCommentsInside" | "getText" | "text"
>;

/** New text for one place. */
export interface Edit extends Ranged {
  text: string;
}

/** What both linters accept in a report. */
interface Diagnostic {
  /** Both linters read only its range, so a part of a comment fits here too. */
  node: Ranged;
  message: string;
  /** `--fix` applies it, so the program must do the same afterwards. */
  fix?: () => Edit;
  /** Deno prints it below the message. */
  hint?: string;
  /** Oxlint applies the first one with `--fix-suggestions`. Deno has none, and leaves
   * this field alone. */
  suggest?: { desc: string; fix: () => Edit }[];
}

/** What a rule gets for each file. */
export interface Context {
  /** Absolute path. */
  readonly filename: string;
  readonly sourceCode: SourceCode;
  report(diagnostic: Diagnostic): void;
}

/** One rule. A linter calls `create` once for each file. */
export interface Rule {
  readonly meta: {
    /** `problem` can be a bug, `suggestion` is a better way, `layout` is shape. */
    readonly type: "layout" | "problem" | "suggestion";
    /** Oxlint refuses a repair from a rule that does not say this. */
    readonly fixable?: "code";
    /** The same for a repair that changes what the program does. */
    readonly hasSuggestions?: true;
  };
  create(context: Context): Visitor;
}
