# portable Deno utility proposal

This shared library has Deno and browser consumers. Review every direct Node/Deno runtime coupling in src/, including static runtime-module imports and ambient globals. Inspect utils/env.ts and its supplied upstream implementation before proposing helpers. Distinguish the explicit host adapter and test imports. Count/classify sites and recommend concrete changes or evidence-backed exceptions, including import-time behavior and consumer tests. A lint ban or adding ambient types alone does not establish runtime portability.
