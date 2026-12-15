import { A } from "@solidjs/router";
const items = ["a", "b"];
export function Targeted() {
  return <>
    {/* oxlint-disable-next-line outtrue/no-dead-variants -- Parser fixture checks the suppression reason syntax. */}
    <div />
    <A href="/settings">Go</A>
    <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 max-h-[calc(100dvh-2rem)] overflow-y-auto">
      {items.map(item => <p>{item}</p>)}
    </div>
    <Button aria-label="Go"><svg /></Button>
    <div className="text-black bg-white">High contrast</div>
    <div className="bg-background text-foreground">High contrast in both themes</div>
    <div className="bg-black text-white dark:bg-white dark:text-black">High contrast using variant</div>
  </>
}
