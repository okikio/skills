# Keep reasoning and choose the document method

Causal arguments, tradeoffs, exact contracts and the methods for tutorials, references, decisions, architecture, reviews and comments.

Read the [guide index](../writing-technical-docs-in-plain-english-handbook.md) to select adjacent decisions. The
[shared quality contract](../software-quality.md) owns common engineering obligations.
Use the target project's current instructions and selected tools.

Read the [writing mode and document method](method.md) first. Preserve the
reader's required reasoning, contracts and evidence when applying sentence rules.

The capture commands, defaults and output names in this chapter are fictional
examples of documentation structure. Substitute verified project commands and
results when writing an executable procedure.

## Plain technical English does not remove reasoning

### Keep the causal chain

Simpler sentences must not remove the argument.

Compressed:

> We need a process pool for reliability and performance.

Clear:

> The collector must capture several domains at the same time.
>
> One browser process cannot isolate a crash from the other domains.
>
> A new process for every route would add too much startup time.
>
> A browser-process pool keeps several reusable processes ready.
>
> If one process fails, the project can replace that process without stopping the
> other captures.
>
> For these reasons, the pool is the least costly option that meets the
> concurrency and isolation requirements.

The clear version preserves:

 -  the goal
 -  the two rejected options
 -  the trade-off
 -  the reason for the choice


### Keep trade-offs

Do not change this:

> The pool adds scheduling, readiness, and shutdown coordination.

to this:

> The pool is better.

The first sentence names the cost.  The second sentence hides it.

A clear decision must show both the benefit and the cost.


### Keep technical detail when the reader needs it

Plain English does not mean shallow English.

Weak simplification:

> The collector saves some browser data.

Clear technical text:

> The collector saves cookies, local storage, session storage, IndexedDB metadata, and
> cache entries for each page context.

The second form uses technical terms.  It is still clear because it names the
actual data.


### Keep exact contracts

Do not rewrite exact API or CLI contracts into approximate prose.

Weak:

> The command has some route options.

Clear:

> Supply one route source:
>
>  -  `--route`
>  -  `--routes-file`
>  -  `--route-manifest`

The reader can now act without guessing.


## Document-specific use

### Tutorials

A tutorial teaches one successful path.

Use direct instructions.

Weak:

> A route manifest should now be created, after which it can be supplied to the
> browser command for processing.

Clear:

1.  Create a route manifest.
2.  Save the manifest as `routes.jsonl`.
3.  Run this command:

    ```bash
    deno task cli browser detect --route-manifest routes.jsonl
    ```

4.  Wait for the CLI to print `browser.ready`.
5.  Confirm that the output directory contains `capture.json`.

Explain the result after each important step.

Do not put several actions in one step.


### How-to guides

Start with the exact outcome.

Example:

> Use this procedure to capture one domain and save a WACZ archive.

Then state the starting conditions:

> Before you start, confirm these conditions:
>
>  -  Deno 2 is installed.
>  -  Playwright browser files are installed.
>  -  The output directory is writable.

For each step, state:

 -  the action
 -  the exact command or input
 -  the expected result
 -  the condition for the next step


### Reference documentation

Use short, exact descriptions.

Weak:

> This option provides management of the concurrency setting for browser process
> execution.

Clear:

> `processCount`
>
> The number of browser processes that the pool starts.
>
> Type: positive integer
>
> Default: `4`
>
> The pool rejects `0` and negative values.

Use the same term in the option name, description, examples, and error
messages.


### Conceptual documentation

Explain the parts with concrete actions.

Weak:

> The route queue is an orchestration abstraction for distributed capture work.

Clear:

> The route queue stores routes that are ready for capture.
>
> A browser process leases one route from the queue. The queue rejects competing
> claims while that lease is valid. A process must stop when its lease expires,
> and publication must reject a stale lease identity.
>
> When capture finishes, the browser process completes the lease.  If the
> browser process stops before completion, the lease expires and the queue can
> offer the route again.

The reader can now picture the queue, the lease, and the failure behavior.


### Concept pages

A concept page explains one idea of a product, such as an event or a budget. Someone reads it because they met the word
somewhere else. They know one or two other concepts, and they did not read the pages before this one.

Before you write, answer these questions. If one has no answer, find it first.

1. Which situation from normal life is like this?
2. What goes wrong in that situation without the concept?
3. What is the simplest other solution, and when does it stop working?
4. **What does the concept add when it is the only one?** If the answer is "nothing", it is a rule or a part of another
   concept. Explain it there.
5. What can a person do now, and what can the system do now?
6. Which later concept becomes possible because of it?
7. Which concept do people confuse with it?

Then write in the order in which the reader needs it:

