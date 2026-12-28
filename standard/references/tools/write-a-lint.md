# Write a lint rule

Read this before you write or change a rule for Oxlint or Deno lint, or a repair for one.
[Lint rules](lint.md) lists what exists. It comes from the source of both linters.

A good rule has one demand, reads the tree of the code, and is silent when it is not sure.
A good repair does not change what the program does.

## Before you write one

1. Look for a public rule. `oxlint --rules` lists more than 800.
2. Ask if the code proves it. A lint sees names, structure, comments and files. It does
   not see if a comment is true.
3. Ask who must know it. A rule about types needs the type checker. Neither linter gives
   types to a rule of yours, so use a built-in rule of `oxlint --type-aware`, or write a
   type that makes the mistake impossible.
4. Write the wrong and the right code first, with the text after the repair.

## TypeScript, for both linters

Deno lint and Oxlint both call `create(context)` once for each file. It returns functions
by node type, and the linter walks the tree once for all rules. The tree has the ESTree
shape in both. One rule can therefore serve both, when it uses only what both have:

| | Both | Only Oxlint |
| --- | --- | --- |
| Text and tree | `text`, `ast`, `getText`, `parent` | |
| Comments | `getAllComments`, `getCommentsInside` | `commentsExistBetween` |
| Names | An `Identifier` with its `parent` | Scopes: `getScope`, `getDeclaredVariables` |
| Words | | Tokens: `getFirstToken`, `getTokenAfter` |
| Report | `node` with a `range`, `message`, one `fix` | `messageId`, `data`, `suggest` |
| Rule | `create` | `createOnce`, `options`, `schema` |

Let the compiler keep this promise. Give a rule a context type with only the first column.
A rule that calls `getScope` then does not compile, and nobody finds out in the other
linter:

```ts
import type { SourceCode, Visitor } from "@oxlint/plugins";

/** A place in the text. */
interface PlaceType {
  /** The first position, and the one after the last. */
  range: [number, number];
}

/** One problem, as both linters read it. */
interface ProblemType {
  /** Both linters read only the range, so a part of a comment fits too. */
  node: PlaceType;
  /** What to write in its place. */
  message: string;
}

/** What a rule gets for each file. */
interface ContextType {
  /** Absolute path of the file. */
  readonly filename: string;
  /** The text and the tree, without what Deno does not have. */
  readonly sourceCode: Pick<SourceCode, "ast" | "getText" | "text">;
  /** Send one problem to the linter. */
  report(problem: ProblemType): void;
}

/** Report `enum`. It adds code that no type checker can remove. */
export const noEnum = {
  /** Called once for each file. The linter calls the result for each node. */
  create: (context: ContextType): Visitor => ({
    TSEnumDeclaration: (node) =>
      context.report({ node, message: "Use an object with `as const`." }),
  }),
};
```

Differences that cost time:

- `getCommentsBefore` returns the comments that touch the node in Oxlint, and every comment
  from the start of the file in Deno. Build an index from `getAllComments`.
- Deno ends the range of `...rows` after its dots. It does not know the selector
  `:function`.
- A nested pattern such as `a, b` in a visitor key works in both. A plain node type is the
  fastest key.
- Deno runs a plugin with permission to read files and the environment, and nothing else.

If a rule needs scopes or tokens, write it for Oxlint alone, and say so in its comment. That
is better than a guess in both.

**Keep a plugin out of `node_modules`.** Node and Deno do not remove types there, so a plugin
in TypeScript does not load. In a repository, or in the folder of a skill, it needs no build.

**Rust is not a choice for a project.** Oxlint has no way to load a rule in Rust, and its
linter crate is not published. A rule in Rust means a pull request to Oxlint, for a rule
that everybody wants, or a copy of the linter to maintain.

## Read the tree, not the text

A pattern over the source text finds letters. The same letters are in strings, comments and
other names. These are real mistakes of patterns that we replaced:

