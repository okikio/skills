Added public `inspectDomains()` and `EmailRowDomainInspection`, yielding one matched or unmatched outcome per row. `extractDomains()` shares that logic and remains matched-only.

Regression tests cover reasons, fallback candidates, ranking, provenance, immutability, classifier injection, laziness, and early cleanup. The README example demonstrates excluded-email recovery through a website and was executed successfully.

Passed package `check`, package `test` (24 steps), and diff checks. Verification was package-scoped. Existing normalizer and dirty work were preserved; nothing was staged or committed.

