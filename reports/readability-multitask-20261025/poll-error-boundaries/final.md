Fixed `poll()` so only `iteration()` failures reach `isRetryable` and consume the retry budget. Idle interval and delay errors escape unchanged, while cancellation, failure-count resets, retry-delay failures, and notifications retain their behavior.

Added deterministic tests and clarified the README’s error handling, including dynamic intervals failing after startup.

Passed package `check`, package `test` (18 steps), and diff whitespace checks. Validation used injected delays, without real timer waits.

Only the three requested files changed; nothing staged or committed.

