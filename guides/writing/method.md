# Explain the behavior in its product and system context

Writing mode, authority, purpose, change explanations, compliance limits and the three documentation layers.

Read the [guide index](../writing-technical-docs-in-plain-english-handbook.md) to select adjacent decisions. The
[shared quality contract](../software-quality.md) owns common engineering obligations.
Use the target project's current instructions and selected tools.

The [engineering standards](../engineering-standards.md) supply the shared
contract. This chapter explains plain English documentation; the linked STE
chapters apply when that controlled writing mode is selected.


## Default writing mode

Use plain English for normal software documentation.

Apply ASD-STE100 or the controlled Simplified Technical English rules in this
handbook only when the user explicitly requests that writing mode, when a
project document explicitly opts into it, or when a formal requirement requires
it.

Without that explicit request, use the useful principles behind the standard,
such as precise terminology, short direct sentences, active voice, and one clear
meaning per term. Do not apply the controlled dictionary, formal word limits, or
full STE grammar restrictions by default.

This distinction matters because clear software documentation sometimes needs
ordinary English to explain architecture, tradeoffs, and unfamiliar concepts
without becoming mechanical or losing necessary nuance.

## Authority when composed with skills

The shared engineering reference defines common obligations. This handbook
provides the writing method and examples that implement those obligations.
Follow the consuming repository's configured Markdown style, preserve current
API names and keep the complete technical meaning.

## Purpose

This handbook explains how to write project documents that are easy to read in
two forms:

 -  as raw Markdown
 -  as rendered documentation

The handbook combines three types of guidance:

1.  Project documentation standards
2.  A topic map of the ASD-STE100 Issue 9 writing rules
3.  CommonMark presentation consistent with the collection

These types of guidance do different jobs.

Project documentation standards decide what the document must explain.  They also
decide how the document must use evidence, examples, risks, alternatives, and
verification.

Simplified Technical English gives us useful sentence-level rules.  These rules
help us make technical text direct and clear.

Consistent Markdown makes the raw document easy to scan and review.

Use this order of authority:

1.  The user's request
2.  Verified repository instructions and the selected current guidance
3.  The correct method for the document type
4.  The real behavior and evidence
5.  Project terminology
6.  The plain technical English rules in this handbook
7.  The Markdown formatting rules in this handbook

A lower rule must not remove information that a higher rule requires.


## Explain a change in its product and system context

Start a substantial PR or change explanation with a short summary: **what
changes, why it matters, and how it works**. Use concrete behavior, not a vague
claim of reliability. Surface a material required action or release limit early.
An experienced reader should understand the change without reading the background.
A new reader should then find the background needed to understand it in depth.
The prepare-pull-requests skill owns the PR workflow; this section
explains the reading order and how to make the background visible.

For example, a fictional alert PR could open with:

- **What:** draft alerts can use only display fields supported by the evaluator.
- **Why:** an invented field makes a draft unusable and wastes the drafting attempt.
- **How:** the model schema and evaluator derive field names from one shared table.

Then build understanding through product, usage and system levels. At product
level, use a concrete example to connect the goal, old failure and practical
consequence. At usage level, explain the customer steps and why operators or
developers need any new action. At system level, explain the owners, changed
contracts and failure paths. Finish with short review priorities and real evidence.
These levels are a useful progression, not mandatory headings for every edit.

If a user supplies an explanation that works, preserve its causal story as the
baseline and add only the missing context. Do not reduce it to terse feature
labels and code pointers merely to hit a word count. Do not require an onboarding
story, architecture tour, or large diagram before the opening. Links can provide
depth, but cannot replace the explanation needed to understand the change.

Within the background, move from a concrete user journey to the systems involved,
then to the changed part. Start at the earliest action that supplies important
inputs or permission. If onboarding establishes those inputs, include it there.
Do not attach an unrelated onboarding story to a local fix.

Keep a PR description short enough to scan. Use only the background needed for
this change; link to the deeper system explanation. Avoid repeating the same
facts under summary, mechanism, stakeholder, and diagram headings. Keep material
configuration changes and verification gaps visible.

The following are alternative views for this fictional alert product. Choose the
one that answers the reviewer's question; do not include all of them by default:

A customer connects a shop, confirms its catalog and requests an alert draft.
This PR changes that drafting step. The customer then reviews and activates the
alert before receiving a stock notification.

The draft is a suggestion. Customer approval activates it. Accepted inventory
data later determines whether the alert condition is true.

```mermaid
flowchart TD
  console[Console] -->|Confirmed settings| rules[Rule service]
  importer[Importer] -->|Accepted inventory| rules
  rules -->|Drafts and evaluation results| console
```

Authoring changes in the rule service. Inventory evaluation retains its existing
behavior. The diagram omits activation failures and retries; include them in a
real review when they affect the change.

These are illustrative names, not an assertion about a deployed integration.
A real description must check each owner and handoff against the affected source.

