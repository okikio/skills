# Establish whether a decision is necessary

The core principle, ten-step reasoning method, necessity test and compact usable form.

Read the [guide index](../how-to-justify-decisions-properly.md) to select adjacent decisions. The
[shared quality contract](../software-quality.md) owns common engineering obligations.
Use the target project's current instructions and selected tools.

> **Current standards note (2026-08-19):** Use [Engineering Standards](../engineering-standards.md) for current cross-project naming, schema/type, comments/TSDoc, formatting, testing, logging, dependency, compatibility, validation, and delivery rules. This document remains authoritative for its domain-specific design and dated implementation evidence where it is more specific.

## Connect the situation to the action

A decision is properly justified when the reader can see the **path from the situation to the action**.

The standard is not:

> “This is necessary.”

The standard is:

> “Given this objective, these constraints, this evidence, these risks, this time horizon, and these rejected alternatives, this decision is the least-bad available response. If we do not take it, a specific goal fails or a non-negotiable constraint is violated.”

The word “necessary” can hide preference, urgency or habit. Treat necessity as
a conclusion that depends on stated goals, constraints and evidence. If those
conditions change, the conclusion may change too.

A decision is only necessary **relative to something**:

> Necessary for what?
> Under what constraints?
> Compared with which alternatives?
> At what acceptable level of risk?
> Over what time horizon?
> According to whose values or obligations?

