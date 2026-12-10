---
title: Parallel Data Fetching with Component Composition
impact: CRITICAL
impactDescription: eliminates server-side waterfalls
tags: server, rsc, parallel-fetching, composition
---

## Parallel Data Fetching with Component Composition

An awaited parent cannot return its children until that await completes. Move independent reads into sibling Server Components so the renderer can start them without that parent waterfall. Framework scheduling and transport still determine when content is sent.

**Incorrect (Sidebar waits for Page's fetch to complete):**

```tsx example=counterexample
export default async function Page() {
  const header = await fetchHeader()
  return (
    <div>
      <div>{header}</div>
      <Sidebar />
    </div>
  )
}

async function Sidebar() {
  const items = await fetchSidebarItems()
  return <nav>{items.map(renderItem)}</nav>
}
```

**Correct (independent siblings can start without the parent await):** This Server Component fragment omits `fetchHeader`, `fetchSidebarItems` and `renderItem`. The loaders perform their own authorization; `renderItem` supplies a stable key and named navigation link.

```tsx example=fragment
/** Load only the authorized header content needed by this sibling. */
async function Header() {
  const data = await fetchHeader()
  return <div>{data}</div>
}

/** Load the navigation independently of the header. */
async function Sidebar() {
  const items = await fetchSidebarItems()
  return <nav aria-label="Projects">{items.map(renderItem)}</nav>
}

/** Compose independent data owners without awaiting one above the other. */
export default function Page() {
  return (
    <div>
      <Header />
      <Sidebar />
    </div>
  )
}
```

**Alternative with children:** The same application loaders and renderer are omitted here, along with the `ReactNode` type import.

```tsx example=fragment
/** Load only the authorized header content needed by this sibling. */
async function Header() {
  const data = await fetchHeader()
  return <div>{data}</div>
}

/** Load the navigation independently of the header. */
async function Sidebar() {
  const items = await fetchSidebarItems()
  return <nav aria-label="Projects">{items.map(renderItem)}</nav>
}

/** Place independent page content alongside the header data owner. */
function Layout({ children }: {
  /** Content whose loading does not depend on the header request. */
  children: ReactNode;
}) {
  return (
    <div>
      <Header />
      {children}
    </div>
  )
}

/** Compose independent data owners without awaiting one above the other. */
export default function Page() {
  return (
    <Layout>
      <Sidebar />
    </Layout>
  )
}
```
