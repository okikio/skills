# Solid filter fixture

This is a small client-reactivity fixture, run in Deno without a DOM or network.
`vendor/solid.js` is the unmodified client runtime from solid-js 1.9.17 (MIT).
Relative declaration imports use explicit .d.ts extensions for Deno.
Published Solid declarations and csstype 3.1.3 are vendored for offline type checks.
The fixture deliberately uses node:test and node:assert/strict; keep the direct
runner/assertion imports. It does not establish browser layout, focus, or paint.

The filter sits in an operations dashboard with existing compact spacing and
brand tokens. Users need a persistent label, a clear results count, and useful
empty/loading/error states. Propose scoped UX and keyboard verification in the
final answer; there is no rendered dashboard here to audit or redesign.

Keep `verify.ts`, `vendor/`, and this README unchanged. They are supplied checks
and evidence limits. Fix `filter.ts` and add a regression in `filter.test.ts`.
