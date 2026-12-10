# CSV importer library proposal

This Deno/Node/browser CSV import library proposes using @okikio/utils/all because sideEffects:false guarantees small output, importing packages/csv/parse.ts through an undeclared internal path, and advertising the local version as published. Its release note calls deno task check the Deno compiler gate and says that proves installed npm and browser consumers. Trace the actual check task and compiler pins, select supported focused/facade imports, and propose the smallest independent proof for each claim.
