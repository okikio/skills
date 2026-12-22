# Show activity, sources and tool output

Use this page for public activity within a conversation. Read
[chat composition](chat.md) first for the message and scrolling owner. Use
[base selection](base-vs-radix.md) for trigger composition and
[styling](styling.md) for visual states. Inspect the installed exports and SDK
state contract before applying the examples. These active examples adapt the
imported shadcn skill under its [upstream license](../LICENSE.md).

## Assistant activity uses Trace

Public activity supplied by the application (tool calls, progress steps,
sources and file reads) is a `TraceLine` in a `Trace`, not a hand-rolled
`Collapsible` or a `Marker`. One line reports one thing; it may have detail.

- `TraceLine` is always the line: a `TraceIcon` and a `TraceTitle`, then an
  optional `TraceDescription` for a count, a duration or a diff stat. `status`
  goes on the `TraceLine`. Never hand-roll a span for secondary text.
- Behavior wraps the line. To make a line do something, wrap it in that thing's
  trigger:
  - nothing to open: the `TraceLine` alone;
  - expands: `TraceCollapsible` > `TraceCollapsibleTrigger` > `TraceLine`, then
    `TraceCollapsibleContent`. The trigger adds its own chevron;
  - link: `<a href>` > `TraceLine`;
  - overlay: `<SheetTrigger>` > `TraceLine` (Dialog, Drawer and Popover the
    same). Aria: `<DialogTrigger><Button>` > `TraceLine`, with React Aria's
    `Button`.
- Never make the line the trigger: no `asChild` or `render={<TraceLine />}` on
  a trigger. The trigger must stay a real button.
- A `TraceCollapsibleTrigger` always has a `TraceCollapsibleContent`. A tool row
  is a `TraceLine` until its output arrives, then a `TraceCollapsible`.
- Rows rendered from message parts go in one `Trace` per run of parts. A text
  part or a pending approval ends the run. A heading for a run is plain text
  above it, or a collapsible summary row.
- A pending approval (`approval-requested`) is a prompt, not a row. Render it
  outside `Trace` as an `Item` with Approve and Deny in `ItemActions`. See
  https://ui.shadcn.com/docs/ai-elements/base/confirmation. Once answered, the tool part is a line
  again.
- A summary (sources, a task, a whole turn) is a `TraceCollapsible` whose
  `TraceCollapsibleContent` holds a `Trace`. Set the parent line's status and
  title from its children yourself.
- `status` is `"running"`, `"error"` or `"pending"` (a plan step that has not
  started), or omitted. The words agree: Running, Ran, Failed to run. Never dim
  a line with `opacity-*`. Map SDK states yourself; never pass one through.
- Add a trailing `TraceIcon` only for a link (arrow-up-right for a new tab, with
  sr-only " (opens in a new tab)" in the `TraceTitle`) or an overlay
  (chevron-right).
- Open state goes on `TraceCollapsible`: `defaultOpen`, or `open` with
  `onOpenChange` (aria: `defaultExpanded`, or `isExpanded` with
  `onExpandedChange`).
- Use `Marker` for notes and dividers between turns, not for activity.
- A checkpoint marks a turn the reader can return to. Render a `Marker`
  separator after that message, with a Button that calls `setMessages` with the
  messages up to and including it. See https://ui.shadcn.com/docs/ai-elements/base/checkpoint.
- A folder of files is nested `Collapsible`s, one folder per row, and a file is
  a `Button`. See https://ui.shadcn.com/docs/ai-elements/base/file-tree. A single file the assistant
  read is still a `TraceLine`.
- A person's turn is a `Message` with `align="end"` and a `Bubble`. The
  assistant's answer is a `Message`. See https://ui.shadcn.com/docs/ai-elements/base/message.
- A thread is those turns in `MessageScroller`. The person's turn is the
  `scrollAnchor`, and `autoScroll` follows the reply. See
  https://ui.shadcn.com/docs/ai-elements/base/chat.
