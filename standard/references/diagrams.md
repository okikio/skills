# Diagram selection and readable flows

Choose the representation from the reader's question, the information structure, and the output medium. Do not choose it because a diagram tool is already open. Use the least complicated representation that preserves the truth the reader needs.

Visual grammar should change when the reader's task changes. A sequence diagram makes vertical order mean time. A swimlane makes lane position mean ownership. A state machine makes connections mean legal transitions. A matrix makes row-column intersections mean relationships. A chart can make position, length, area, or width mean quantity. Reusing one box-and-arrow grammar for all of those questions hides meaning instead of clarifying it.

Choose the representation before drawing. Mermaid is useful for small,
structurally regular, auto-layout-tolerant diagrams. Reject Mermaid when two or
more complexity signals appear: roughly 15-20 nodes, 25-30 edges, hubs, more than
two levels of nesting, long labels, many cross-links, exact-placement needs, a
fixed print page, or layout coercion. Also reject it for dense many-to-many maps,
polished audience-facing visuals, or an important relationship with no equivalent
text.

Use tables for compact exact mappings and decision logic. Use prose or a list
for a simple sequence. When relationships benefit from rendering, use Mermaid
or another supported diagram format. Reserve text diagrams for code comments,
terminals and hosts that cannot render a diagram. In a PR description, a diagram
supports the product, usage and system explanation. Crossing system owners does
not by itself require a chart, and reducing word count does not justify removing
essential causal explanation.

Evaluate each view by what it helps the reader understand, not by diagram count
or format. Avoid wide ASCII canvases and stacks of tall rendered charts. Link a
full architecture or lifecycle view when it would dominate the PR. Choose a custom
composed visual when exact geometry is necessary. Apply the user's current
preference to the current review surface; do not generalize a situational
correction into a permanent format rule.
Always include a textual equivalent for important relationships. Never add
invisible nodes, fake edges, or other semantics solely to coerce auto-layout.

Use diagrams when prose alone would make structure, flow, hierarchy, ownership,
state, or time harder to understand. Choose the medium separately from the job.
The following jobs may benefit from rendered charts:

- parser pipelines
- tree and hierarchy layouts
- state transitions
- binary or memory layouts
- algorithm walkthroughs
- edit or event flow
- long lifecycle walkthroughs
- cross-owner handoffs
- stored-state or revision flows
- retry, fallback, cleanup, and recovery paths

Do not add diagrams for simple one-step logic or tiny APIs.

Do not overcompress a diagram when the missing detail is what makes the system
hard to understand. A compact diagram is useful only when it preserves the real
sequence, ownership, state changes, and important branches. Prefer focused
rendered charts for successive stages when a tiny pipeline hides why the system
behaves the way it does.

Always pair a diagram with prose that explains:

- what the reader is looking at
- why it matters
- how to read it
- which details are intentionally omitted

A useful diagram is a reasoning tool, not decoration. It should help the reader
answer questions such as:

- what starts this flow?
- what happens next?
- who owns this step?
- what data or state crosses this handoff?
- what can branch, race, fail, retry, or be cleaned up?
- what stored state prevents stale or out-of-order work from winning?

## Choose the right diagram job

Choose one primary job before drawing:

| Diagram job | Use when the reader needs to understand |
| --- | --- |
| Concept map | The important nouns and how they relate. |
| Component map | Which modules, services, runtimes, or UI regions own behavior. |
| Data flow | How a shape changes as it moves through stages. |
| Sequence diagram | Ordered interaction between a small set of participants. |
| Swimlane | Which owner is responsible for each stage in a workflow. |
| Lifecycle walkthrough | What happens over time from trigger to cleanup. |
| State machine | Which states exist and which transitions are legal. |
| Decision table | Exact combinations of conditions and outcomes. |
| Matrix | Pairwise relationships or classifications across two dimensions. |
| Failure path | How retries, fallbacks, cancellation, and recovery work. |
| Storage or revision flow | How persisted state is written, compared, invalidated, or read. |
| Timeline | When events occur and the elapsed distance between them. |
| Quantitative chart | Magnitude, change, distribution, uncertainty, or comparison where geometry encodes values. |

