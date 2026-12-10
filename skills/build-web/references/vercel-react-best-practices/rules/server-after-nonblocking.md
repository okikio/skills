---
title: Defer Optional Work with after()
impact: MEDIUM
impactDescription: faster response times
tags: server, async, logging, analytics, side-effects
---

## Defer optional work with after()

Use Next.js `after()` for work whose completion is not part of the successful
response contract. Read [server isolation](server-no-shared-module-state.md)
and the [web security owner](../../security.md) when the task handles identity.
Do not place session tokens, cookies or raw request bodies in telemetry.

The route fragment assumes `updateRecord` authenticates, validates and commits
the requested change. `recordEvent` is the application's sanitized telemetry
adapter; both imports are omitted because their public paths are project-owned.

```ts example=fragment
import { after } from "next/server";

/** Commits the authorized update before scheduling optional completion telemetry. */
export async function POST(request: Request) {
  await updateRecord(request);
  after(async () => {
    await recordEvent({ kind: "record.updated" });
  });
  return Response.json({ status: "success" });
}
```

Await the callback's asynchronous work so the host can track it. Inspect the
adapter's execution and duration limits. `after()` may also run after an error
or redirect, so schedule success telemetry only after the operation succeeds.
It is not a durable queue or proof that an event was delivered.

If an audit record, notification or cache change is required for correctness,
commit it transactionally or enqueue durable work before acknowledging success.
Choose retry, deduplication and failure reporting in that owner. Deferring an
optional event can shorten response latency; it does not reduce the event's cost.

Reference: [Next.js after](https://nextjs.org/docs/app/api-reference/functions/after).
