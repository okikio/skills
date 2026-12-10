# Define a product change that can be accepted

A product requirements document (PRD) records the problem, intended users,
observable behavior, acceptance criteria and unresolved risks for a product
change. It gives product, design, engineering and support a shared basis for
deciding what to build and when to accept it. [Atlassian describes this role][1]
as aligning stakeholders around a product's purpose, features and behavior.

Use the [product method](product/README.md) to develop the evidence and the
[shared quality contract](software-quality.md) for engineering obligations.
The export scenarios below are fictional. Choose actual targets and constraints
from customer evidence, business needs and measured system behavior.

## The real purpose of a PRD

A PRD makes five avoidable failures visible before implementation:

1. **Building the wrong thing**
2. **Solving a vague problem**
3. **Letting every stakeholder imagine a different product**
4. **Shipping without knowing what “done” means**
5. **Discovering risks too late**

The best PRDs do not just say, “Build X.” They explain the path from **problem → user pain → business reason → product behavior → acceptance criteria → risks → rollout**.

SVPG makes an important distinction here: documentation is not a substitute for product discovery. A PRD is useful after enough discovery has happened to make the team believe the opportunity and solution are worth pursuing. Otherwise, the document becomes a polished guess. ([Silicon Valley Product Group][2])

## The anatomy of a good PRD

A strong PRD usually answers these questions:

### 1. What problem are we solving?

Start with the problem so readers can judge whether each requirement helps solve it.

Bad:

> Add CSV export.

Good:

> Customers managing large account lists need to reconcile usage data with internal billing systems. Today they copy data manually from the dashboard, which is slow, error-prone, and blocks monthly reporting.

The second version tells engineering and design what outcome matters, not just what UI button to add.

### 2. Who is it for?

A good PRD names the actual user or buyer, and ideally distinguishes them.

For example:

* **Primary user:** billing operations manager
* **Secondary user:** account admin
* **Buyer/stakeholder:** finance lead
* **Internal user:** support team investigating billing disputes

These roles can need different flows, permissions and acceptance criteria.

### 3. Why now?

This is where the PRD connects product work to strategy.

Good reasons include revenue, retention, activation, support cost, compliance, competitive pressure, infrastructure unlocks, or a major customer commitment. Weak PRDs often skip this and assume the feature’s importance is self-evident.

### 4. What should the product do?

This is the functional core, but it should be written as observable behavior, not vague intention.

Bad:

> The system should support exports.

Good:

> An account admin can export usage records for a selected billing period as CSV. The export includes account ID, customer name, metered event type, quantity, timestamp range, and invoice status. The export excludes deleted test accounts by default.

This gives engineers something testable.

### 5. What is out of scope?

A PRD without non-goals invites scope creep. For example:

> Out of scope: scheduled recurring exports, S3 delivery, custom column selection, and exports larger than 90 days of data.

These limits keep later design decisions focused on the agreed outcome.

### 6. What does success look like?

A good PRD defines both **product success** and **delivery acceptance**.

Product success:

> 40% reduction in billing-related support tickets within 60 days.

Delivery acceptance:

> Given an admin selects March 2026, when they click Export CSV, then the system generates a downloadable CSV containing all billable usage events for that period within 30 seconds for accounts with fewer than 100,000 events.

Acceptance criteria matter because they eliminate ambiguity around what must be true before work is accepted. Atlassian describes acceptance criteria as predefined conditions a task or product must meet to be considered complete. ([atlassian.com][3])

## Name the risks that could invalidate the plan

Describe failures and uncertainties as well as the successful user flow.

SVPG’s “four risks” are a useful lens:

| Risk        | Question the PRD should answer                                         |
| ----------- | ---------------------------------------------------------------------- |
| Value       | Will users actually care?                                              |
| Usability   | Can users understand and use it?                                       |
| Feasibility | Can we build it with our current technical constraints?                |
| Viability   | Does it work for the business, legal, pricing, support, and go-to-market model? |

SVPG explicitly calls out these risk categories, including business viability concerns such as go-to-market fit, monetization, partner constraints, compliance, and brand consistency. ([Silicon Valley Product Group][4])

For a technical product, this section should be concrete:

* Rate limits
* Data freshness
* Latency targets
* Security/privacy constraints
* Migration risks
* Backward compatibility
* Observability needs
* Failure modes
* Billing or metering implications
* API versioning implications

## The best PRDs preserve judgment

A bad PRD tries to eliminate thinking:

> Build this exact thing exactly this way.

A good PRD focuses judgment:

> Here is the problem, the user, the constraints, the success bar, the known risks, and the decisions already made. Within that frame, design and engineering should still improve the solution.

Record agreed constraints while leaving room to improve how the product meets them.

## Review the decision from each reader’s role

An engineer, designer, product manager, support lead and business owner should each be able to answer:

* What problem are we solving?
* Why does this matter now?
* Who is the user?
* What must the product do?
* What must it not do?
* What assumptions are we making?
* What risks could invalidate this?
* What are the acceptance criteria?
* How will we measure success?
* What decisions are already made?
* What decisions are still open?

If those answers are clear, the PRD is doing its job.

## Keep the record useful during delivery

Revisit the PRD when evidence changes the problem, user flow, acceptance criteria
or rollout. Record the changed assumption and its effect on the decision. Keep
implementation detail in the linked design so the PRD remains a clear account of
what users need and how the team will judge the result.

[1]: https://www.atlassian.com/agile/product-management/requirements "What is a Product Requirements Document (PRD)?"
[2]: https://www.svpg.com/discovery-vs-documentation/ "Discovery vs. Documentation"
[3]: https://www.atlassian.com/work-management/project-management/acceptance-criteria "What is Acceptance Criteria? Definition, Examples, & Tips"
[4]: https://www.svpg.com/four-big-risks/ "The Four Big Risks - Silicon Valley Product Group ..."
