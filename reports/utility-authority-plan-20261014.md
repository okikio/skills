# Utility authority and portability correction — 2026-10-14

The user designated `/Users/okikio/Other/Code/utils` as the forward source of
utility contracts. Core utilities were context, not a coequal default; older
application sources do not prescribe every consumer's APIs or layout.

The inspected source is a package workspace: focused `@okikio/*` implementations
under `packages/*`, source-native Deno/JSR contracts, generated npm distribution,
and explicit `@okikio/utils/*` facade forwarding. It remains experimental.

The implementation separates three changes:

1. Behavioral authority/ownership: current workspace first, historical repair
   explicitly scoped, folder taxonomy treated as an example, ordinary values
   kept distinct from optional control/replay capabilities.
2. Reference contracts: current service compilation/identity/lifetime, gateway,
   query parsing versus execution, workflow replay limits, transport rejection,
   and portable database invariants replace application-specific prescriptions.
3. Evidence freshness: inspect current exports/docs/tests, register exact new
   source artifacts, record changed source hashes separately, and preserve
   immutable prior evaluation reports. Archive IDs remain historical provenance.

Validation uses new train, seen, and held-out review scenarios with unmodified
raw public manifest/module snapshots. Lock the five held-out questions/rubrics
before target execution; do not adjust them after observing results. Existing
59 frozen cases remain unchanged and are excluded from this matrix. Selection
requires actual SKILL.md reader telemetry; application is independently judged
against concrete criteria. Fixture immutability is a scope check, not runtime
proof. The pair compares deliver-software present/absent with six fixed current
companions; it does not isolate old versus new bundle effects.

Only the skills repository is changed. Neither utility checkout nor the combined
skills-and-guides notes directory is an edit target. Historical UI/site casebooks
and dated third-party observations remain explicitly scoped examples; this is
not a claim to have reverified every dependency or deployed application.
