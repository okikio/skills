# Make Markdown readable in source and rendered form

Heading hierarchy, spacing, lists, code, links, tables, warnings, quality checks and the original source notes.

Read the [guide index](../writing-technical-docs-in-plain-english-handbook.md) to select adjacent decisions. The
[shared quality contract](../software-quality.md) owns common engineering obligations.
Use the target project's current instructions and selected tools.

Read the [writing mode and document method](method.md) first. Preserve the
reader's required reasoning, contracts and evidence when applying sentence rules.

## Markdown structure

### Heading hierarchy

Use the collection's established CommonMark forms:

1. Use an ATX `#` title.
2. Use `##` for a major subject.
3. Use `###` for a focused subsection.
4. Use `####` only when that extra level helps the reader.

ATX headings work consistently in source review, rendered pages and copied
references. Preserve a consuming project's configured style when it differs.
Do not add a second document title after the opening title.

This example keeps the hierarchy visible without adding a heading for every
paragraph:

````markdown
# Route capture

## Capture lifecycle

### Browser readiness

#### Failure before readiness
````

### Titles and headings

A reader sees the title in a list of pages, in a search result and in a tab of the browser. There is no other text beside
it. The title must say what the page is about and why somebody opens it.

| Kind of page | Form of the title | Example |
| --- | --- | --- |
| Concept | The name, then what it is or what it does | Participants: who takes part in an Event |
| Task | A verb and the result | Secure access to your backend services |
| Reference | The exact subject | Settings of the Gateway |
| Decision | The choice | Use one Compose file with profiles |

Use complete, familiar words. Keep the articles and the verbs. A title can have ten words when it needs them.

| Weak | What is wrong | Clear |
| --- | --- | --- |
| ClickHouse | It says only the name of a product | How Finance uses ClickHouse with PostgreSQL |
| Events: what happened | The second part does not explain the first | Events: keep shared bills and their people together |
| Name the edge, trust the zone | It is a slogan with a rhythm. Nobody can say what the page does | Limit which networks can reach a service |
| The seven faults | It counts something and does not say what | Why the documents are hard to read |

A subheading follows the same rule. A person who reads only the headings must understand the order of the page.
ASD-STE100 has no rule for the content of a title. These rules apply its idea, which is one clear meaning, to titles.

A heading must help the reader find a real subject.

Do not add headings such as:

- Details
- More
- Notes
- Other
- Why
- Information

Use the exact subject instead.

### Spacing

For new long-form Markdown:

- Use one blank line between normal blocks.
- Use one blank line around lists, tables, quotes, and code.
- Use one blank line after every heading.
- End the file with one newline.

Do not reformat an existing file when the user asks for a small content change.

### Line length

Use approximately 80 display columns for normal prose.

Do not split:

- URLs
- package names
- file paths
- commands
- inline code
- identifiers
- hashes
- exact data

The sentence rules control meaning.  The line-width rule controls only the
source display.

### Lists

Use a hyphen followed by one space for unordered lists:

````markdown
- First item
- Second item
- Third item
````

Align continuation lines:

````markdown
- A browser process owns browser instances and reports their state through the
  control channel.
- An analysis process owns analysis threads and reads completed capture
  records.
````

Use the same grammar in each item.

Do not mix nouns, commands, and sentence fragments in one list.

### Code

Use inline code for exact technical text.

Use backtick fences with a language for multiline examples. Use a longer outer
fence when the example itself contains a fence:

`````markdown
```typescript
const result = await capture.page({ route, browserContext, archiveWriter, signal });
```
`````

Add a language name.

Before each block, tell the reader what the block shows.

Do not put the main explanation only in code comments.

### Check maintained examples

In the source collection, run `deno task docs:check` after editing documentation.
`deno task validate` includes it. The checker uses explicit layouts so missing
required guidance cannot silently reduce the corpus:

| Layout | Markdown corpus |
| --- | --- |
| `collection` (source default) | Root Markdown, required `skills/`, `guides/`, `references/`, `handbook/` and `docs/` directories, and the four active tooling documents below. |
| `installed` (generated task) | `.agents` root Markdown plus required `skills/`, `guides/`, `references/` and `handbook/` directories. |

The collection layout also requires `evals/README.md`, `skillopt/README.md`,
`skillopt/adapter-contract.md` and `skillopt/benchmark-contract.md`. These are
explicit file requirements, not a scan of the full evaluation or tooling trees.
They are outside the installed layout.

The collection checks examples before packaging. A consumer restores locked
skills and runs its own checks. Correct reusable examples in their authored
source and rebuild the distribution.

This checks reusable guidance, not arbitrary product Markdown. Correct authored
sources and regenerate immutable installed copies. Per-skill bundles do not
install project CI or checker tooling. Frozen evaluation fixtures and historical
reports remain excluded from the maintained documentation corpus.

