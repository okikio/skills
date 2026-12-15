# Review sentences and paragraphs through examples

Before-and-after software examples, the eight-step sentence method and paragraph review.

Read the [guide index](../writing-technical-docs-in-plain-english-handbook.md) to select adjacent decisions. The
[shared quality contract](../software-quality.md) owns common engineering obligations.
Use the target project's current instructions and selected tools.

Read the [writing mode and document method](method.md) first. Preserve the
reader's required reasoning, contracts and evidence when applying sentence rules.

## Before-and-after examples

### Example 1: Workflow restart

Hard to read:

> The coordinator records the current instruction before it starts external
> work.  After a restart, it reads that record and does not repeat a command that
> already produced a durable result.  This restart-safe behavior is the
> consistency guarantee.

Clear:

> Before the workflow runs a command, it saves the command ID.
>
> The command saves its result when it finishes.
>
> If the process restarts, the workflow reads the saved command ID and result.
> It does not run the command again.
>
> Reusing a saved result avoids repeating completed work. If an external action
> succeeded before the result was saved, recovery must reconcile it or use a
> stable idempotency key. Persistence alone does not prevent duplicate effects.


### Example 2: Browser readiness

Hard to read:

> Readiness means that the control channel is open, required browser instances
> have started, and all startup checks have passed.  It does not mean that any
> page has completed capture.

Clear:

> The browser process reports `ready` only after these events:
>
> 1.  The process opens the control channel.
> 2.  All required browser instances start.
> 3.  All startup checks pass.
>
> The `ready` state does not mean that a page capture is complete.


### Example 3: Route lease

Hard to read:

> A route can be discovered, scheduled, and later captured after it obtains an
> exclusive lease from the queue.

Clear:

> Discovery adds the route to the route queue.
>
> The scheduler can then select the route.
>
> Before capture starts, one browser process must lease the route. The queue
> rejects competing claims while the lease is valid. Capture stops when the
> lease expires, and publication rejects a stale lease identity.


### Example 4: Analysis and capture

Hard to read:

> Separate analysis and upload processes can consume completed capture records
> without delaying new page capture.

Clear:

> The browser process writes each completed capture record to a queue.
>
> The analysis process reads records from that queue.
>
> The upload process can read the same completed records from its own queue.
>
> These processes do not need to wait for the browser process to finish the
> other routes.


### Example 5: Decision justification

Hard to read:

> Given the objective, constraints, evidence, and rejection of weaker
> alternatives, the process pool is conditionally necessary because it is the
> least disruptive option that satisfies concurrency and crash-isolation
> requirements.

Clear:

> The collector must capture several domains at the same time.
>
> A crash in one browser process must not stop the other captures.
>
> One browser process cannot isolate the crash.
>
> A new process for every route adds too much startup time.
>
> A browser-process pool meets both requirements.
>
> Use the pool while these concurrency and isolation requirements remain valid.


### Example 6: Evidence claim

Hard to read:

> The observed storefront signals support a Magento-family classification but
> do not establish the exact Adobe Commerce edition or server-side package
> version.

Clear:

> The collector observed Magento JavaScript modules and the `x-magento-vary` cookie.
>
> This evidence supports a Magento-family classification.
>
> The evidence does not identify the Adobe Commerce edition.
>
> It also does not identify the server-side package version.


### Example 7: Error correction

Hard to read:

> Configuration resolution failed because no route provider was available from
> the command line, configuration file, or function-level options.

Clear:

> The collector cannot find a route source.
>
> You did not supply a route in:
>
>  -  the CLI arguments
>  -  the configuration file
>  -  the function options
>
> Supply one route source and run the command again.


## A sentence review method

Use this method for each difficult sentence.

### Step 1: Find the actor

Ask:

> Who or what does the action?

If the sentence does not answer, add the actor.

Before:

> The record is validated.

After:

> The analysis process validates the record.


### Step 2: Find the action

Ask:

> What does the actor do?

Replace abstract noun phrases with a direct verb.

Before:

> The process performs validation of the record.

After:

> The process validates the record.


### Step 3: Find the object

Ask:

> What does the action change, create, read, or remove?

Before:

> The process validates it.

After:

> The process validates the capture record.


### Step 4: Find the condition

Ask:

> What must be true before the action can occur?

Put that condition first.

Before:

> Start capture when all processes are ready.

After:

> When all browser processes are ready, start capture.


### Step 5: Find the result

Ask:

> What changes after the action?

Before:

> Complete the lease.

After:

> Complete the route lease.  The queue can then remove the route from the active
> lease set.


### Step 6: Split extra topics

Underline each separate action, condition, result, or contrast.

If a sentence has several unrelated underlined parts, split it.


### Step 7: Check each term

Ask:

 -  Does this word have one clear meaning here?
 -  Did the document use a different term for the same concept?
 -  Is this a project technical noun or technical verb?
 -  Did the document define it?
 -  Is a shorter and more common word equally precise?


### Step 8: Read without the surrounding paragraph

The sentence should remain clear enough that a reviewer can understand its local
meaning in a diff.

It does not need to repeat all earlier context.


## A paragraph review method

A paragraph can contain several sentences.  The sentences must support one local
reasoning step.

Use this pattern when it fits:

1.  State the subject.
2.  Give the key fact or action.
3.  Explain the result.
4.  Add the limitation or contrast.

Example:

> The route lease gives one browser process temporary ownership of a route.  The
> queue does not offer that route to another process while the lease is active.
> If the process stops, the lease expires.  The queue can then offer the route
> again.

Do not force each paragraph into this exact shape.

A procedure, warning, definition, and decision paragraph have different needs.


