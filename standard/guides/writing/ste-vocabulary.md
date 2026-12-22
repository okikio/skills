# Selected STE rules for words and technical terms

Issue 9 status, the paraphrased rule map, permitted words and multi-word nouns.

Read the [guide index](../writing-technical-docs-in-plain-english-handbook.md) to select adjacent decisions. The
[shared quality contract](../software-quality.md) owns common engineering obligations.
Use the target project's current instructions and selected tools.

These controlled-language rules apply only when the user, project or formal
requirement selects STE. Read the [writing mode and limits](method.md) first.

Preserve the reader's required reasoning, contracts and evidence when applying
sentence rules.

## ASD-STE100 Issue 9

### Issue 9 status

[ASD released Issue 9](https://asd-ste100.org/about_STE.html) on January 15, 2025.

Issue 9 changed the publication from a specification to an international
standard.  Its subtitle is now *Standard for Technical Documentation*.

Issue 9 keeps 53 writing rules in nine sections.  ASD reports that more than
half of the rules received clearer wording.  It also reports changes to 555
dictionary entries.

Issue 9 uses the terms *technical noun* and *technical verb*.  These terms
replace or clarify older terminology.  The issue also adds two general
recommendations:

 -  inclusive language
 -  possessive forms

The complete official standard is available from ASD at no cost.  ASD
distributes it as a PDF after a user completes the request form.


### How this handbook presents the rules

The rule map summarizes the Issue 9 structure. The official text controls when
the exact wording affects compliance.

It is not a replacement for the official standard.  It does not reproduce the
controlled dictionary, the subject-field categories, all explanatory notes, or
the official examples.

Use the official PDF when:

 -  a contract requires ASD-STE100
 -  a customer requires formal compliance
 -  a safety document claims compliance
 -  a checker must use the controlled dictionary
 -  a reviewer must validate each rule
 -  the exact official wording affects a decision

Use this handbook when you need to apply the rules to software
documentation without claiming formal compliance.


## The 53 Issue 9 writing rules

### Section 1: Words

#### Rule 1.1: Use permitted word types

Use a word only when it is one of these types:

 -  a word approved in the STE dictionary
 -  a technical noun
 -  a technical verb

**Project use:** Keep an approved project terminology list.  Treat product names,
protocol names, API terms, runtime resources, and domain operations as technical
nouns or technical verbs when they meet the project rules.


#### Rule 1.2: Use the approved part of speech

Use a dictionary word only as the part of speech that the dictionary approves.

A word approved as a noun is not automatically approved as a verb.

**Project use:** This rule is mandatory only for text that claims STE compliance.
For normal project documents, still check that a word has the intended grammatical
function.


#### Rule 1.3: Use the approved meaning

Use an approved word only with its approved STE meaning.

Do not use a familiar word with a second, informal, or metaphorical meaning.

**Project use:** Prefer the meaning in the project terminology list.  Do not use one
common word for several unrelated system concepts.


#### Rule 1.4: Use approved verb and adjective forms

Use only the forms that the dictionary approves for a verb or adjective.

**Project use:** Apply this rule only in formal STE-controlled text.  In all other
documents, avoid unusual forms that make the sentence difficult to parse.


#### Rule 1.5: Use valid technical noun categories

Use a technical noun only when it belongs to an accepted subject-field category.

**Project use:** A technical noun must name a real software, product, business,
legal, operational, or web-observation concept.  Do not label a vague
architecture idea as a technical noun.


#### Rule 1.6: Restrict words that are not in the dictionary

Use a word that is not approved only when it is a technical noun or part of a
technical noun.

**Project use:** Formal STE text needs this restriction.  Other project documents
can use general words outside the dictionary, but the writer must still prefer
short, common, precise words.


#### Rule 1.7: Do not use technical nouns as verbs

Do not turn a technical noun into a verb.

Hard to read:

> Queue the route.

Clearer when `queue` is only a noun:

> Add the route to the queue.

**Project use:** A documented project operation can be a technical verb.  For
example, `capture`, `lease`, or `enqueue` can be valid when the project glossary
defines the operation.


#### Rule 1.8: Use approved subject-field terminology

Use technical nouns that the company, industry, or subject field approves.

**Project use:** Source technical terms from:

 -  the project terminology list
 -  public API contracts
 -  package documentation
 -  standards
 -  protocol specifications
 -  accepted product terminology


#### Rule 1.9: Prefer short and clear technical nouns

When several technical nouns are possible, select the term that is shortest and
easiest to understand.

Prefer:

> route lease

Avoid:

> temporary route exclusive-ownership allocation object


#### Rule 1.10: Do not use regional language, slang, or jargon

Do not use a regional term, slang term, or insider expression as a technical
noun.

Avoid:

> spin up a box

Prefer:

> start a browser process


#### Rule 1.11: Use one technical noun for one item

Do not use different technical nouns for the same item.

If the item is a `capture record`, do not later call the same item an `event`,
`payload`, or `artifact`.


#### Rule 1.12: Use valid technical verbs

Use a technical verb only when it belongs to an accepted subject-field category
and accurately names the operation.

Use a common approved verb when it gives the same meaning.

**Project use:** Keep a small, reviewed list of domain verbs such as:

 -  capture
 -  extract
 -  detect
 -  lease
 -  enqueue
 -  upload
 -  reconcile


#### Rule 1.13: Do not use technical verbs as nouns

Do not use a technical verb as a noun unless the project also approves a
separate noun form.

Hard to read:

> The capture starts after validation.

Clearer:

> Page capture starts after route validation.

In the second sentence, `page capture` is an explicit technical noun.


#### Rule 1.14: Follow the required spelling system

Use American English spelling unless an official directive requires another
spelling system.

**Project use:** The project must select one official spelling policy.  Preserve
the spelling in existing documents during a narrow edit.  Do not create a large
formatting diff only to change spelling.


### Section 2: Multi-word nouns

#### Rule 2.1: Limit multi-word nouns to three words

A multi-word noun should contain no more than three words.

Hard to read:

> browser route capture failure recovery policy

Clearer:

> policy for failed route captures

**Project use:** Exact code symbols can contain more conceptual parts.  The prose
that explains the symbol must still be easy to parse.


#### Rule 2.2: Explain long official technical nouns

When an official technical noun contains more than three words:

1.  Write its complete form first.
2.  Define a short form, or use hyphens to show which words form one unit.
3.  Use the approved form consistently.

Example:

> The *browser process readiness check* verifies startup state.  This handbook
> calls it the *readiness check* after the first definition.