| The pattern looked for | It found |
| --- | --- |
| `public` in the text of a class member | `@role("public") public size`, and removed the word from the string |
| Text without comments, with `//.*$` removed | `"https://demo.test"; interface Row {}`, so it missed `Row` and wrote a second one |
| A name, with `new RegExp(name)` | Nothing for `$pool`, because `$` is a sign in a pattern |
| `Deno.env` at the start of a call | Not `Deno["env"]` and not `Deno . env` |

- Compare node types, and names with `===` or a `Set`.
- Return a path such as `Deno.env.get` from the tree with one function, and compare that.
- Find the uses of a name from `Identifier` nodes. Leave out `row` in `x.row`, `{ row: 1 }`
  and `import { row as own }`.
- Read a file name with `node:path`, an import with a small parser, and JSON, YAML and TOML
  with their own parsers.
- Keep a pattern for text that has no tree: the letters of a name, or the words of a
  comment. Make it one fixed pattern with one way to match.

A pattern is also a cost. `^\s*\*` over a comment with 50,000 empty lines took five seconds,
because each line start reads all lines after it. The same comment took 15 ms without it.

## Write a repair

A repair runs without a person. Give one only when there is one right answer.

- **Keep the meaning.** `if (done) { return } close();` without its braces returns
  `close()`. Add the semicolon. A line that starts with `[`, `(` or `*` can join the line
  above it.
- **Keep comments.** Ask `getCommentsInside` for the part that you replace. When it has one,
  report and do not repair.
- **Check that a new name is free**, and that nothing hides the old one. A parameter `row`
  is not the import `row`.
- **Change as little as you can.** Two repairs that touch are never applied together, so a
  large one blocks others.
- **Make one edit of one repair.** Deno applies each edit by itself and can drop one of
  them: the import goes away and its uses stay. Join the edits, with the text between them.
- **Do all of it in one repair** when the parts need each other. Oxlint repairs a file once
  in a run. Deno repeats it, five times at most.
- **Be quiet afterwards.** The repaired text must have no finding of the same rule.
- When the change is likely right and a person must look, use `suggest` in Oxlint.
  `--fix` leaves it alone, and `--fix-suggestions` applies it.

Set `meta.fixable: "code"`. Oxlint stops with an error when a rule repairs without it.

## Keep it fast when the project grows

- Return `{}` from `create` when the file is not for the rule. When no rule wants a file,
  Oxlint does not even read its tree.
- Compare the cheap thing first: the node type, then a name, and the text last.
- Do expensive work after a finding, not before it. Collect nodes, and decide in
  `Program:exit`.
- Keep what is true for a folder, such as its manifest, in a `Map`. Keep what is true for a
  file in a `WeakMap` with `sourceCode.ast` as the key. Oxlint uses one `sourceCode` object
  for all files, so that object is a wrong key.
- Never call something that reads all comments or the whole text for each node.

Measure with `oxlint -f default --debug=timings`. It prints the time and the calls of each
rule. Look at the largest number first; it is often a rule of somebody else.

## Test it

Both linters must agree, so each case runs in both:

1. The wrong code has exactly one finding.
2. The repair gives exactly the expected text, in both linters.
3. The repaired text has no finding.
4. The right code has no finding.

Then add the traps: the word in a string, in a comment and in another name, a name with `$`,
code without semicolons, `a["b"]`, and two findings in one file. `Deno.lint.runPlugin` runs a
rule inside a test, and `RuleTester` from `oxlint/plugins-dev` does the same for Oxlint.

At last, run the rule on a real project and read what it finds. Compare with the version
before it: what is new, what is gone, and what each one costs. A rule that is wrong one time
in ten teaches people to ignore it.

## Sources and limits

- Oxlint 1.100.0: `apps/oxlint/src-js/plugins`, `crates/oxc_linter/src/fixer` and
  `crates/oxc_linter/src/rules` in [oxc](https://github.com/oxc-project/oxc).
- Deno: `cli/js/40_lint.js` and `cli/tools/lint` in [deno](https://github.com/denoland/deno),
  and the built-in rules in [deno_lint](https://github.com/denoland/deno_lint).

The source was read on 2026-12-28. Oxlint calls its plugins an alpha, so check the table above
when it changes. The numbers come from one machine and one
repository.
