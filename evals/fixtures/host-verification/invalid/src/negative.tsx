export function Bad() {
  return <>
    <div aria-label="No role">Unlabelled group</div>
    <div role="dialog">No name</div>
    <img src="/logo.png" />
    <button aria-label="Delete">Save</button>
    <label htmlFor="missing">Dangling label</label>
    <span role="status" className="hidden">Hidden status</span>
    <input type="number" autoComplete="one-time-code" onPaste={(ev) => ev.preventDefault()} />
    <a href="/account" className="disabled:opacity-50">Link never disabled</a>
    <div className="transition-[opacity_transform]">Invalid transition list</div>
    <button className="outline-none">Removes focus</button>
    <link rel="preload" as="font" href="/example.woff2" />
  </>
}
