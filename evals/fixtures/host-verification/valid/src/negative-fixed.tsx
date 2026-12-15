export function Fixed() {
  return <>
    <section aria-label="Named group">Unlabelled group</section>
    <div role="dialog" aria-label="Settings">A name</div>
    <img src="/logo.png" alt="Company" />
    <button aria-label="Save settings">Save</button>
    <label htmlFor="code">Confirmation code</label>
    <span role="status" className="sr-only">Hidden visually</span>
    <input id="code" type="text" inputMode="numeric" autoComplete="one-time-code" />
    <a href="/account">Account</a>
    <div className="transition-[opacity,transform]">Valid transition list</div>
    <button className="focus-visible:outline-2">Shows focus</button>
    <link rel="preload" as="font" href="/example.woff2" crossOrigin="anonymous" />
  </>
}
