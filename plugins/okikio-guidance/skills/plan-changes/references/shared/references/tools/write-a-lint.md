# Write a lint rule

Read this before you write or change a rule for Oxlint or Deno lint, or a repair for one.
[Lint rules](lint.md) lists what exists. It comes from the source of both linters.

A good rule has one demand, reads the tree of the code, and is silent when it is not sure.
A good repair does not change what the program does.

## What the linters ask of a rule

ESLint, Oxlint and Deno lint agree on most of this. The last column says what the plugin does.

| Question | Their answer | Here |
| --- | --- | --- |
| Error or warning? | ESLint: `problem` can break or confuse, `suggestion` is a better way, `layout` is shape. The user gives the level | `problem` is an error in the preset, and the others are warnings. A test compares them |
| What may `--fix` do? | ESLint and Oxlint: only what keeps the behavior | `report` with `edits` |
| And a repair that changes it? | ESLint and Oxlint: a suggestion. Deno has none, and prints a `hint` | `report` with `edits` and `changes`. The text says what is different afterwards |
| How large is a repair? | ESLint: as small as possible, and one for each message. Leave the style to other rules | One joined edit |
| What does a message say? | Oxlint: first what is wrong, then a command that repairs it | Both in `message`, because Oxlint gives a plugin no separate help |
| When may a rule keep state? | Deno: do not count on it. Oxlint: `before` may not run for each file | Only what it can make again from the tree |
| How do you find a slow rule? | ESLint: `TIMING=1`. Oxlint: `--debug=timings` | [Keep it fast](#keep-it-fast-when-the-project-grows) |
| When is a rule done? | ESLint: when it finds 80% and knows the common exceptions. A comment serves the rest | Silence when the code does not prove it |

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
| Report | `node` with a `range`, `message`, one `fix` | `messageId`, `data`, `suggest`. Deno has a `hint` in its place |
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

Deno has no scopes, so the plugin reads them from the tree: `variableOf` in `engine/scopes.ts`
returns the declaration and the uses of a name, and `importOf` in `engine/calls.ts` returns the
module behind it. Compared with the scopes of Oxlint on 24,769 files, one of 2.3 million names
was different. If a rule needs tokens, write it for Oxlint alone, and say so in its comment.
That is better than a guess in both.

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

## Ask what a name really is

`useQuery` can be a function of the project itself. `Query.useQuery` and `useQuery as query`
are the one of TanStack. A name in a list of names is a guess.

- Ask `importOf` for the module and the name in it. It follows an alias and a namespace, and
  it leaves out `import type`.
- Ask `variableOf` if two names are one variable. An inner `row` is not the outer `row`.
- Ask `valueOf` for the function behind `const load = () => …`. A name that changes has none.
- When a name has no declaration in the file, the rule does not know it. Then be silent.
- React and Solid need opposite advice for the same JSX. Ask `frameworkOf`, and be silent when
  it has no answer.

## Be ready for new syntax

The language grows, and a rule should outlive it. TC39 has `throw` expressions, the pipe
operator and extractors at stage 2, and TypeScript follows. A new node must not break a rule,
and it must not make one wrong.

- Walk with `childrenOf`. It reads every field, so it finds code inside a node that nobody
  knew when the rule was written.
- List what is wrong, and accept the rest. A rule that lists what is right complains about
  everything new.
- Give `default:` in a `switch` over node types the silent answer.
- Ask for the meaning and not for one spelling: `using` is a declaration too, and `a?.b()` is a
  call.

`tests/lint_syntax_test.ts` checks this for every rule. It puts a node of an unknown type at
each place of each case where a value can stand. No rule may fail, and none may find something
new.

## Copy a rule from a package

1. **Read the license first.** MIT, Apache 2.0, BSD and ISC allow a copy with a notice. On
   2026-12-28 two packages did not: SonarJS forbids a competing use, and `react-doctor` forbids
   the use of its code to evaluate or improve an AI. Do not read their source for a rule.
2. **Look in Oxlint before you copy.** 889 rules are in it already, and they need no code.
3. **Run the claim.** A rule repeats what its author believed. `.optional().default()` was
   called a mistake, and Zod 4 does the right thing.
4. **Write it again for both linters,** with the names of the engine. Say in its comment where it
   comes from and what is different, and add the package to `lint/THIRD_PARTY.md`.
5. **Take the examples of its tests as text.** Lint them, and compare: silence for what the
   package accepts, and a reason for each finding that you miss. Do not run the test files of
   somebody else.
6. **Run it on real projects.** The first version of `late-event` reported a helper that runs at
   once, and only a real project showed it.

A type in the package's rule often needs the type checker. Keep the part that the code itself
proves, and say what is left out.

## Write a repair

A repair runs without a person. Give one only when there is one right answer.

**Ask first: does the program do the same afterwards?**

- Yes: a fix. `z.string().email()` and `z.email()` accept the same text and give the same
  errors. We ran both with 33 values before we wrote that.
- No: a suggestion, also when the old behavior is the mistake. `rows.length && <Table />` writes a
  0 on the page, and `rows.length > 0 && …` writes nothing. Give `changes` to `report`, and say
  what is different.
- You do not know: run both forms. A move of `export *` below another import looks harmless,
  and it changes the order in which the modules start.

Then run the repairs on a real project, with its type check and its tests. On the finance app
`--fix` changed 48 files, and every package still passed.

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
- **Name the files for `--fix-suggestions`.** It applies the suggestions of every rule. The one of
  `no-unused-vars` deletes unused code, and it emptied whole test files here.

Set `meta.fixable: "code"` for a fix, and `meta.hasSuggestions: true` for a suggestion. ESLint and
Oxlint stop with an error when it is missing.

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
- Use a plain node type as the key, and compare in the function. A selector such as
  `CallExpression[callee.name="x"]` is a second language that something must run. One
  measurement had a plain function 20 times faster than the best selector engine.
- Ask the imports first. `hasImport` reads only the top of the file, so a rule about TanStack
  costs nothing in the files without it. Give `importOf` the module that you want for the same
  reason. The first version of one rule asked about every member of an object, and so it made
  the engine read the scopes of 1,514 files. After the change it was 42 of 2,480.
- Each question to the disk is slow, also `existsSync`. Ask once for each folder.

`createOnce` of Oxlint calls a rule once for all files. Its documentation says that this is not
faster yet, and Deno does not have it, so the plugin uses `create`.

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

- Marvin Hagemeister on [ESLint](https://marvinh.dev/blog/speeding-up-javascript-ecosystem-part-3/)
  and on [Oxlint](https://marvinh.dev/blog/speeding-up-javascript-ecosystem-part-13/), for
  selectors and questions to the disk.
- ESLint on [custom rules](https://eslint.org/docs/latest/extend/custom-rules) for fixes and
  suggestions, and on [core rules](https://eslint.org/docs/latest/contribute/core-rules) for when a
  rule is done. All cases also passed in ESLint 10.17.0, with a `loc` for each place.
- Oxlint on [fixes](https://oxc.rs/docs/guide/usage/linter/automatic-fixes.html) and on
  [new rules](https://oxc.rs/docs/contribute/linter/adding-rules.html), for messages.
- Deno on [lint plugins](https://docs.deno.com/runtime/reference/lint_plugins/).
- Oxlint on [JavaScript plugins](https://oxc.rs/docs/guide/usage/linter/writing-js-plugins.html),
  for `createOnce`.
- The [proposals of TC39](https://github.com/tc39/proposals) and
  [TypeScript 7.1](https://devblogs.microsoft.com/typescript/announcing-typescript-7-1/), for
  syntax that comes next.
- Oxlint 1.100.0: `apps/oxlint/src-js/plugins`, `crates/oxc_linter/src/fixer` and
  `crates/oxc_linter/src/rules` in [oxc](https://github.com/oxc-project/oxc).
- Deno: `cli/js/40_lint.js` and `cli/tools/lint` in [deno](https://github.com/denoland/deno),
  and the built-in rules in [deno_lint](https://github.com/denoland/deno_lint).

The source was read on 2026-12-28. Oxlint calls its plugins an alpha, so check the table above
when it changes. The numbers come from one machine and one
repository.
