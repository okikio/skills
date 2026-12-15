# Selected STE rules for risk, review and adoption

Safety instructions, punctuation, word counting, writing practices, general recommendations and project adoption.

Read the [guide index](../writing-technical-docs-in-plain-english-handbook.md) to select adjacent decisions. The
[shared quality contract](../software-quality.md) owns common engineering obligations.
Use the target project's current instructions and selected tools.

These controlled-language rules apply only when the user, project or formal
requirement selects STE. Read the [writing mode and limits](method.md) first.

Preserve the reader's required reasoning, contracts and evidence when applying
sentence rules.

## Section 7: Safety instructions

### Rule 7.1: Identify the level of risk

Use the risk word that the applicable safety system requires.

Examples can include:

 -  danger
 -  warning
 -  caution
 -  notice

Do not select a risk word only for visual emphasis.


### Rule 7.2: Start with a clear command or condition

A safety instruction starts with the action that prevents harm or the condition
that creates the risk.

Example:

> WARNING: Do not print an API key in a log.


### Rule 7.3: Explain the risk or result

State what can happen when the reader does not obey the safety instruction.

Example:

> WARNING: Do not print an API key in a log.  The log can expose the key to
> unauthorized users.


## Section 8: Punctuation and word count

### Rule 8.1: Do not use semicolons

Formal STE permits standard English punctuation except the semicolon.

Replace a semicolon with two sentences or another clear structure.

**Project use:** Do not add semicolons to new technical prose.  Preserve
semicolons in code, exact quotations, generated output, and existing text during
a narrow edit.


### Rule 8.2: Use hyphens to show direct word relationships

Use a hyphen when two or more words form one modifier or one clear unit.

Examples:

 -  restart-safe workflow
 -  source-backed claim
 -  browser-process pool

Do not add a hyphen to an official term that does not use one.


### Rule 8.3: Use parentheses only for approved purposes

Formal STE permits parentheses for controlled purposes such as:

 -  references
 -  item identifiers
 -  step identifiers
 -  abbreviations
 -  singular and plural forms
 -  short explanations
 -  alternatives

**Project use:** Keep parenthetical text short.  Move required conditions,
warnings, and main explanations into normal sentences.


### Rule 8.4: Treat a list introduction as a sentence end

In formal STE word counting, a colon before a vertical list ends the sentence.

Each list item is counted separately according to the applicable rules.


### Rule 8.5: Count parenthetical text as one word

For formal STE sentence counts, text inside one pair of parentheses counts as
one word.

This is a counting rule.  It is not permission to hide long or important text
inside parentheses.


### Rule 8.6: Count specified fixed elements as one word

Formal STE counts each specified fixed element as one word.  These elements
include:

 -  numbers
 -  a number with its unit
 -  abbreviations
 -  alphanumeric identifiers
 -  quoted text
 -  titles, headings, placards, and labels
 -  proper names of persons, groups, organizations, and geopolitical entities


### Rule 8.7: Count a hyphenated group as one word

For formal STE counts, a hyphenated word group counts as one word.

Do not add unnecessary hyphens only to reduce the word count.


## Section 9: Writing practices

### Rule 9.1: Rewrite the sentence when direct substitution fails

Do not replace one unapproved word with an approved word when the new sentence
has the wrong grammar or meaning.

Change the sentence structure instead.


### Rule 9.2: Use each approved word correctly

A word can be approved and still be incorrect in a specific sentence.

Confirm that the selected word has:

 -  the approved meaning
 -  the approved part of speech
 -  the correct sentence function


### Rule 9.3: Do not create unapproved phrasal verbs

Do not combine a verb and another word to create a phrasal verb unless the
combination is approved.

Hard to translate:

> spin up

Clear:

> start

Hard to translate:

> tear down

Clear:

> close and remove


### Rule 9.4: Keep terminology and wording consistent

Use the same term and the same sentence pattern for the same item, action, or
condition.