| Focus inside the changed step | Before | After |
| --- | --- | --- |
| Draft display fields | A model could name an unsupported field | The schema permits supported fields only |
| Missing inventory during later evaluation | Unknown | Still unknown; this PR changes authoring |

Each view answers a different question: where the user is, which systems do the
work, or what the PR changes. A compact PR usually needs only one, with other
necessary context in nearby prose or linked documentation.
Mark changed and existing parts with words, not color alone. Label important
arrows with the data they carry. Show approvals, failures, unknown results, or
cost boundaries when they change how a reader should interpret the result.
State whether the view describes implemented source, a plan, or verified live
behavior. A source diagram does not prove deployment.

Use short bullets for quick facts and actions. Use tables for stakeholder effects,
before/after behavior, and review priorities. Use prose for background and reasons.
Use diagrams where they make a relationship easier to understand than prose.
Use prose or lists for simple sequences. Mermaid suits branching, state or
ownership that is easier to follow when rendered. Keep text diagrams for code
comments, terminals and hosts without diagram support. Avoid wide text drawings
and stacks of tall charts. Keep the causal explanation in nearby
prose and link to deeper architecture when needed. Check both scrolling burden
and narrow-screen readability when available. Judge readability and understanding,
not just word count or visual density.

Explain stakeholder impact explicitly. Customers, operators, developers, and
neighboring system owners can have different concerns. For each, connect their
task to the problem, the changed behavior, and why it matters to their work.
Explain the reason for a configuration action or review responsibility rather
than placing it beside an unexplained "effect" label. Separate new requirements
from existing duties. Use short role-based paragraphs when a table would hide
these causal links or require long cells on mobile.

For example: "Support staff investigate failed draft requests. A failure record
now distinguishes a refusal before dispatch from a provider failure. This tells
them which stage to investigate. Missing usage does not establish zero cost."
That explains the role, change, consequence, and limit together. "Operator: better
diagnostics; attention: billing" does not.

A concrete example must distinguish a suggestion from an approved action and
from evidence of a real-world fact.

End the explanation with a review route: the most important decision first, the
path or symbol that implements it, and the evidence that supports it. Keep test
scope and unverified release work visible. A short fix can cover this in a few
sentences; a cross-system change can use one compact flow plus an ownership
sentence and a link to deeper documentation.

A first-time reader should be able to explain the goal, prerequisites, surrounding
owners, changed behavior, and first review priority from the description alone.
If they cannot, add the missing background rather than more unexplained terms.


## Apply STE principles without claiming full compliance

ASD-STE100 Simplified Technical English is a controlled language and an
international standard for technical documentation.

[ASD identifies Issue 9](https://asd-ste100.org/about_STE.html), released on January 15, 2025, as the current standard.  It
contains writing rules and a controlled dictionary.  The dictionary uses a
small set of approved general words.  It also permits approved technical nouns
and technical verbs for a company, industry, or subject.

This handbook does not claim that project documents comply with the full
ASD-STE100 standard.

Full compliance would require:

 -  the complete official standard
 -  its controlled dictionary
 -  a project terminology database
 -  trained writers or reviewers
 -  rule-by-rule validation

Instead, this handbook adopts the STE principles that best fit software and
technical documentation.

The official ASD material says that writers can apply principles such as short
sentences, one topic per sentence, and active voice outside maintenance
manuals.  It also warns that STE is not easy to write and that tools cannot
replace writer judgment.

That is the approach in this handbook.



## Make the action clear

A reader should not have to decode the sentence before they can understand the
system.

The text should make these points clear:

 -  who does the action
 -  what the action is
 -  what object the action changes
 -  when the action occurs
 -  what condition controls the action
 -  what result follows
 -  what can fail
 -  what the reader must do next

This goal applies to prose, examples, error messages, comments, and diagram
labels.


## The three layers

### Documentation method

The documentation method controls the content.

It answers questions such as:

 -  Who is the reader?
 -  What does the reader need to do?
 -  What problem does the document solve?
 -  What evidence supports each claim?
 -  What risks must the document explain?
 -  What result proves that the work is complete?

A tutorial, a reference page, a PRD, and a decision note need different
structures.

Do not use sentence rules to force all documents into one structure.


### Plain technical English

The language layer controls each sentence and each local explanation.

It helps the writer:

 -  use direct verbs
 -  name the actor
 -  remove ambiguous words
 -  split overloaded sentences
 -  put conditions before actions
 -  use one term for one concept
 -  reduce long noun groups
 -  make each instruction testable

Use these checks while revising sentences, without removing the context readers need.


### Markdown presentation

The Markdown layer controls the visible source.

It helps the reader find:

 -  the title
 -  major sections
 -  local topics
 -  lists
 -  code
 -  tables
 -  warnings
 -  links
 -  examples

This layer makes the raw file feel complete.


