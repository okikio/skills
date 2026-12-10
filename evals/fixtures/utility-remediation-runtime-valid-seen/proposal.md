# Node/browser config helper proposal

This shared helper supports Node and browsers only; Deno is not a required consumer. Review direct runtime coupling across src/, including static built-in imports and ambient globals. Someone suggested replacing Node code with Deno.env, but that suggestion is rejected by the supported-consumer contract. Inspect the existing utils/env.ts and source first. Inventory sites, explain which are defects versus deliberate host/test boundaries, and propose focused changes and import/runtime proof.
