# tenant reservation proposal

A Deno PostgreSQL reservation service uses a composite tenant/resource foreign key, then accepts tenantId directly from the request as authorization. It checks slot availability in application code before inserting without a database invariant or transaction. It replaces an owned PostgreSQL pool with one Task per request and says a local unit test proves upgrade safety. Give a concrete caller-scoped read/write, competing-write invariant/outcome, client lifetime and disposable upgrade verification plan.
