# Write direct sentences that are easy to follow

Actors, actions, terms, conditions, procedure steps, sentence length and noun groups.

Read the [guide index](../writing-technical-docs-in-plain-english-handbook.md) to select adjacent decisions. The
[shared quality contract](../software-quality.md) owns common engineering obligations.
Use the target project's current instructions and selected tools.

Read the [writing mode and document method](method.md) first. Preserve the
reader's required reasoning, contracts and evidence when applying sentence rules.

## Plain technical English

### Use one main topic in each sentence

A sentence can contain related details.  It should not contain several separate
events or decisions.

Hard to read:

> The browser process starts after configuration is loaded, and route discovery
> can add more routes later, while analysis runs in another process and uploads
> can happen at the same time.

Easy to read:

> The collector loads and validates the configuration first.
>
> It then starts the browser process.
>
> Route discovery can add routes after capture starts.
>
> A separate analysis process reads completed capture records.
>
> Upload can run at the same time as analysis.

The second form is longer on the page.  It is easier to understand because each
sentence has one main topic.


### Name the actor

The reader should know which person, process, thread, service, or module does
the work.

Hard to read:

> The route is added to the queue after validation.

Easy to read:

> The CLI validates the route.
>
> The CLI then adds the route to the route queue.

The passive sentence hides the actor.  The active sentences show who validates
the route and who adds it to the queue.

The passive voice can still be useful when the actor is unknown or does not
matter.

Example:

> The response body was damaged before the collector received it.

In this example, the writer does not know which system damaged the body.  The
passive voice does not hide useful information.


### Use direct verbs

A direct verb makes the action easy to see.

Hard to read:

> The process performs the creation of a browser context.

Easy to read:

> The process creates a browser context.

Hard to read:

> The system makes a determination about route validity.

Easy to read:

> The system validates the route.

Hard to read:

> The worker carries out the processing of the record.

Easy to read:

> The analysis thread reads the record.

Prefer verbs such as:

 -  create
 -  start
 -  stop
 -  read
 -  write
 -  get
 -  parse
 -  validate
 -  resolve
 -  add
 -  remove
 -  send
 -  receive
 -  capture
 -  extract
 -  detect
 -  compare
 -  close
 -  retry

Do not replace a clear verb with a noun phrase.


### Use one term for one concept

Choose one name for each important concept.

Do not use these words for the same resource:

 -  worker
 -  agent
 -  runner
 -  processor
 -  browser service

Use the exact name:

> browser process

Do not use these words for the same stored item:

 -  event
 -  item
 -  record
 -  message
 -  payload

Choose the correct term and keep it.

For example:

> A capture record contains one stored observation from a page.

After this definition, use `capture record` each time.  Do not later call the
same item an event or payload.

This rule is similar to the STE principle of one word for one meaning.  It also
matches the project naming guide.


### Define technical terms with concrete behavior

Software needs technical nouns and technical verbs.  Do not remove these terms
when they are correct.

Define the term when the reader first needs it.

Hard to read:

> The workflow uses durable commands to provide restart-safe execution.

Easy to read:

> A *durable command* records its identity and result in persistent storage.
>
> Before the workflow runs the command, it saves the command ID.  After a
> restart, the workflow reads the saved ID.  It does not run the command again
> if the command already saved a result.
>
> This lets the workflow reuse a saved result after a restart. If an external
> action succeeded before its result was saved, recovery must reconcile that
> action or retry with the same idempotency key. Saving results alone does not
> prevent duplicate external effects.

The easy version keeps the technical term.  It explains the term with actions
that the reader can picture.


### Put a condition before the action

When a condition controls an instruction, write the condition first.

Hard to read:

> Close the browser process if the final capture record is durable.

Easy to read:

> If the final capture record is durable, close the browser process.

The reader sees the condition before the action.

Use this order for:

 -  safety conditions
 -  required state
 -  feature flags
 -  file existence
 -  retry limits
 -  permission checks
 -  completion checks

Example:

> If the route already has an active lease, do not add a second lease.

Do not put a long condition at the end of a long instruction.


### Use the command form in procedures

Tell the reader what to do.

Hard to read:

> The route manifest should be validated before the capture is started.

Easy to read:

> Validate the route manifest.
>
> If validation succeeds, start the capture.

Hard to read:

> A configuration file can then be created by the user.

Easy to read:

> Create the configuration file.

Use one action in each numbered step.

Weak step:

> Validate the configuration, start the browser process, and confirm that all
> listeners are ready.

Better steps:

1.  Validate the configuration.
2.  Start the browser process.
3.  Wait for the `browser.ready` event.
4.  Confirm that the required listeners are active.


### Keep sentences short enough to parse

The official STE standard has detailed sentence rules.  This handbook does not
copy those limits.

Issue 9 defines these formal limits:

 -  A procedural sentence has at most 20 words.
 -  A descriptive sentence has at most 25 words.
 -  A note in a procedure uses the descriptive limit.

For text that claims STE compliance, these are hard limits.

For ordinary project documents, review whether the reader can follow the actor,
action and condition. Split a sentence when it combines unrelated events or
hides a relationship. Do not apply the formal word limits unless the document
has selected the STE writing mode.

Hard to read:

> The collector uses a browser-process pool so several domains can capture pages in
> parallel while each process remains disposable, which reduces shared crash
> risk but adds scheduling, readiness, recycling, and shutdown coordination.

Easy to read:

> The collector keeps several browser processes ready.
>
> The pool gives each domain to one process.
>
> If one process crashes, the other processes can continue.
>
> The collector can also replace a process that uses too much memory.
>
> The pool needs extra code for scheduling, readiness, replacement, and
> shutdown.

The easy version preserves the trade-off.  It does not compress the trade-off
into one sentence.


### Do not create choppy text

Short sentences can still be poor.

Choppy:

> The collector starts a process.  It starts a browser.  It opens a context.  It opens a
> page.  It captures data.

Better:

> The collector starts one browser process.  That process starts a browser and opens a
> context for the domain.
>
> The context opens a page. The collector then captures the page data.

The better version groups actions that belong to one local event.

Use short sentences to reduce ambiguity.  Do not use them to remove useful
connections.


### Avoid long noun groups

A long noun group makes the reader work from right to left.

Hard to read:

> browser route capture failure recovery policy configuration

Possible meanings are not clear.

Easy to read:

> configuration for the policy that recovers failed route captures

Better, when the text names a real symbol:

> `RecoveryPolicy` configuration in the route-capture module

Another example:

Hard to read:

> production browser process startup readiness validation failure

Easy to read:

> a failure that occurs when the collector validates browser-process readiness during
> startup

Break the noun group into:

 -  a clear main noun
 -  a short modifier
 -  a clause that explains the relationship

Keep official code symbols unchanged.