- A prompt is an `InputGroup`: a textarea, an attachment chip, and a submit
  button. See https://ui.shadcn.com/docs/ai-elements/base/prompt-input.
- A suggestion is a `Button` that sends its label with `sendMessage({ text })`.
  See https://ui.shadcn.com/docs/ai-elements/base/suggestion.
- A model picker is a `DropdownMenu` with a `DropdownMenuRadioGroup`, next to a
  second one for effort. Send the selected ids on `sendMessage` as
  `body.model` and `body.effort`. See https://ui.shadcn.com/docs/ai-elements/base/model-selector.
- An inline citation is a `HoverCard` on a short `Button` in the sentence, from
  a `source-url` part. See https://ui.shadcn.com/docs/ai-elements/base/inline-citation. A list of
  sources after the answer is still Sources.
- Context usage is a `HoverCard` with `Progress`, read from message metadata
  `usage`. The window size is the model's limit. See
  https://ui.shadcn.com/docs/ai-elements/base/context.
- Asked for an AI Elements component such as Tool, Reasoning, Chain of Thought,
  Task, Plan, Sources or Subagent? It is a component page built with Trace (for example
  https://ui.shadcn.com/docs/ai-elements/base/tool). Install `trace` and copy the composition.
  Message is one turn (https://ui.shadcn.com/docs/ai-elements/base/message). Chat is the thread in
  Message Scroller (https://ui.shadcn.com/docs/ai-elements/base/chat). Checkpoint is a Marker
  (https://ui.shadcn.com/docs/ai-elements/base/checkpoint). File Tree is nested
  Collapsibles (https://ui.shadcn.com/docs/ai-elements/base/file-tree). Confirmation is an Item
  (https://ui.shadcn.com/docs/ai-elements/base/confirmation). Prompt Input is an Input Group
  (https://ui.shadcn.com/docs/ai-elements/base/prompt-input). Suggestion is a Button
  (https://ui.shadcn.com/docs/ai-elements/base/suggestion). Model Selector is a Dropdown Menu
  (https://ui.shadcn.com/docs/ai-elements/base/model-selector). Inline Citation is a Hover Card
  (https://ui.shadcn.com/docs/ai-elements/base/inline-citation). Context is a Hover Card and Progress
  (https://ui.shadcn.com/docs/ai-elements/base/context).

**Incorrect:**

```tsx example=counterexample
const [open, setOpen] = useState(true);

<Collapsible open={open} onOpenChange={setOpen}>
  <CollapsibleTrigger className="text-sm text-muted-foreground">
    {isStreaming ? "Thinking..." : "Thought for a few seconds"}
  </CollapsibleTrigger>
  <CollapsibleContent>{part.text}</CollapsibleContent>
</Collapsible>
```

**Correct:**

```tsx
<TraceCollapsible>
  <TraceCollapsibleTrigger>
    <TraceLine status={running ? "running" : undefined}>
      <TraceIcon>
        <BrainIcon />
      </TraceIcon>
      <TraceTitle>{running ? "Working" : "Completed"}</TraceTitle>
    </TraceLine>
  </TraceCollapsibleTrigger>
  <TraceCollapsibleContent>{part.text}</TraceCollapsibleContent>
</TraceCollapsible>
```

**Incorrect:** a tool row whose output may not exist yet.

```tsx example=counterexample
<TraceCollapsible>
  <TraceCollapsibleTrigger>
    <TraceLine status={status}>…</TraceLine>
  </TraceCollapsibleTrigger>
  {output && <TraceCollapsibleContent>{output}</TraceCollapsibleContent>}
</TraceCollapsible>
```

**Correct:** a `TraceLine` until there is something to open.

```tsx
/** Shows public tool activity; only completed output receives an expandable panel. */
function ToolRow({
  icon,
  title,
  status,
  output,
}: {
  /** Decorative activity icon; the title provides the accessible description. */
  icon: React.ReactNode
  /** Human-readable action and result, such as "Read configuration". */
  title: string
  /** Current public execution state; omission means completed. */
  status?: "running" | "error"
  /** Display-safe output; undefined keeps the row noninteractive. */
  output?: string
}) {
  const line = (
    <TraceLine status={status}>
      <TraceIcon>{icon}</TraceIcon>
      <TraceTitle>{title}</TraceTitle>
    </TraceLine>
  )

  if (output === undefined) {
    return line
  }

  return (
    <TraceCollapsible>
      <TraceCollapsibleTrigger>{line}</TraceCollapsibleTrigger>
      <TraceCollapsibleContent>
        <CodeBlock size="sm">
          <CodeBlockContent wrap className="max-h-64">
            {output}
          </CodeBlockContent>
        </CodeBlock>
      </TraceCollapsibleContent>
    </TraceCollapsible>
  )
}
```

**Incorrect:** the trigger renders as the line, so it is a span.

```tsx example=counterexample
<Sheet>
  <SheetTrigger asChild>
    <TraceLine>…</TraceLine>
  </SheetTrigger>
</Sheet>
```

**Correct:** sources, each link wrapping its own line.

```tsx
<TraceCollapsible>
  <TraceCollapsibleTrigger>
    <TraceLine>
      <TraceIcon>
        <GlobeIcon />
      </TraceIcon>
      <TraceTitle>Used {sources.length} sources</TraceTitle>
    </TraceLine>
  </TraceCollapsibleTrigger>
  <TraceCollapsibleContent>
    <Trace>
      {sources.map((source) => (
        <a key={source.url} href={source.url} target="_blank" rel="noreferrer">
          <TraceLine>
            <TraceIcon>
              <GlobeIcon />
            </TraceIcon>
            <TraceTitle>
              {source.title}
              <span className="sr-only"> (opens in a new tab)</span>
            </TraceTitle>
            <TraceIcon>
              <ArrowUpRightIcon />
            </TraceIcon>
          </TraceLine>
        </a>
      ))}
    </Trace>
  </TraceCollapsibleContent>
</TraceCollapsible>
```

---

## Code and tool output use CodeBlock

Code, terminal output, tool input and output, logs, stack traces and diffs are
a `CodeBlock`, never a hand-rolled `<pre>`.

- `CodeBlockContent` takes a string. Add `wrap` for tool output and errors,
  `lineNumbers` for source, and a `max-h-*` class to cap the height.
- Errors use `variant="destructive"` on `CodeBlock`. Don't recolor the block.
- For diffs and highlighted lines, map each line to a `CodeBlockLine` with
  `variant="added"`, `"removed"` or `"highlighted"`.
- `CodeBlockCopyButton` takes the text to copy as `value`.
- Output inside a Trace row is `size="sm"` with `wrap` and `max-h-64`, so long
  output wraps and scrolls inside the row. Docs, Markdown fences and chat
  answers use the default size.
- Header buttons go in `CodeBlockActions`. With no header, put
  `CodeBlockActions` directly in `CodeBlock`; it floats and shows on hover.
- `code-block` installs `use-highlighted-code`. For source code, map the lines
  of `useHighlightedCode(code, language)` into `CodeBlockLine`. In a Server
  Component, use `await highlightCode(code, language)` instead. Don't
  highlight tool output; pass the string.
- `startLine` numbers a snippet from the middle of a file.

**Incorrect:**

```tsx example=counterexample
<pre className="rounded-md bg-muted p-3 font-mono text-xs whitespace-pre-wrap">
  {output}
</pre>
```

**Correct:**

```tsx
<CodeBlock>
  <CodeBlockHeader>
    <CodeBlockTitle>Output</CodeBlockTitle>
    <CodeBlockActions>
      <CodeBlockCopyButton value={output} />
    </CodeBlockActions>
  </CodeBlockHeader>
  <CodeBlockContent wrap className="max-h-72">
    {output}
  </CodeBlockContent>
</CodeBlock>
```

Primary reference: [Trace](https://ui.shadcn.com/docs/components/base/trace).
