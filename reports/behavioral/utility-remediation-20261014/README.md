# Utility remediation evaluation

Status: model dispatch blocked by automatic approval review. No calibration or fresh held-out model observations exist for this session. The previous payload approval covered a different fixture; the current preflight awaits explicit approval.

The reader now uses Deno rather than Python/Xcrun. It validates paths, refuses multi-file batches and credits a read only when the complete resource text accompanies a matching hash. Offline checks confirm quiet startup, UTF-8 fidelity, quoted paths, path isolation and rejection of truncated evidence. Native-reader behavior still needs the approved live evaluation.

Guidance now selects Deno from the reviewed code's supported runtime even during read-only work, while excluding incidental rejected Deno examples. Concrete application rules cover exact service binding and request order, actual compiler delegation, minimum async capabilities, database authorization/concurrency and ownership.

Runtime review inventories direct Node/Deno globals and static built-in imports as portability smells, then classifies actual consumer impact. Existing utils/env or another focused capability gets inspected before adding helpers. Guarded lazy access, explicit host adapters and runner imports have different roles from unguarded shared code. The supplied current env source uses guarded globalThis lookups; its older README description is not the implementation contract.

SPARQL allowlists were corrected for mutable prior query train/valid-seen cases and all new relevant cases. Prior held-out cases and their reports are unchanged, including their original false positives. Required reads and predeclared supporting reads retain separate metric roles.

## Locked protocol

Twelve train/valid-seen cases permit at most two calibration passes (24 target/judge pairs). Six fresh held-out cases then run once as a three-label, two-variant matrix (36 pairs). No frozen case is dispatched or used for tuning. Held-out cases and all eighteen fixtures were locked before calibration. The control omits only deliver-software; this is not a whole old/new bundle comparison. No automatic promotion occurs.

The six domains are service, package, workflow, query, database and runtime portability. Runtime calibration has one Deno/browser and one Node/browser case. Final runtime review is Node/browser-only, providing three Deno-negative runs per variant alongside fifteen Deno-positive domain runs. Each case has four qualitative application criteria and one scope assertion; source immutability no longer dominates the score. These are bounded, related consumer-review cases, not broad real-world deployment or independent human validation.

See preflight.json for payload/destinations, heldout-lock.json for case hashes, fixture-lock.json for all 187 fixture files, and prior-case-lock.json for the protected 59 frozen plus five previous held-out cases. Calibration workspaces and final evidence remain separate.

## Offline verification

- Corpus: 14 skills, 174 routed resources, 834 cases, 200 sourced capabilities; validation passes.
- Sources: 138 local registered source digests verified; the independent input verifier checks all 187 new fixture files and all 70 protected/fresh case objects.
- Tests: 16 suites / 63 steps passed before the final read-credit patch; the two affected suites / five steps pass again after it.
- All eighteen fixture scope commands pass with quiet stderr.
- All scripts/source/tests type-check; focused reader/adapter/calibration lint passes.
- Nine canonical guides and their portable copies match; git diff --check passes.
- Broad repository formatting still fails on 26 existing source/fixture files (broad-format-check.txt). Full source lint also finds an existing unused SkillOptWorkspaceType import in scripts/report_skillopt.ts. Those unrelated files and locked snapshots were preserved.

No model success is claimed. After approval, run calibration-1, inspect only its train/valid-seen observations, optionally use calibration-2 for a justified correction, then export the final fresh held-out suite. The runner refuses frozen or held-out calibration data and preserves valid failures.