The check parses JavaScript, TypeScript and JSX examples. It detects syntax
errors and missing documentation on named declarations, contract members and
literal schema fields. A field or an exported value with a description of its own
is documented: `.describe("…")` in a schema, or `description` in the object that a
call receives. It also checks fence languages, a blank line after
headings and a blank line before lists. A code block must explain its purpose
in nearby prose and follow the same naming, ownership and documentation rules
as maintained source.

Use fence metadata only to describe the example's actual teaching role:

| Metadata | Teaching role | Remaining checks |
| --- | --- | --- |
| No marker | Recommended code | Syntax and documentation presence |
| `example=counterexample` | Deliberately wrong approach explained in prose | Syntax |
| `example=fragment` | Selected part with omitted context explained | Syntax and documentation presence |
| `example=invalid` | Deliberate syntax failure explained in prose | The explanation must identify the failure |

Field inspection covers interface/type/class member declarations and literal
object shapes in recognized schema calls. Indirect shapes passed through a
variable and constructor parameter properties still need manual review.

A fragment is not an exemption from writing correct declarations. Prefer a
complete declaration signature when the implementation is irrelevant. Preserve
external API names and state when an application or package name is fictional.

Passing this check does not prove that comments are useful, names are precise,
types resolve, APIs exist, other languages execute or an agent follows the
guidance. Review the meaning and exercise behavior where the example makes a
runtime claim. Do not add empty comments or relabel recommended code merely to
make the check pass.

### Links

Use link text that names the destination.

Prefer:

> Read the [resource lifetime guide](../architecture/lifetime.md).

Avoid:

> Click [here](../architecture/lifetime.md).

Move a long external URL to a reference definition when the URL makes the source
hard to read.

Keep a short relative path inline when the path helps the reader identify the
destination.

### Tables

Use tables for exact comparison or mapping.

Keep each cell short.

Use full sentences outside the table when a row needs a detailed explanation.

Example:

| State | Meaning |
| ----- | ------- |
| `starting` | The process is creating required resources. |
| `ready` | The process can accept capture work. |
| `closing` | The process rejects new work and closes owned resources. |
| `closed` | The process has released all owned resources. |

### Warnings

Use a warning when the reader can cause data loss, unsafe behavior, a security
problem, or an invalid result.

````markdown
> [!WARNING]
> Do not mark the domain complete until all required uploads are durable.
````

State the forbidden action and the reason.

Do not use a warning for normal background information.

## Quality checks

### Sentence checks

- Each sentence has one main topic.
- The actor is clear.
- The main verb is direct.
- The object is clear.
- A required condition appears before the action.
- The sentence does not hide actions in abstract nouns.
- A pronoun has one clear reference.
- The sentence does not contain a long noun group.
- The sentence uses the established project term.
- An exact quantity replaces a vague quantity when possible.
- Uncertainty is visible.
- The sentence is short enough to parse.

### Procedure checks

- Each step has one action.
- The step uses the command form.
- Conditions appear before actions.
- The expected result is clear.
- The reader knows when to continue.
- Failure correction is actionable.
- Commands and values are exact.

### Concept checks

- The document explains what the concept does.
- The document explains why the concept exists.
- The document names the owner.
- The document names the input and output.
- The document explains important state changes.
- The document explains failure and recovery.
- The technical term has a concrete definition.

### Decision checks

- The objective is clear.
- The current condition is clear.
- The causal chain is complete.
- Hard constraints are separate from preferences.
- The document compares real alternatives.
- The document explains why weaker options fail.
- The document states the accepted cost.
- The document states what evidence would change the decision.
- The conclusion does not claim more than the evidence supports.

### Markdown checks

- The title is easy to find.
- Major sections are easy to find.
- Headings name real subjects.
- Lists have parallel grammar.
- Code blocks declare a language.
- Tables remain readable in plain text.
- Warnings are rare and direct.
- Long URLs do not interrupt prose.
- The raw file remains readable in a terminal and a diff.

## Final rule

Use Simplified Technical English as a source of sentence-level discipline.

Do not use it as a reason to remove:

- technical detail
- evidence
- trade-offs
- causal reasoning
- failure behavior
- uncertainty
- project terminology
- document-specific structure

A good technical sentence should let the reader answer:

> Who does what, under which condition, and with which result?

A good technical document should let the reader answer:

> What is this, why does it matter, how does it work, what can fail, and how do
> I know the result is correct?

Consistent Markdown makes those answers easy to find in the raw file.

## Sources

This handbook includes a paraphrased map of all 53 writing rules in
ASD-STE100 Issue 9.  It also adapts the eight Issue 9 general recommendations
for software documentation.

The rule map is not the official wording and does not replace the official
standard or its controlled dictionary.

- ASD-STE100 official website:
    https://www.asd-ste100.org/
- About ASD-STE100:
    https://www.asd-ste100.org/about_STE.html
- Official FAQ:
    https://www.asd-ste100.org/STE_faq.html
- Official tools guidance:
    https://www.asd-ste100.org/STEsoftware.html

Request the current official standard from ASD before claiming formal
ASD-STE100 compliance.
