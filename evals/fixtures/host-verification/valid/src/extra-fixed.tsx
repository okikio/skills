import { useState } from "react";
export function More() {
  const [hover, setHover] = useState(false);
  const [status, setStatus] = useState(false);
  const scroll = () => window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  return <>
    <div role="img" aria-label="Diagram of status" />
    <video autoPlay muted src="/video" />
    <video autoPlay muted loop controls src="/video" />
    <div><button>A</button></div>
    <div className="group"><button className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100">A</button></div>
    <input type="email" autoComplete="email" />
    <a href="/home">Home</a>
    <button className="size-11" onClick={scroll}>Top</button>
    <p role="status">{status ? "Saved" : ""}</p>
    <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 max-h-[calc(100dvh-2rem)] overflow-y-auto">Dialog panel</div>
    <div onPointerEnter={(e) => e.pointerType !== "touch" && setHover(true)} onPointerLeave={() => setHover(false)} className={hover ? "bg-red-500" : ""}>Hover</div>
    <button disabled={status} className="enabled:active:scale-95">Disabled when saved</button>
    <div className="transition-[opacity]">Valid transition list</div>
    <button aria-label="Open settings"><svg width="24" height="24" aria-hidden="true"/></button>
    <div className="text-black bg-white">High contrast</div>
  </>
}