Do not use a component map when the real question is lifecycle order. Do not use
a one-line data pipeline when the real question is ownership, concurrency,
storage, or cleanup.

## Start simple, then show the operational detail

For architecture explanations, start with a short plain-English story before the
full diagram. The short story gives the reader a mental model. The detailed
diagram then shows the operational truth.

A user submits a request. The server validates it, schedules work and stores
the result. The client then displays the stored result. That story gives a new
reader the sequence before the diagram introduces individual owners and retries.

Then show enough detail to preserve the behavior that matters. Do not stop at
the plain story when the system's correctness depends on ownership, revisions,
retries, fallback paths, or cleanup.

## Long lifecycle walkthroughs

Use lifecycle walkthroughs when a system is hard to understand because several
steps happen over time, across owners, or through stored state. These diagrams
are especially useful for workflows with retries, queues, background work,
streaming updates, cleanup, persistence, cross-context handoffs, or user-visible
state changes.

Prefer top-to-bottom time flow. For long diagrams, split the flow into named
chapters instead of drawing one dense box. Each chapter should make the local
story clear before the next chapter starts.

Good chapter labels describe the stage in plain language:

```text
REQUEST RECEIVED
INPUT VALIDATION
QUEUE DISPATCH
WORKER EXECUTION
PARTIAL RESULT STORAGE
CLIENT UPDATE
RETRY OR FALLBACK
FINALIZATION
CLEANUP
```

A useful chapter answers:

- what starts this stage
- who owns this stage
- what data enters
- what data leaves
- what can branch, race, fail, or be retried
- what state is stored, invalidated, or cleaned up

Label ownership contexts at handoff points. Examples include frontend component,
server handler, background job, queue worker, database, cache, browser context,
external service, storage layer, and test harness.

When the handoff contract matters, include a compact representative data shape.
Prefer a small shape that explains the contract over a full interface dump.

After diagrams that introduce project vocabulary, add a short glossary or term
table. Define what each term means in the current system and why it matters for
the flow.

### Detailed lifecycle example

A long lifecycle needs more than a compact ASCII pipeline. This fictional example
uses separate top-to-bottom Mermaid charts for admission, execution, and client
updates. Each view explains one stage without a wide fixed-width canvas.

**Admission:** validate the request before creating a durable job.

```mermaid
flowchart TD
  Browser["Submit input"] --> Validate{"Input valid?"}
  Validate -->|No| Refuse["Return validation error"]
  Validate -->|Yes| Persist["Store durable job"]
  Persist --> Queue["Queue job"]
```

**Execution:** the queue delivers at least once. Retry policy and stored progress
must account for repeat delivery; an arrow is not an exactly-once guarantee.

```mermaid
flowchart TD
  Queue["Deliver job"] --> Worker["Load stored input"]
  Worker --> Progress["Store progress revision"]
  Progress --> Call["Call external service"]
  Call -->|Transient failure| Retry["Schedule retry"]
  Retry --> Queue
  Call -->|Success| Result["Store result"]
```

**Client update and cleanup:** the client applies newer stored revisions. The
worker saves final state and releases temporary resources.

```mermaid
flowchart TD
  Progress["Stored progress revision"] --> Notify["Notify browser"]
  Notify --> Compare{"Revision newer than displayed?"}
  Compare -->|Yes| Render["Update displayed state"]
  Compare -->|No| Ignore["Ignore stale update"]
  Result["Stored result"] --> Final["Worker saves final state"]
  Final --> Notify
  Final --> Cleanup["Release temporary resources"]
```

The job stores its request ID and input before delivery. Every result links to
that job ID. Retries have a configured limit; permanent failure and retry
exhaustion store a failed terminal result and release temporary resources.
Those failure branches are omitted from the focused charts above.

The prose preserves delivery and revision rules that the shapes cannot prove.
A production diagram must verify the actual persistence, queue handoff and
recovery behavior against its source.

## Common diagram shapes

### Pipeline or flow

Use pipeline diagrams when each stage produces a meaningful new shape or
lifecycle state. Do not draw a separate box for every helper function, but do
not collapse away the stage that explains the behavior.

