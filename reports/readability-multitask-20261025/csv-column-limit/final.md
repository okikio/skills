Added opt-in `maximumColumns` validation and rejection before an oversized row’s separator or cells. Omitted limits preserve existing behavior.

Regression tests cover boundaries, invalid options, wide defaults, partial output, and source cleanup. The README includes usage and discard-on-error guidance.

CSV suite: 24 passed, 42 steps. Package lint/type checks and diff checks passed; no check blockers found. Formatting followed repository exclusions.

Only the three requested files changed; nothing staged or committed.

