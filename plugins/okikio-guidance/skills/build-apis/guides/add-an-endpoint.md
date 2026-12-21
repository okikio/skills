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
