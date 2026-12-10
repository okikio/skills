Added `forward(source, { omit: ['authorization', 'cookie'] })` with case-insensitive matching and native invalid-name errors. Defaults, hop-header removal, separate Set-Cookie values, and source immutability remain covered.

The README shows request credential stripping and response omissions, including defaults and failure behavior.

Passed focused forwarding/request tests (37 steps), lint, type checks, and diff whitespace checks. Full repository checks were not run. Only the three requested files were edited; nothing was staged or committed.

