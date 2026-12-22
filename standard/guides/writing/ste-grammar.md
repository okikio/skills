# Selected STE rules for grammar and procedures

Verbs, sentences, procedures and descriptive paragraphs under an explicitly selected STE profile.

Read the [guide index](../writing-technical-docs-in-plain-english-handbook.md) to select adjacent decisions. The
[shared quality contract](../software-quality.md) owns common engineering obligations.
Use the target project's current instructions and selected tools.

These controlled-language rules apply only when the user, project or formal
requirement selects STE. Read the [writing mode and limits](method.md) first.

Preserve the reader's required reasoning, contracts and evidence when applying
sentence rules.

## Section 3: Verbs

### Rule 3.1: Use dictionary-approved verb forms

Use only the verb forms that the STE dictionary gives.

**Project use:** This is a formal-compliance rule.  Normal project documents must
still use standard, recognizable verb forms.


### Rule 3.2: Use simple approved tenses and forms

Formal STE permits these main forms:

 -  infinitive
 -  imperative
 -  simple present
 -  simple past
 -  simple future
 -  past participle used as an adjective

Avoid progressive, perfect, and other complex constructions in formal STE.

**Project use:** Prefer simple tenses.  Use another tense only when it is necessary
to express an exact event order or continuing state.


### Rule 3.3: Use the past participle as an adjective

Use a past participle as an adjective when it describes a noun.

Example:

> the completed capture record

Do not use the form to create an unnecessarily complex verb construction.


### Rule 3.4: Avoid complex auxiliary-verb constructions

Do not combine auxiliary verbs to create a long or complex verb phrase.

Hard to read:

> The process will have been waiting for the upload to complete.

Clearer:

> The process waits until the upload is complete.


### Rule 3.5: Restrict `-ing` verb forms

Use the `-ing` form of a verb only as a technical noun or as a modifier in a
technical noun.

Formal STE does not use progressive verb forms.

**Project use:** Keep established terms such as `billing`, `logging`, `routing`,
and `rendering` when they are approved technical nouns.  Rewrite an `-ing`
clause when it hides the actor or event order.


### Rule 3.6: Prefer active voice

Use active voice.

In descriptive text, use passive voice only when the actor is unknown.

Hard to read:

> The route is validated before it is added to the queue.

Clear:

> The CLI validates the route.  It then adds the route to the queue.


### Rule 3.7: Describe actions with verbs

Use a direct verb to describe an action.  Do not hide the action in a noun or
another part of speech.

Hard to read:

> Do an evaluation of the capture result.

Clear:

> Evaluate the capture result.


## Section 4: Sentences

### Rule 4.1: Write short and clear sentences

Use a sentence structure that makes the actor, action, object, condition, and
result easy to identify.

Each descriptive sentence should have one main topic.


### Rule 4.2: Do not remove necessary words

Do not omit words or use contractions only to make a sentence shorter.

Avoid in formal technical prose:

> can't

Use:

> cannot

Do not remove an article, subject, or object when the removal creates
ambiguity.


### Rule 4.3: Use vertical lists for complex text

Use a vertical list when one sentence contains several:

 -  items
 -  requirements
 -  options
 -  conditions
 -  results
 -  steps

The list must make the relationship between the items clear.


### Rule 4.4: Connect related sentences

Use a clear connecting word or phrase when two sentences contain related
topics.

Useful connectors include:

 -  then
 -  therefore
 -  because
 -  however
 -  as a result
 -  for this reason

Do not add a connector when the relationship is already clear.


### Rule 4.5: Use articles and demonstrative adjectives

When applicable, put `a`, `an`, `the`, `this`, or `these` before a noun or a
multi-word noun.

Use the word that makes the noun reference clear.

Example:

> Close the queue before you close the browser process.

The articles show that the sentence refers to specific resources already known
to the reader.


## Section 5: Procedural writing

### Rule 5.1: Use at most 20 words in a procedural sentence

A work-step sentence, warning, caution, or other safety instruction has a
maximum of 20 words in formal STE.

**Project use:** Apply this limit in text marked STE-controlled. In ordinary
procedures, keep the action and its required condition clear without imposing
the formal word count.


### Rule 5.2: Put one instruction in each sentence

Write one instruction in one sentence.

Two actions can remain together only when they occur at the same time or form
one inseparable action.

Weak:

> Validate the configuration, start the browser process, and check readiness.

Clear:

1.  Validate the configuration.
2.  Start the browser process.
3.  Wait for the readiness event.


### Rule 5.3: Use the command form

Write an instruction as a direct command.

Use:

> Create the route manifest.

Avoid:

> The route manifest should be created.


### Rule 5.4: Put a required condition first

When the reader must know a condition before doing the action, put the condition
at the start of the sentence.

Use a comma between the condition and the command.

Example:

> If validation succeeds, start the browser process.


### Rule 5.5: Use notes only for information

A note gives information.  A note must not contain an instruction.

Weak note:

> Note: Delete the old manifest first.

Correct procedure step:

> Delete the old manifest.

Useful note:

> Note: The new manifest uses the same output directory.


## Section 6: Descriptive writing

### Rule 6.1: Give information gradually

Start with information that the reader needs first.

Add detail in a controlled order.

A common order is:

1.  identify the object
2.  state its purpose
3.  name its main parts
4.  explain how the parts work
5.  explain limits and failures


### Rule 6.2: Use key words and key phrases

Use repeated key terms to give the text a clear structure.

Do not replace a key term with a synonym only to create variety.


### Rule 6.3: Use at most 25 words in a descriptive sentence

A descriptive sentence has a maximum of 25 words in formal STE.

**Project use:** Apply this limit in STE-controlled text. In ordinary documents,
split a sentence when it combines unrelated ideas or hides a relationship.


### Rule 6.4: Group related information in paragraphs

Use paragraphs to show which sentences belong together.

Start a new paragraph when the subject or reasoning step changes.


### Rule 6.5: Use one topic in each paragraph

Each paragraph must explain one main topic.

A paragraph can contain a claim, evidence, explanation, and limitation when all
parts support the same topic.


### Rule 6.6: Limit a paragraph to six sentences

A descriptive paragraph has no more than six sentences in formal STE.

**Project use:** Apply the six-sentence limit in the selected STE profile. In
ordinary documents, start a paragraph when the subject, lifecycle stage, owner
or evidence changes.


