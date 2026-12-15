---
title: Strategic Suspense Boundaries
impact: HIGH
impactDescription: faster initial paint
tags: async, suspense, streaming, layout-shift
---

## Strategic Suspense Boundaries

In a server-rendered application with streaming support, put the pending section inside Suspense so the surrounding layout can render without its data. Reserve enough fallback space to avoid layout movement. Client effects alone do not activate Suspense.

**Incorrect (wrapper blocked by data fetching):**

```tsx example=counterexample
async function Page() {
  const data = await fetchData() // Blocks entire page

  return (
    <div>
      <div>Sidebar</div>
      <div>Header</div>
      <div>
        <DataDisplay data={data} />
      </div>
      <div>Footer</div>
    </div>
  )
}
```

The entire layout waits for data even though only the middle section needs it.

**Correct (the shell can stream while the section waits):** This Server Component fragment omits application components, the data loader and imports for `Suspense`.

```tsx example=fragment
/** Render the page shell while the data section is pending. */
function Page() {
  return (
    <div>
      <div>Sidebar</div>
      <div>Header</div>
      <div>
        <Suspense fallback={<Skeleton />}>
          <DataDisplay />
        </Suspense>
      </div>
      <div>Footer</div>
    </div>
  )
}

/** Await data within the section owned by this Suspense boundary. */
async function DataDisplay() {
  const data = await fetchData() // Only blocks this component
  return <div>{data.content}</div>
}
```

The server can send the shell and fallback before the data resolves, subject to the framework and transport's buffering behavior.

**Alternative (share a server-created promise):** This fragment omits `Data`, `fetchData`, `Skeleton`, and imports for React `Suspense` and `use`. `Data` supplies the rendered `content` and `summary` strings.

```tsx example=fragment
/** Render the page shell while the data section is pending. */
function Page() {
  // Start fetch immediately, but don't await
  const dataPromise = fetchData()

  return (
    <div>
      <div>Sidebar</div>
      <div>Header</div>
      <Suspense fallback={<Skeleton />}>
        <DataDisplay dataPromise={dataPromise} />
        <DataSummary dataPromise={dataPromise} />
      </Suspense>
      <div>Footer</div>
    </div>
  )
}

/** Read content from the promise created by the server page. */
function DataDisplay({ dataPromise }: {
  /** One server-created request result shared by this rendered section. */
  dataPromise: Promise<Data>;
}) {
  const data = use(dataPromise) // Unwraps the promise
  return <div>{data.content}</div>
}

/** Read the summary from the same request result as the content. */
function DataSummary({ dataPromise }: {
  /** Promise owned by the server page; do not recreate it in a client render. */
  dataPromise: Promise<Data>;
}) {
  const data = use(dataPromise) // Reuses the same promise
  return <div>{data.summary}</div>
}
```

Both consumers read one promise created by this page invocation. The surrounding layout can stream while that shared section remains pending.

Place the loading section according to the user task. Keep data needed to
choose the shell above that section, give errors an error boundary, and verify
streaming, loading geometry and final content in the actual framework. SEO and
crawling behavior depend on that framework's rendering and metadata support.

Reference: [React Suspense](https://react.dev/reference/react/Suspense).
