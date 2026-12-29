# Add an endpoint to an existing service

Start with an approved action a caller needs to take. Identify the caller,
the response they can use, and what they should do if the request is refused.
Trace the closest mounted operation all the way to its data owner and caller.

1. **Choose what to reuse.** Read the
   [shared quality guide's reuse and composition sections](../references/shared/guides/software-quality.md).
   Inspect the locked exports behind the existing operation before introducing
   a helper. Use the shared router to bring in the owners of decisions such as
   utility selection or a new data projection.
2. **Declare what crosses HTTP.** Use the project's existing
   [service composition](../references/service-modules.md) and
   [contract shapes](../references/contracts.md). Specify the response and
   relevant refusals. Use the [shared comments reference](../references/shared/references/comments.md)
   to explain a field or invariant a maintainer could misinterpret.
3. **Wire the same definition into the runtime and caller.** Bind the handler
   to the exact object the service publishes. Pass admitted identity to the
   existing resource owner, check access there, and keep persistence out of the
   transport. Use the project's own registration and client export conventions.
4. **Run a representative request.** Follow the
   [shared HTTP service card](../references/shared/handbook/services/http.md) and
   [testing reference](../references/shared/references/testing.md). Prove the permitted
   result and a meaningful refusal at the composed boundary. Check the mounted
   route inventory or OpenAPI when available. Tell the maintainer what still
   requires a database or deployed runtime. Use the
   [shared playbook](../references/shared/handbook/playbook.md) for the handoff.

## Keep an operation easy to find

A maintainer starts from an operation, such as `accounts.list`, and needs its
code. Each file they must open or guess on the way is a cost. Apply these
rules where the project keeps one file per operation:

- **Name the file after the operation.** Use the last word of the operation ID,
  and a folder for each word before it: `events.people.add` is in
  `events/people/add.definition.ts`, with `add.handler.ts` beside it. A second
  word for the same act, such as `portfolio` or `browse` for `list`, hides the
  file.
- **Keep one place for each subject.** When half of the Event operations are in
  another folder, a reader finds the first half and stops.
- **Let the family file only list its endpoints.** Mounts, clients and limits
  that every family repeats belong to the gateway or to one shared function.
  Derive them from the definitions.
- **Keep the handler to its three steps:** read the input, call the query, give
  the answer. Map the failures that all operations share in one place. Keep a
  `catch` only when it does work, such as removing a file that was stored.
- **Give an exception to the one endpoint that needs it.** A body limit for an
  upload must not become the limit of the small commands beside it. Send a body
  just over the limit to one of those commands, and expect a 413.

Before you rename or merge, save the public contract: method, path, operation
ID and schemas. Compare it afterwards. A merged family can change the prefix of
a path without a type error. Check the names with a test over all definitions,
so the rule does not depend on a reviewer.
