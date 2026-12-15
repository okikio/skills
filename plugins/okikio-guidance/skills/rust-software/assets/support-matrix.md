# Rust artifact and host evidence

Inventory actual Cargo metadata and manifests, including excluded workspaces,
tools, workers, explicit/implicit binaries and required features. Do not delete
a configuration because the target is difficult. Give each meaningful
configuration a short identity, then keep its detailed evidence below the summary.

| Configuration | Customer operation | Required host | Status |
| --- | --- | --- | --- |
| | | | |

Repeat this detail record for each configuration:

| Field | Value and evidence |
| --- | --- |
| Configuration identity and owning package/target | |
| Native OS/architecture or Wasm target/runtime | |
| Selected features and required imports | |
| Artifact identity and callable entrypoint | |
| Compile command and observed result | |
| Runtime command, output and equivalence evidence | |

For each configuration, record:

- Exact compiler, dependency lock, runtime/generator versions and full source SHA.
- Allowed output/error differences, input/output encoding and ordering.
- CPU feature baseline and optional SIMD artifact selection.
- Allocation ownership, byte limits, callbacks/views, cancellation and cleanup.
- Runtime permissions, startup, generated glue and deployment assets.
- Exact validation commands, raw results and actual artifact hashes.

Allowed evidence labels: observed, source-backed, inferred, failed, blocked,
unrun. Define release readiness separately; source-backed support alone cannot
make a required runtime row pass.

A portable core build, empty stub, unsupported return, removed binary or remote
client of the native implementation does not prove equivalent Wasm behavior.
Name the unresolved host/design decision and the next useful probe.
