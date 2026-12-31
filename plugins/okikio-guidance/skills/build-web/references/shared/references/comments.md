# TSDoc and comments

## Purpose

Documentation should let a reader understand what a symbol does, why it exists, how it participates in the larger flow, and which rules must remain true without reconstructing that knowledge from call sites and tests.

Do not write comments only to satisfy coverage. A comment should add information that the name, types, and syntax do not already make obvious.

## What needs documentation

Every exported symbol needs useful TSDoc unless it is a direct re-export whose source documentation remains complete, or a declaration whose own `description` already says everything a maintainer needs. Never copy a `description` into the comment above it to satisfy this rule. [Make a contract readable alone](https://github.com/okikio/skills/blob/bb5481cae6f8af0db60dc6406d21fe3940dbbc0f/standard/skills/build-apis/references/contracts.md#make-a-contract-readable-alone) says what belongs in each.

Also document important non-exported symbols. This includes private or internal:

- functions and methods;
- schemas and data types;
- interfaces and classes;
- constants, lookup tables, regular expressions, parser tables, and token maps;
- fields whose unit, ownership, default, or lifecycle is not obvious;
- parser/tokenizer/scanner state;
- state machines and transition tables;
- resource owners and cleanup adapters;
- algorithms whose correctness depends on a hidden invariant;
- performance-sensitive or allocation-sensitive code;
- benchmark fixture builders when they define the workload being measured.

A private helper can contain the most important invariant in a module. Its visibility does not make the invariant less important.

Document internal state with the same care when it controls leases, generations, retirement markers, caches, retry state, parser cursors, sequence numbers, checkpoints, publication order, or cleanup. The review test is semantic importance, not export visibility.

When a Zod object schema is the authoring source for project data, document important fields directly on the schema properties. Include the concrete meaning, unit, default, allowed-value effect, or example that a caller needs. Do not create a duplicate TypeScript interface only to hold those field comments.

For example:

```ts
/** Bound repeated attempts before a caller reports that retry policy is exhausted. */
export const RetrySchema = z.strictObject({
  /**
   * Maximum attempts including the initial request.
   * @default 3
   */
  attempts: z.int().min(1).default(3),
});
```

Trivial glue can remain self-explanatory. `return left + right` does not need a paragraph when the function name already communicates the complete rule.

## Connect the dots

A reader understands a new fact when it connects to something that they already know. A comment can have only correct facts and still be useless, because none of them connects to anything.

The first line says what the symbol does, since an editor often shows that line alone. After it, start outside the code and walk in. Each sentence begins where the last one ended:

1. the person or caller, and the moment in which they need this;
2. what they expect to happen;
3. why the obvious way does not do it;
4. what this code does instead, and what runs before and after it;
5. the rule that the next change must not break.

Stop as soon as the reader has enough. A small pure helper needs one line, and often none of the five steps.

### Correct, and still useless

Each pair below has a comment that is correct and useless, and one that helps. The functions are signatures without their bodies.

#### A function that no person calls

This comment starts in the middle. It never says what is looked at, or who needs it:

```ts example=counterexample
/**
 * Do each kind of work once.
 *
 * One bad record does not stop the others. `told` keeps the log short.
 */
export async function look(database: Database, now: Date, told: Set<string>): Promise<number>
```

This one starts with the person and ends with the rule that must stay true:

```ts example=fragment
/**
 * Create the Events that a pattern should have made by now, and does not have yet.
 *
 * Three roommates write down once: "rent, on the first of each month". From then on they expect to find each month's
 * rent in their list. The `schedules` worker calls this function every minute. It looks for days that passed without
 * their Event, and creates those Events. After a stop of three days it creates the Events of all three days.
 *
 * Each pattern runs in its own transaction. When one fails, its error is logged and the next pattern still runs.
 *
 * @param database Where the patterns and their Events are stored.
 * @param options The moment up to which Events are created. The worker passes the current time.
 * @returns How many Events were created.
 */
export async function createMissingEvents(database: Database, options: {
  /** Create Events up to this moment. */
  until: Date;
}): Promise<number>
```

The second comment is longer. It is also the only one with which a reader can judge if a change to the function is right.

#### A small function with one surprising rule

Every sentence here is true, and "the ones" could be anything:

```ts example=counterexample
/** Remove the ones that were given. One that is not there is fine. */
export async function clear(store: Store, keys: readonly string[]): Promise<void>
```

A few connected sentences are enough. They say why a missing file is not an error, so nobody "repairs" that later:

```ts example=fragment
/**
 * Delete the receipt photos of an expense that a person removed.
 *
 * The cleanup job calls this again when it stopped halfway, so a photo can already be gone. That counts as deleted,
 * because an error would make the job try the same photo forever.
 */
export async function deleteReceipts(store: Store, keys: readonly string[]): Promise<void>
```

#### A schema

The names and the types already say all of this:

```ts example=counterexample
/** An invite. */
export const InviteSchema = z.object({
  /** When it expires. Can be null. */
  expiresAt: z.iso.datetime().nullable(),
  /** The number of uses that remain. */
  remainingUses: z.int().min(0),
});
```

A reader of the second version knows which screen needs the record, what null means to a person, and why a used-up invite is not deleted:

```ts
/**
 * An invite link, as its sender sees it in the settings of a group.
 *
 * The sender posts one link in a group chat, and several people use it. When it refuses the next person, the sender
 * asks why. These two limits are the answer.
 */
export const InviteSchema = z.object({
  /** From this time the link refuses everybody. Null means that it works until the sender removes it. */
  expiresAt: z.iso.datetime().nullable(),
  /** How many more people can join. At 0 the invite stays in the list, so the sender can see why it stopped. */
  remainingUses: z.int().min(0),
});
```

This record stays inside one program. When a client reads the schema, the meaning of a field belongs in `.describe()` instead.

### Write for the reader of one hunk

Most people meet code in a review: one changed hunk, with the hidden lines above and below it opened once. From that alone they must be able to say what the change is for, where it belongs in the product, and whether it is good. They cannot see the other files, the pull request that came before, or the conversation that led here.

Before you finish, look at your own diff that way. When the purpose is only visible in the pull request text, an ADR or another file, bring one sentence of it to the changed line.

A page such as GitHub shows no types, no help on hover and no link to a definition. So the changed lines must also
answer these questions:

- **What does each argument do?** `list(database, reader, { page })` leaves the reader asking who or what `reader` is.
  Say it in the name (`viewer`), or in a `@param` line that a reviewer sees above the signature.
- **What comes back?** Say what the value means, and what an empty one means.
- **What does the called function do?** When its name cannot say it, rename it. A comment at each call would only repeat
  the explanation.

### Say what it does, directly

Write what the code does. Leave out what it does not do, unless a reader would expect exactly that.

Weak, because the second half adds nothing:

> Let a person confirm their own payment, and let nobody do it for them, by turning the cookie of each request into an ID.

Clear:

> Find out who sent the request, before an endpoint runs.

A real limit is different: "This does not delete the photo, because another expense can use it" prevents a mistake. The
test is simple. Remove the negative half. If the reader loses nothing, leave it out.

Do not invent a person with a name for each comment. A named person helps in a longer example that continues. In one
sentence, "the person who sent the request" is shorter and exact.

### Include everybody who can use the product

Take the people in an example from everyone who uses the product. Software for shared money is for friends, roommates,
colleagues and families, so "a family" in a comment tells the others that it was made for somebody else. Use the
product's own word, such as "group", or vary the people. The same is true for a technical use of the word: write "group"
or "kind" for things that belong together.

### Use familiar words, and stay exact

First look for a word that the reader already knows: `Actor ID`, not "logical actor identity"; "waits for your answer", not "pending acknowledgement". Explain a special word only when no familiar one is exact, and then [say what it means here](#ground-technical-terms-in-this-code). A familiar word must not leave anything out. The condition, the unit and the failure stay in the sentence, and only the vocabulary changes.

Take the words of Simplified Technical English and the connections of a good explanation. Its [rules for words](../guides/writing/method.md#default-writing-mode) help: one word for one meaning, a direct verb, and a named actor. Its short sentences alone do not explain. "A file is deleted. A missing file is accepted. The job repeats." is a list with the reasons removed. Join facts with "so", "because", "until" and "otherwise" where the relation is real: "The job repeats after a crash, so a missing file counts as deleted." Name the subject again when "it", "one" or "that" could mean two things.

### Say only what is true now

Check each sentence against the code that performs it, not against the plan or the name. A comment that sounds helpful and is wrong costs more than a missing one, because the reader stops looking. When something is only planned, say so.

## Narrative shape

[Connect the dots](#connect-the-dots) gets the reader from the product to the symbol. A significant or reusable symbol often needs more after that. Add only what its callers or maintainers use, in this order:

1. Explain important options and their concrete effects.
2. Show a realistic example when the API is reusable.
3. Explain ownership, cancellation, cleanup, limits, failure, and performance where they change what somebody does.
4. End with the invariant or design reason that future changes must preserve.

Use transition sentences when the prose continues the same subject. Add an internal heading only when the reader is entering a substantial new topic.

Do not use generic labels such as `Impact:` merely to manufacture structure. State the concrete effect directly in the prose.

## Local comments

Local comments should explain the rule the following code preserves.

Weak:

```ts example=counterexample
// Write the bytes.
await writer.write(write);
```

Useful:

```ts
// Preserve the explicit position because a muxer can rewrite earlier container metadata during finalization.
await writer.write(write);
```

Good local comments explain one of these:

- why an apparently unnecessary step is required;
- what race, corruption, leak, or compatibility defect the step prevents;
- which source or downstream state the code deliberately preserves;
- why an optimization uses a less obvious representation;
- why cleanup must happen in a specific order;
- why a malformed input is recovered instead of rejected;
- why a limit exists and what resource it protects.

Do not narrate syntax or repeat the identifier names.

## Ground technical terms in this code

Use a [familiar word](#use-familiar-words-and-stay-exact) when one is exact. If the explanation still needs a specialized term, explain what it means here before relying on it.

For example, do not only say that a parser is `chunk-invariant`. State that the same bytes must produce the same semantic events whether they arrive in one chunk, one-byte chunks, or chunks split inside a UTF-8 sequence.

A good explanation answers both:

- What does this term mean?
- What does it mean in this implementation?

## Examples

Use examples when the API is reusable, configurable, surprising, or failure-sensitive.

Prefer examples with real inputs and outputs. A non-trivial public API should normally show the common path and, when useful, one edge case or configuration that reveals a material rule.

Do not bury the only explanation in code comments inside the example. Introduce what the example demonstrates in prose first.

## Diagrams, tables, and lists

Choose a diagram when relationships are difficult to explain in prose. Use a
rendered diagram in Markdown when the renderer supports it. Keep text diagrams
for code comments, terminals or other readers without diagram rendering.
Simple sequences often need only a short ordered list.

Use a table when the reader must compare exact options, states, units, or tradeoffs. Use a list when sequence or membership matters more than relationships.

Do not repeat the same rounded-box flow grammar for every concept. Choose the representation that answers the reader's question.

## Ownership, cancellation, and resources

When a symbol acquires, borrows, transfers, cancels, pauses, resumes, closes, or disposes a live resource, document that lifecycle explicitly.

State:

- who owns the resource;
- whether the caller transfers ownership;
- what cancellation stops;
- what disposal releases;
- whether cleanup is idempotent;
- what happens after partial failure;
- whether a late completion can still change terminal state.

Do not use a generic lifecycle sentence when the actual close/abort/cancel ordering is the important contract.

## Performance and limits

When performance makes the code less obvious, explain the physical work being avoided or reduced.

State the relevant facts, such as:

- bytes retained in JavaScript memory;
- active requests or workers;
- allocation avoided by spans or indexes;
- number of provider operations;
- reason for batching, pooling, or caching;
- maximum queue, part, buffer, or response size;
- semantic effect of disabling the optimization.

Do not write `faster` or `optimized` without the workload and mechanism that make the claim meaningful.

## Style

Use plain technical English by default, with [familiar words and real connections](#use-familiar-words-and-stay-exact). Apply formal ASD-STE100 only when the task explicitly asks for it.

Use active voice and concrete nouns. Avoid em dashes, self-reference, HTML-like escaping in prose, and headings that interrupt a continuous explanation.

## Anti-patterns

- coverage-only TSDoc such as `Gets the root.`;
- a correct comment that starts with details and never says who needs the symbol or when it runs;
- a comment that repeats the `description`, the generated text of a scaffold, or the same sentence on every file of a family;
- restating a parameter name without explaining its meaning or effect;
- documenting exports while leaving the internal state machine undocumented;
- describing planned behavior as implemented behavior;
- hiding resource ownership or cancellation in a distant guide when callers need it at the API;
- essay-length doc blocks for trivial wrappers;
- comments that compensate for an imprecise name when the symbol should be renamed;
- stale diagrams or examples that no longer match the implementation.