A parser transforms source text into tokens, then parser events, then a syntax
tree. Name the representation at each transition so the reader can follow what
the next stage consumes. A short sequence like this often needs only prose.

### Tree or hierarchy

When exact file locations are the subject, show the paths and their roles.
This example places tokenization and tree construction under one syntax owner.

| Path | Role |
| --- | --- |
| `syntax/tokens/tokenizer.ts` | Read tokens from source text |
| `syntax/tokens/events.ts` | Describe the events emitted for tokens |
| `syntax/ast/builder.ts` | Build the syntax tree from accepted events |

### Binary or field layout

Use a table when the reader needs exact byte positions. The fictional header
below has a one-byte flag field, a one-byte type and a two-byte length.

| Byte offset | Field | Width |
| --- | --- | --- |
| 0 | Flags | 1 byte |
| 1 | Type | 1 byte |
| 2 | Length | 2 bytes |

### Step-by-step algorithm view

Use an ordered list when the order is the relationship to explain:

1. Tokenize input.
2. Group tokens into block structure.
3. Resolve inline structure.
4. Emit enter, exit and text events.

### Cross-owner handoff

Use a sequence diagram when messages between owners explain the behavior.
This simplified flow omits delivery retries and authentication; the surrounding
procedure must define both before the diagram can guide implementation.

```mermaid
sequenceDiagram
  participant Client
  participant Server
  participant Store
  participant Worker
  Client->>Server: Submit command
  Server->>Store: Store job
  Worker->>Store: Claim pending job
  Store-->>Worker: Accepted input
  Worker->>Store: Commit result
  Store-->>Client: Notify stored result
```

## Mermaid in a README

A README has one picture when the parts and their order are the thing to understand. It has none when a sentence is
enough. Give the picture one question, and leave out what does not answer it.

- **Number the edges in the order in which things happen.** Two things that happen at the same time have the same number.
- **Color the edges by what kind of step they are,** with `linkStyle`: a request, work after the answer, a failure. Use
  three or four colors. The text below names each color together with its numbers, so a reader who does not see colors
  loses nothing.
- **Draw what runs at the same time as separate boxes.** Two workers, two pods and three shards are two, two and three
  boxes. Then say below how they divide the work, what happens to the rest when one stops, and whether one is enough.
- **Do this only where another part depends on it.** A pool of ten threads inside one program is a detail of that program.
  Two workers that take jobs from one table are not, because the lock on the table is the reason that it works.
- **Join boxes with the same edge in a `subgraph`** and draw one edge to the group. Five equal arrows say less than one.
- **Do not explain the numbers in an ordered list that skips one.** Markdown counts again from the first, and the text no
  longer matches the picture. Use a list with the number in bold.

```mermaid
flowchart LR
  service["Service"] -->|"1 record + job,<br/>one transaction"| db[("PostgreSQL")]
  db -->|"2 one job"| first["worker 1"]
  db -->|"2 another job"| second["worker 2"]
  first & second -->|"3 the result"| db
  linkStyle 0 stroke:#16a34a,stroke-width:2px
  linkStyle 1,2,3,4 stroke:#d97706,stroke-width:2px
```

Green, 1: the change is saved, and the answer goes out. Orange, 2 and 3: each job belongs to one worker, through a lock on
its row. One worker is enough. When one stops, the other takes its job again.

Render the picture and look at it before you commit. A label that breaks in the wrong place, or lines that cross, are a
sign that the picture has two questions.

## Readability rules

Keep small ASCII diagrams readable in plain text editors and code review diffs.
Use Unicode box drawing only when the target surface renders it clearly.

For larger rendered diagrams:

- prefer top-to-bottom reading on narrow screens
- split major lifecycle stages into focused charts
- keep labels short but specific; explain terminology in nearby prose
- show shapes only at meaningful decisions and handoffs
- explain omitted detail rather than squeezing it into the diagram
- keep branch and merge meanings explicit
- check the target renderer and a narrow viewport when available; record when
  that visual check was not performed

A rendered chart can still be too wide or dense. Do not claim mobile readability
from valid syntax alone. Important meaning must also be available in prose.
