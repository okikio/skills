# Preserve precise meaning and visible uncertainty

Concrete nouns, references, verbs, positive instructions, quantities, order, causes and uncertainty.

Read the [guide index](../writing-technical-docs-in-plain-english-handbook.md) to select adjacent decisions. The
[shared quality contract](../software-quality.md) owns common engineering obligations.
Use the target project's current instructions and selected tools.

Read the [writing mode and document method](method.md) first. Preserve the
reader's required reasoning, contracts and evidence when applying sentence rules.

## Avoid abstract noun chains

Abstract nouns hide actions.

Hard to read:

> The implementation of route prioritization enables optimization of capture
> resource utilization.

Easy to read:

> The collector gives important routes a higher priority.
>
> The browser processes capture these routes first.
>
> This order reduces the time that important routes wait for a browser.

The easy version shows:

 -  the actor
 -  the action
 -  the object
 -  the result


## Limit pronouns when the reference is not clear

Hard to read:

> The browser process sends the record to the analysis process after it closes
> the page.

What closes the page?  The browser process, the analysis process, or the record?

Easy to read:

> The browser process closes the page.
>
> It then sends the capture record to the analysis process.

The pronoun `it` is now clear because only one actor appears in the previous
sentence.

Repeat the noun when two possible actors are present.


## Avoid vague helper verbs

Words such as `handle`, `manage`, `support`, and `process` often hide the real
action.

Hard to read:

> The service handles failures.

Easy to read:

> The service records the failure.
>
> It retries temporary network failures.
>
> It rejects invalid input without a retry.

Hard to read:

> The module manages browser resources.

Easy to read:

> The module creates browser processes.
>
> It assigns routes to those processes.
>
> It closes each process during shutdown.

Use a broad verb only when the broad behavior is the subject of the sentence and
the document defines its parts.


## Use positive instructions when possible

Positive instructions tell the reader what to do.

Harder to use:

> Do not continue without checking the file.

Easier to use:

> Check the file before you continue.

Keep a negative instruction when the forbidden action is the important point.

Example:

> Do not print the API key in the log.

This negative form is clear and direct.


## Make references explicit

Avoid vague words such as:

 -  this
 -  that
 -  these
 -  it
 -  the above
 -  the following

Use them only when the reference is clear.

Hard to read:

> This causes it to fail.

Easy to read:

> The missing route source causes configuration validation to fail.

Hard to read:

> Use the above value.

Easy to read:

> Use the `routeLimit` value from the configuration example.


## Control words that have many meanings

Some common technical words can mean several different things.

Examples include:

 -  run
 -  process
 -  check
 -  state
 -  service
 -  job
 -  task
 -  operation
 -  result
 -  issue
 -  error

Define the intended meaning or choose a more exact word.

Instead of:

> Run the worker.

Use:

> Start the analysis process.

Instead of:

> Check the route.

Use the exact action:

> Validate the route syntax.

or:

> Confirm that the route is reachable.

These instructions are not equivalent.  The exact verb matters.


## Use `-ing` forms with care

ASD-STE100 usually restricts `-ing` forms because one form can act as a noun,
adjective, or verb.  An `-ing` clause can also hide the actor or the order of
events.

Hard to read:

> After validating the routes and starting the browsers, capturing begins.

The sentence does not say who validates, who starts, or what starts capture.

Easy to read:

> The CLI validates the routes.
>
> The browser pool then starts the browser processes.
>
> After all processes report readiness, the scheduler starts capture.

Do not ban every word that ends in `-ing`.

Some terms are established technical nouns:

 -  billing
 -  monitoring
 -  logging
 -  routing
 -  rendering

Use these terms when they are the correct project term.  Do not use an `-ing`
clause when a direct sentence is clearer.


## Put important information in the main sentence

Do not hide required information in parentheses.

Hard to read:

> Start the capture process (only after all listeners are active).

Easy to read:

> If all required listeners are active, start the capture process.

Use parentheses for short optional information.

Example:

> The CLI writes the file to the output directory (`./out` by default).


## Write clear causes and results

Name the condition that creates the result.

Hard to read:

> The queue overflow caused a problem with analysis.

Easy to read:

> The analysis queue held more records than its configured limit.
>
> The queue rejected the next record.
>
> As a result, the project did not analyze that capture record.

The easy version gives the reader a causal chain.


## Use exact quantities

Avoid vague quantities when an exact value exists.

Hard to read:

> The retry can take a while.

Easy to read:

> The CLI waits 500 milliseconds before the second attempt.

Hard to read:

> The collector supports many routes.

Easy to read:

> This command accepts at most 500 routes.

If the value is configurable, name the default and the configuration key.


## State time and order directly

Hard to read:

> Analysis occurs later.

Easy to read:

> Analysis starts after the collector commits the capture record.

Hard to read:

> The process closes eventually.

Easy to read:

> The process closes after all active page contexts close or after the
> 30-second shutdown timeout expires.


## Make uncertainty visible

Do not hide uncertainty behind confident prose.

Hard to read:

> The server uses Adobe Commerce.

Easy to read:

> The collector observed the `x-magento-vary` cookie and Magento JavaScript modules.
>
> This evidence supports a Magento-family classification.
>
> The evidence does not identify the Adobe Commerce edition.

Use clear evidence labels:

 -  observed
 -  documented
 -  inferred
 -  proposed
 -  assumed
 -  unresolved
 -  verified


