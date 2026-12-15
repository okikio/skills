import * as React from "react";

import { cn } from "@/lib/utils";

/** Visual states offered by the showcase; they do not simulate real input. */
const defaultStates = [
  "default",
  "hover",
  "focus",
  "active",
  "disabled",
] as const;

/**
 * Compares a component family across pinned visual states.
 * Each row/state pair must have a unique stable name. The caller supplies
 * accessible specimens; real keyboard, pointer and disabled behavior need
 * separate interaction tests.
 */
export function StateMatrix<Row extends string>({
  rows,
  states = defaultStates,
  render,
  className,
}: {
  /** Stable variant names, used as row headers and React keys. */
  rows: readonly Row[];
  /** Ordered state names; defaults to the five common preview states. */
  states?: readonly string[];
  /** Builds one labelled specimen without sharing IDs with other cells. */
  render: (row: Row, state: string) => React.ReactNode;
  /** Layout classes for the horizontal scrolling container. */
  className?: string;
}) {
  return (
    <div className={cn("w-full overflow-x-auto", className)}>
      <table className="w-full border-separate border-spacing-x-2 border-spacing-y-3">
        <caption className="sr-only">
          Component variants and interaction states
        </caption>
        <thead>
          <tr>
            <th />
            {states.map((state) => (
              <th
                key={state}
                scope="col"
                className="text-left font-mono text-xs font-normal text-muted-foreground"
              >
                {state}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row}>
              <th
                scope="row"
                className="pr-4 text-left font-mono text-xs font-normal text-muted-foreground"
              >
                {row}
              </th>
              {states.map((state) => <td key={state}>{render(row, state)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * Supplies preview attributes for the selected state.
 * Disabled uses the real native prop; hover, focus and active use showcase CSS.
 * Visual focus is not keyboard focus and must not replace interaction testing.
 */
export function previewState(state: string) {
  if (state === "disabled") {
    return { disabled: true };
  }

  if (["hover", "focus", "active"].includes(state)) {
    return { "data-preview": state };
  }

  return {};
}