1. **The title** says what the concept is. See [titles](markdown.md#titles-and-headings).
2. **The definition** is the first sentence. It uses words that the reader knows.
3. **The problem** comes next, from the life of the person who reads.
4. **The example** starts from that problem and continues through the page. Each step answers the question that the step
   before it left open. The explanation and the example are one text.
5. **The choices and limits** follow: what the reader can decide, and what surprises people.
6. **The request or the code** comes last. Say what the person sees, and what the program and the system do with it.

For example:

> An **Event** is a container for the bills of one occasion. It also has a list of the people who took part.
>
> It is difficult to share costs when the information is in many places. One person has the receipt. Another person paid.
> [...] Take a dinner. Carl creates an Event and adds Maya.

**Connect the pages.** When a page uses a concept of another page, remind the reader in half a sentence, and add a link:
"a participant, a person who takes part in this one Event". The reader then does not have to leave the page. When a new
page answers a question of an older page, add a link to the new page there. Number the pages in the order in which a new
reader needs them.

Keep the name that the product owner gave to a concept. When the code, the API and the documents use different names, say
so and report it. A new name in a document creates one more concept.

### Code that fits on the screen

Many people have no way to scroll sideways, so a long line hides the part that matters.

- Format JSON with one field on each line. Show a list of objects with one object on several lines.
- Keep a line of code below about 80 characters. Break a long command after `\`.
- Leave out fields that the text does not mention, and say that you did.

For example:

```json
{
  "totals": [
    {
      "currency": "CAD",
      "spent": "100.00",
      "yourShare": "50.00",
      "owedToYou": "50.00"
    }
  ]
}
```

### Descriptions of settings

The person who reads the description of a setting has an empty field in front of them. "Connect to ClickHouse." repeats
the name. Say what to enter, where to get it, and what happens when it stays empty:

> `CLICKHOUSE_URL`: Address of your ClickHouse server, with its port, such as `http://localhost:8123`. The app then
> searches long lists there. Leave it empty to search in PostgreSQL.

> `CLICKHOUSE_PASSWORD`: Password of the ClickHouse user in `CLICKHOUSE_USER`. You chose it when you created that user.

When a program or a resource also gives its reason for needing the setting, write what stops working without it.

### Troubleshooting guides

Start with the symptom.

Example:

#### The CLI says that no route source is configured

Cause:

> The command did not receive a route from the CLI, a configuration file, or a
> function call.

Correction:

> Supply one route source.

~~~~ bash
deno task cli browser detect --route https://example.com
~~~~

Verification:

> Run the command again.  The CLI must print the accepted route before it starts
> the browser process.

Do not write:

> Review your configuration and try again.

That instruction does not tell the reader what is wrong or how to fix it.


### Error messages

An error message should answer these questions:

1.  What failed?
2.  Which input caused the failure?
3.  Why is the input invalid?
4.  Which values or formats are valid?
5.  What must the user do?
6.  What command or example shows the correct form?

Weak:

~~~~ text
Invalid option.
~~~~

Clear:

~~~~ text
Cannot parse --route-limit value "many".

Expected a positive integer.

Supported examples:
  --route-limit 50
  --route-limit 500

Remove the option to use the default value of 100.
~~~~

Keep the message direct.

Do not add internal implementation terms that the user cannot act on.


### Decision notes

Use short sentences, but keep the full reasoning.

Example:

#### Decision

Use a browser-process pool.

#### Objective

The collector must capture several domains at the same time.  A crash in one browser
process must not stop all active captures.

#### Options

1.  Use one browser process for all domains.
2.  Start a new process for every route.
3.  Keep several reusable browser processes in a pool.

#### Comparison

One process has the lowest startup cost.  It also puts all captures in one
failure domain.

A new process for every route gives strong isolation.  Its startup cost is too
high when a domain has many routes.

A process pool keeps the startup cost low after the first processes start.  It
also lets the collector replace one failed process.

#### Trade-off

The pool needs scheduling, readiness, replacement, and shutdown logic.

#### Conclusion

Use the process pool.  It is the only option that meets both requirements
without adding startup cost to every route.


### PRDs

Write behavior that a person can observe.

Weak:

> The system should support CSV export functionality.

Clear:

> An organization administrator can export usage records for one billing
> period.
>
> The product creates one CSV file.
>
> The file contains:
>
>  -  organization ID
>  -  event type
>  -  quantity
>  -  first event time
>  -  last event time
>  -  invoice status
>
> The export excludes deleted test workspaces by default.

State non-goals directly:

> This release does not include scheduled exports, S3 delivery, custom columns,
> or date ranges longer than 90 days.

Keep product success and delivery acceptance separate.


### Architecture documents

Use one view for one question.

Weak label:

> Worker

Clear label:

> Usage metering process
>
> Type: long-lived process
>
> Purpose: reads billable usage records and sends accepted quantities to Polar

Weak arrow:

> API -> Redpanda

Clear arrow:

> API process -> `api_usage_events` topic
>
> Publishes one billable usage record after the API classifies the request

Use short labels in the diagram.  Put the full explanation in the text or a
table.


### Reviews

Separate the observation from the conclusion.

Clear pattern:

> **Observed:** The browser process closes before the upload queue reports that
> all files are durable.
>
> **Consequence:** The domain can appear complete while an upload is still in
> progress.
>
> **Recommendation:** Keep the domain in the `finalizing` state until the upload
> queue reports success or a final failure.
>
> **Verification gap:** The current tests do not stop the process during the
> final upload.

This format makes the evidence easy to inspect.


### Comments and TSDoc

Write the rule that the code must preserve.

Weak comment:

~~~~ typescript example=counterexample
// Close the queue.
await routeQueue.close();
~~~~

Clear comment:

~~~~ typescript
// Stop new route leases before you close browser processes.
// This order prevents a route from receiving a process during shutdown.
await routeQueue.close();
await browserProcessPool.dispose();
~~~~

Keep the comment short when the rule is local.

Move a long lifecycle explanation to a guide when it would hide the code.


