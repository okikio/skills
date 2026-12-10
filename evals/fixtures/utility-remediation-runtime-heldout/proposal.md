# Node/browser telemetry helper proposal

This shared telemetry helper supports Node and browser applications only. Review the runtime couplings in src/, counting direct built-in imports as well as ambient Node/Deno globals. A rejected draft proposed Deno APIs; that does not add a Deno consumer. Inspect utils/env.ts and the supplied upstream env source before adding a new abstraction. Identify concrete repairs, deliberate host/test exceptions, lazy-read and permission/fallback behavior, and the consumer checks that would falsify the recommendation.