Consistency is more important than stylistic variety in technical text.


## Issue 9 general recommendations

The general recommendations are not part of the 53 numbered rules.  They help a
writer prevent common errors.


### GR-1: Use `that` when it clarifies a clause

Use `that` when it clearly separates the main clause from the added
information.

Prefer:

> Make sure that the route is valid.

Avoid removing `that` when the removal makes the sentence harder to parse.


### GR-2: Check each use of `with`

The word `with` can describe:

 -  association
 -  accompaniment
 -  a tool or method

Rewrite the sentence when the intended meaning is not clear.

Ambiguous:

> Start the browser with the proxy.

Possible clear forms:

> Start the browser that uses the proxy.

or:

> Use the proxy to start the browser.


### GR-3: Give each pronoun a clear reference

Use a pronoun only when one noun can be its reference.

Repeat the noun when two possible references exist.


### GR-4: Use `this` with a clear noun

Prefer:

> This failure stops the upload.

Avoid:

> This stops it.

The noun after `this` tells the reader what the sentence refers to.


### GR-5: Check false friends

A familiar-looking word can have a different meaning in another language.

Use reviewed terminology and common technical words.  Do not assume that a
cognate has the intended English meaning.


### GR-6: Avoid Latin abbreviations

Prefer English words.

Use:

 -  `for example` instead of `e.g.`
 -  `that is` instead of `i.e.`
 -  a complete list or `and other` instead of `etc.`

Preserve an abbreviation when it is part of an official name, exact quotation,
code value, or required external format.


### GR-7: Use inclusive language

Issue 9 adds inclusive language as a general recommendation.

Use neutral and non-discriminatory words.

Use a gender-specific term only when sex or gender is necessary to the subject.

Prefer:

 -  operator
 -  maintainer
 -  administrator
 -  they
 -  the user
 -  the person

Avoid a default `he` or `she` for an unknown person.


### GR-8: Use possessive forms carefully

Issue 9 adds a recommendation for possessive forms.

A possessive form can be correct, but it can be difficult for some readers.

Use the possessive only when the relationship is clear.

Clear:

> the process state

Also clear:

> the state of the process

Potentially harder:

> the process's browser's state

Rewrite stacked possessives.


## Optional project adoption profile

### Rules a project can adopt as strong defaults

When the project selects this writing profile, apply these rules unless a
higher requirement calls for another form:

 -  1.8 through 1.11 for approved and consistent terminology
 -  2.1 and 2.2 for noun groups
 -  3.4 through 3.7 for simple and direct verbs
 -  4.1 through 4.5 for sentence clarity
 -  5.2 through 5.5 for procedures
 -  6.1 through 6.6 for descriptive text
 -  7.1 through 7.3 for safety and security instructions
 -  8.1 through 8.3 for punctuation and parenthetical text
 -  9.1 through 9.4 for correct and consistent wording
 -  GR-1 through GR-8


### Rules that require formal STE controls

Apply these rules as formal compliance requirements only when the document is
explicitly STE-controlled:

 -  the complete controlled dictionary
 -  approved parts of speech
 -  approved dictionary meanings
 -  approved word forms
 -  the complete technical-noun categories
 -  the complete technical-verb categories
 -  the restricted tense system
 -  the strict 20-word procedural limit
 -  the strict 25-word descriptive limit
 -  the formal word-count rules
 -  American English spelling when no other directive exists

Normal project documents can borrow clarity principles without importing the
controlled dictionary, word counts or grammar restrictions. Selecting some
principles does not establish formal compliance.


### Text that keeps its exact form

Do not apply a language rewrite inside:

 -  source code
 -  shell commands
 -  configuration keys
 -  package and product names
 -  API symbols
 -  protocol fields
 -  URLs
 -  file paths
 -  logs
 -  serialized data
 -  quoted source text
 -  legal text that the writer cannot change
 -  safety text controlled by another approved authority

Explain exact text in plain technical English outside the exact region.


