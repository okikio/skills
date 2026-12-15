import { useNavigate } from "@solidjs/router";
const items = ["a", "b"];
export function Targeted() {
  const navigate = useNavigate();
  return <>
    {/* oxlint-disable-next-line outtrue/no-dead-variants */}
    <div />
    <button onClick={() => navigate('/settings')}>Go</button>
    <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
      {items.map(item => <p>{item}</p>)}
    </div>
    <Button><svg /></Button>
    <div className="text-white bg-white">Low contrast</div>
    <div className="bg-background text-foreground dark:text-white">White on white theme</div>
  </>
}