This matches practical reasoning: deciding what to do is reasoning from ends, facts, constraints, and available means toward action. The Stanford Encyclopedia of Philosophy defines practical reason as the capacity for resolving “the question of what one is to do,” which is exactly the kind of reasoning you are trying to discipline here. ([Stanford Encyclopedia of Philosophy](https://plato.stanford.edu/entries/practical-reason/?utm_source=chatgpt.com "Practical Reason - Stanford Encyclopedia of Philosophy"))

So the hard rule is:

> **If the decision cannot be grounded in goals, constraints, causal necessity, rejected alternatives, and consequences of inaction, downgrade the claim. It may be useful, prudent, preferred, convenient, or defensible, but not necessary.**

This is why legal proportionality is useful outside law. Proportionality asks whether a measure pursues a legitimate aim, is rationally connected to that aim, is necessary in the sense that less restrictive alternatives are insufficient, and is balanced against its harms. Canadian Charter analysis, for example, asks whether the objective is pressing and substantial and whether the means are rationally connected, minimally impairing, and proportionate. ([Ministère de la Justice](https://www.justice.gc.ca/eng/csj-sjc/rfc-dlc/ccrf-ccdl/check/art1.html?utm_source=chatgpt.com "Charterpedia - Section 1 – Reasonable limits")) Robert Alexy similarly breaks proportionality into suitability, necessity, and balancing. ([corteidh.or.cr](https://www.corteidh.or.cr/tablas/a63.pdf?utm_source=chatgpt.com "Constitutional Rights, Balancing, and Rationality*"))

That gives you the essence:

> **Necessity is demonstrated when the decision survives comparison against less costly, less risky, less coercive, less disruptive, and more reversible alternatives.**

---

## Build the justification

Use this as your reusable method.

### Step 1: Name the protected objective

Start with the value, goal, obligation, or failure condition.

Bad:

> “We need to migrate the system.”

Better:

> “We need to preserve customer-facing uptime during peak season while reducing deployment risk below our agreed threshold.”

A decision cannot be necessary in the abstract. It is necessary **for preserving or achieving something**. Ralph Keeney’s *Value-Focused Thinking* is especially useful here because it argues that decision-making should begin with values and objectives, not with preselected alternatives. ([Harvard University Press](https://www.hup.harvard.edu/books/9780674931985?utm_source=chatgpt.com "Value-Focused Thinking"))

Ask:

> What value is at stake?
> What outcome are we trying to protect?
> What unacceptable failure are we preventing?

### Step 2: Separate hard constraints from preferences

Classify constraints.

Hard constraints are non-negotiable:

* Legal or regulatory requirements.
* Physical impossibilities.
* Security obligations.
* Contractual commitments.
* Budget ceilings that cannot move.
* Time limits that cannot move.
* Safety or ethical boundaries.

Soft constraints are preferences:

* Faster would be better.
* Lower cost would be nice.
* Leadership prefers it.
* The current team is comfortable with it.
* It matches the roadmap.

Necessity usually comes from hard constraints. Preferences can justify a choice, but they rarely prove necessity.

Decision Quality theory is useful here because it treats a good decision as a chain: frame, alternatives, information, values and trade-offs, reasoning, and commitment. The decision is only as good as its weakest element. ([SDG](https://sdg.com/decision-quality/?utm_source=chatgpt.com "Decision Quality – Welcome to SDG"))

### Step 3: Diagnose the situation before prescribing action

Richard Rumelt’s strategy “kernel” is directly relevant: good strategy contains a diagnosis, a guiding policy, and coherent action. Bad strategy often skips the diagnosis and jumps to goals or slogans. ([Amazon](https://www.amazon.ca/Good-Strategy-Bad-Difference-Matters/dp/0307886239?utm_source=chatgpt.com "Good Strategy Bad Strategy: The Difference and Why It ..."))

A rigorous justification should say:

> Here is what is happening.
> Here is why it is happening.
> Here is why ordinary measures are insufficient.
> Here is the obstacle that makes action necessary.

Without diagnosis, the decision is floating. You may have an action, but not a reason.

### Step 4: Build the causal chain

This is the “show your work” part.

Use the chain:

> Current condition → mechanism → likely consequence → protected goal fails → action interrupts that chain.

Example:

> Current condition: onboarding requests are manually reviewed.
> Mechanism: request volume is growing faster than reviewer capacity.
> Consequence: review delays will exceed SLA.
> Goal failure: enterprise customers will miss provisioning deadlines.
> Required action: automate low-risk reviews and reserve manual review for edge cases.

The decision becomes harder to dispute when the causal chain is visible.

### Step 5: Generate real alternatives, including inaction

A decision cannot be necessary if you have not compared it with alternatives.

Consider the alternatives that could change the decision. Include inaction
and at least one feasible competing option when they exist. The list below
supplies questions, not a requirement to invent nine distinct options:

1. Do nothing.
2. Delay.
3. Partial action.
4. Reversible experiment.
5. Lower-cost option.
6. Lower-risk option.
7. Less disruptive option.
8. The proposed decision.
9. A more aggressive version of the decision.

The *Smart Choices* framework by Hammond, Keeney, and Raiffa emphasizes problem framing, objectives, alternatives, consequences, trade-offs, uncertainty, risk tolerance, and linked decisions. ([Harvard Business School](https://www.hbs.edu/faculty/Pages/item.aspx?num=14579\&utm_source=chatgpt.com "Smart Choices: A Practical Guide to Making Better Decisions")) Compare the proposed choice with feasible alternatives before calling it necessary.

### Step 6: Reject weaker options explicitly

This is where necessity is usually made or broken.

Do not merely say:

> “Alternative B is insufficient.”

Say:

> “Alternative B reduces cost but does not satisfy constraint C. It leaves failure mode F unresolved. Based on evidence E, the residual risk remains above threshold T. Therefore it is rejected.”

Borrow the legal “least restrictive means” instinct: the proposed decision must survive the question, “Why not something weaker?” Proportionality analysis treats necessity as partly a search for less intrusive means that still achieve the legitimate aim. ([British Institute of Human Rights](https://bihr.org.uk/get-informed/legislation-explainers/what-is-proportionality?utm_source=chatgpt.com "What is proportionality?"))

### Step 7: State the consequences of not acting

A weak justification says what the decision does.

A strong justification says what breaks without it.

Use this form:

> “If we do not take this decision, then X happens because Y. The consequence is unacceptable because it violates Z.”

This prevents vague urgency.

Bad:

> “We need to move quickly.”

Good:

> “If we wait until Q4, the migration collides with peak revenue season. That creates a rollback risk during our highest-traffic period, which violates the reliability constraint we already accepted.”

### Step 8: Identify trade-offs honestly

A rigorous justification does not pretend the chosen option is painless.

It says:

> “This decision imposes cost A and risk B. We accept those because the alternatives either fail the constraint or create worse expected harm.”

This is where the decision becomes credible. Decision Quality and decision analysis both force explicit treatment of values, trade-offs, uncertainty, and risk tolerance. ([O'Reilly Media](https://www.oreilly.com/library/view/decision-quality/9781119144670/c02.xhtml?utm_source=chatgpt.com "Decision Quality [Book]"))

### Step 9: Expose assumptions and defeaters

A defeater is something that, if true, would undermine the decision.

Ask:

> What would have to be false for this decision to no longer be necessary?

Examples:

* If the deadline can move, the expensive rush option may not be necessary.
* If a smaller pilot satisfies the risk requirement, full rollout may not be necessary.
* If the failure probability is below threshold, mitigation may be optional.
* If a vendor can meet the requirement, building internally may not be necessary.

This is where you guard against motivated reasoning. Kahneman, Lovallo, and Sibony’s HBR checklist is useful because it asks leaders to examine whether teams explored alternatives, gathered the right information, and used well-grounded numbers rather than biased internal narratives. ([ResearchGate](https://www.researchgate.net/publication/51453002_Before_you_make_that_big_decision?utm_source=chatgpt.com "(PDF) Before you make that big decision..."))

### Step 10: Conclude with a conditional necessity claim

The final decision statement should look like this:

> “Given objective G, constraints C1–C3, evidence E, and the rejection of alternatives A–D, we should choose Decision X. It is necessary not because it is ideal, but because every weaker or cheaper option fails at least one non-negotiable constraint or leaves unacceptable residual risk.”

That is the standard.

---

## Test a claim of necessity

Use this as a diagnostic gate. A decision that fails these questions should not be called necessary.

### A. Goal test

* What specific goal, value, duty, or obligation is protected?
* What breaks if this decision is not made?
* Is the goal itself valid, or are we smuggling in a preference?
* Is the goal ranked above competing goals?

### B. Constraint test

* What hard constraint forces action?
* Is the constraint legal, technical, financial, ethical, contractual, temporal, or operational?
* Is it genuinely non-negotiable?
* Who has authority to relax it?
* What evidence proves it cannot move?

### C. Causal-chain test

* What is happening now?
* What mechanism turns the current condition into future harm?
* How likely is that harm?
* How soon will it happen?
* How does this decision interrupt the chain?

### D. Alternatives test

* What alternatives were considered?
* Was doing nothing considered?
* Was delaying considered?
* Was a reversible pilot considered?
* Was a cheaper or less disruptive option considered?
* Was the opposite decision considered?

### E. Rejection test

For each rejected alternative:

* Which requirement does it fail?
* What evidence shows that failure?
* Is the rejection based on facts, forecasts, constraints, or mere discomfort?
* Would a reasonable critic accept the rejection?

### F. Evidence test

* What facts are known?
* What forecasts are uncertain?
* What assumptions are doing the most work?
* What evidence would change the decision?
* Are we using an outside view or reference class, not only internal optimism? Kahneman and Lovallo’s work on the planning fallacy warns that “inside view” reasoning often underestimates time, costs, and risks by ignoring comparable past cases. ([denkproducties.nl](https://www.denkproducties.nl/media/daniel-kahneman-hbr-before-you-make-that-big-decision.pdf?utm_source=chatgpt.com "daniel-kahneman-hbr-before-you-make-that-big-decision. ..."))

### G. Proportionality test

* Is the decision suitable for the objective?
* Is it stronger than necessary?
* Is there a less costly, less coercive, less disruptive, or more reversible option?
* Are the harms of the decision justified by the harms it prevents?

### H. Risk-of-inaction test

* What happens if we do nothing?
* What happens if we wait?
* What happens if we choose a partial measure?
* Are the risks of action lower than the risks of inaction?

### I. Defeater test

* What would have to be false for this decision to stop being necessary?
* Which assumption, if reversed, would change the answer?
* What new evidence would downgrade this from “necessary” to “preferred”?

### J. Classification

After the test, classify the decision honestly:

| Classification              | Meaning                                                                                 |
| --------------------------- | --------------------------------------------------------------------------------------- |
| **Necessary**               | Required to protect a valid objective under hard constraints; weaker alternatives fail. |
| **Conditionally necessary** | Necessary only if certain assumptions hold.                                             |
| **Prudent**                 | Sensible and defensible, but not forced.                                                |
| **Preferred**               | Chosen because it is attractive, not because alternatives fail.                         |
| **Unjustified**             | The decision is asserted but not grounded.                                              |

That last classification is important. It gives you a way to say: “This may still be a good decision, but the case for necessity has not been made.”

---


## The shortest usable form

When you need the compact version, use this:

> A decision is necessary only if a valid objective will fail without it, a hard constraint or unacceptable risk forces action, the decision causally addresses the failure, weaker alternatives have been considered and shown insufficient, and the costs of the decision are proportionate to the consequences of inaction.

Keep the supporting evidence and rejected alternatives available so another
reader can test the conclusion.

