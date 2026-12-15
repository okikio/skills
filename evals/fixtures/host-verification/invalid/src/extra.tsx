import { useState } from "react";
export function More() {
  const [hover, setHover] = useState(false);
  const [status, setStatus] = useState(false);
  const go = () => window.location.assign("/home");
  const scroll = () => window.scrollTo({top: 0, behavior: "smooth"});
  return <>
    <div role="img"></div>
    <video autoPlay src="/video" />
    <video autoPlay muted loop src="/video" />
    <div aria-hidden="true"><button>A</button></div>
    <div className="group"><button className="opacity-0 group-hover:opacity-100">A</button></div>
    <input type="email" />
    <button onClick={go}>Home</button>
    <button className="size-4" onClick={scroll}>Top</button>
    {status && <p role="status">Saved</p>}
    <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">Dialog panel</div>
    <div onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)} className={hover ? "bg-red-500" : ""}>Hover</div>
    <button disabled={status} className="active:scale-95">Disabled when saved</button>
    <div className="transition-[opacty]">Invalid transition list</div>
    <button><svg width="24" height="24" aria-hidden="true"/></button>
    <div className="text-white bg-white">Low contrast</div>
  </>
}
