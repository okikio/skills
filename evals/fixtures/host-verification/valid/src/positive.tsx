/** The account action keeps its visible focus ring and accessible name. */
export function Good() {
  return <>
    <button aria-label="Open account" className="min-h-11 min-w-11 focus-visible:ring-2">
      <svg aria-hidden="true" width="24" height="24" />
    </button>
    <label htmlFor="otp">Confirmation code</label>
    <input id="otp" autoComplete="one-time-code" inputMode="numeric" type="text" />
    <span role="status" className="sr-only"></span>
    <a href="/account">Account settings</a>
    <div className="transition-[opacity,transform]">Ready</div>
  </>
}
