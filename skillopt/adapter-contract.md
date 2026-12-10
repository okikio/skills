# Provider adapter contract

`skillopt:rollout` owns repository evaluation mechanics. A provider adapter owns
provider-specific model invocation and translates provider telemetry into one
versioned file protocol.

Adapter protocol version 2 supports two request kinds:

| Request | Supplied context |
| --- | --- |
| `rollout` | The target model receives the task and installed skills. |
| `judge` | The judge receives rubric criteria and redacted target evidence. |

The same adapter command can support either request kind. It reads `kind` from
the request document and writes the matching normalized response. A raw provider
CLI is not sufficient when it cannot report actual skill activation, reference
reads, or trajectory evidence. The repository does not infer that telemetry from
terminal prose.

The JSON fences name their repository schema in metadata. Tests parse these
examples against those schemas. The request IDs, paths and revision below are
illustrative; the runner supplies real values from the selected export.

## Invocation

Each model entry in `evals/models.json` declares:

- the provider host;
- an `adapterVersion`;
- supported `requests` (`rollout`, `judge`, or both);
- one command containing `{request}` and `{response}` placeholders;
- an explicit environment allowlist;
- the subset of allowed environment values that are secrets;
- a bounded timeout.

The command name below is illustrative. Configure an adapter executable you
have installed and verified:

```json schema=ModelAdapterSchema
{
  "id": "provider-default",
  "host": "generic",
  "adapterVersion": "2",
  "requests": ["rollout", "judge"],
  "command": [
    "skillopt-provider-adapter",
    "--request",
    "{request}",
    "--response",
    "{response}"
  ],
  "env": ["PATH", "PROVIDER_API_KEY"],
  "secretEnv": ["PROVIDER_API_KEY"]
}
```

A repository-owned adapter can use `{repository}` in its argument list. The
runner replaces that placeholder with the checkout path without invoking a
shell. For example, `{repository}/scripts/codex_adapter.ts` identifies the same
script from the fixture and from the judge's working directory.

The runner clears the child environment and passes only names in `env` that are
present. A name in `secretEnv` must also appear in `env`. Secret values are
redacted from persisted structured traces and from target evidence before it is
sent to a judge. Do not place credentials in command arguments, request files,
fixtures, skills, or normalized provider responses.

## Target rollout request

`RolloutRequestSchema` is the only request sent to the target model adapter.

```json schema=RolloutRequestSchema
{
  "schemaVersion": 1,
  "kind": "rollout",
  "runId": "example-run-1",
  "caseId": "completion-deno-delivery-heldout",
  "prompt": "Explain one TypeScript source graph and its runtime adapters.",
  "cwd": "/tmp/skillopt-fixture-...",
  "skillsRoot": "/tmp/skillopt-skills-...",
  "targetSkill": "deno-software",
  "installedSkills": [
    {
      "id": "deno-software",
      "path": "/tmp/skillopt-skills-.../skills/deno-software",
      "revision": "0000000000000000000000000000000000000000000000000000000000000000",
      "role": "target"
    }
  ],
  "seed": 0,
  "repetition": 0
}
```

`cwd` is the disposable task repository. `skillsRoot` is a separate disposable
copy of the exact candidate and companion skills. The adapter must expose these
directories through the provider's real skill mechanism. It must not concatenate
all references into the prompt.

Assertions and rubrics are deliberately absent. The target model never receives
the evaluator answer key.

## Target rollout response

The adapter writes one `RolloutResponseSchema` document:

```json schema=RolloutResponseSchema
{
  "schemaVersion": 1,
  "kind": "rollout",
  "model": "provider-model-name",
  "modelVersion": "provider-model-version",
  "adapterVersion": "2",
  "output": "final model response",
  "activatedSkills": ["deno-software"],
  "referencesRead": [
    "deno-software/references/07-quality.md"
  ],
  "messages": [],
  "toolCalls": [],
  "commands": []
}
```

Token counts are optional. Omit data the provider does not expose rather than
fabricating it. `activatedSkills` can contain only supplied skills.
`referencesRead` uses `<skill>/<document>.md`, relative to the installed skill
directory. Examples include `build-clis/references/config.md`,
`build-clis/references/shared/guides/engineering-standards.md`, and
`shadcn/cli.md`. Report the installed path, not its authored collection path.
The root `SKILL.md` belongs to activation telemetry and is not a supporting
reference. The repository checks that every reported reference is a real
ordinary file under an installed skill. Traversal, symbolic links, missing files
and references belonging to an uninstalled skill fail telemetry validation.

Every supplied skill includes its shared document dependencies as regular files.
An adapter can copy that individual directory without the collection's root
`guides/`, `references/` or `handbook/` folders. Companion source links do not
authorize the adapter to install more skills. Expose exactly the skills listed
in the request so the no-target baseline remains reproducible.

## Qualitative judge request

Cases with `oracleStrength: "trajectory-rubric"` or `"mixed"` require an
explicit `--judge <model-id>`. The target rollout completes first. Repository
assertions and fixture comparisons run before the judge is invoked.

The judge receives `JudgeRequestSchema`:

```json schema=JudgeRequestSchema
{
  "schemaVersion": 1,
  "kind": "judge",
  "runId": "example-run-1",
  "caseId": "completion-deno-delivery-heldout",
  "prompt": "Explain one TypeScript source graph and its runtime adapters.",
  "criteria": [
    {
      "index": 0,
      "criterion": "Explains the ownership rule and its consequence."
    }
  ],
  "evidence": {
    "output": "target response",
    "activatedSkills": ["deno-software"],
    "referencesRead": ["deno-software/references/07-quality.md"],
    "messages": [],
    "toolCalls": [],
    "commands": [],
    "changedFiles": ["src/mod.ts"],
    "assertionResults": [
      {
        "label": "command:deno task check",
        "passed": true,
        "evidence": "exit 0"
      }
    ]
  },
  "seed": 0,
  "repetition": 0
}
```

The request omits fixture, hidden baseline and skill installation path fields.
Observed commands and output can still include paths. The adapter must deny
access to those locations. The runner redacts configured secrets before
serializing the request and starts the judge in the protocol directory.

The harness captures changed fixture files independently of provider messages.
It sends before and after text with digests in `evidence.artifacts` and records
the same evidence in the redacted trace. Omission and truncation flags identify
gaps. A retry after a judge infrastructure failure reuses the saved evidence.
Never reconstruct missing source text from the target's description. See the
[limits on captured evidence](native-codex-adapter.md).

If the target adapter or target telemetry is invalid, the runner skips the
judge and records every required rubric criterion as failed. A failed
deterministic assertion does not skip judging, but it remains authoritative and
cannot be overridden by a favorable judge result.

## Qualitative judge response

The judge writes one `JudgeResponseSchema` document:

```json schema=JudgeResponseSchema
{
  "schemaVersion": 1,
  "kind": "judge",
  "model": "judge-model-name",
  "modelVersion": "judge-model-version",
  "adapterVersion": "2",
  "results": [
    {
      "index": 0,
      "passed": true,
      "evidence": "The response identifies borrowed ownership and disposal."
    }
  ]
}
```

There must be exactly one result for every supplied criterion index. Missing,
duplicate, or extra indexes make the qualitative evaluation fail. The evidence
must explain the decision; a bare boolean is not accepted.

## Provider responsibilities

For `rollout`, a provider adapter must:

1. expose `skillsRoot` through the provider's real skill mechanism;
2. run the prompt with `cwd` as the task repository;
3. report the actual host/model version;
4. report activated skills and references only when provider evidence exists;
5. normalize messages, tool calls, commands, exit codes, and token counts the
   provider actually exposes;
6. enforce the provider/host sandbox needed to prevent access outside the task
   fixture and installed skills;
7. write a response on model failure when the provider permits it;
8. avoid credentials in responses and task files.

For `judge`, an adapter must:

1. evaluate each supplied criterion independently from the supplied evidence;
2. return exactly the supplied criterion indexes;
3. provide concrete evidence for each decision;
4. avoid reading the target fixture or skills through undeclared side channels;
5. report actual judge model/version and token usage when available.

If a provider cannot observe skill activation or reference reads, keep that
adapter disabled for reference-efficiency benchmarks instead of substituting
guesses.

## Repository runner responsibilities

The runner first verifies the exported workspace and creates disposable copies
of the installed skills, working fixture and hidden baseline. It writes the
request, invokes the target adapter, then checks the response, telemetry,
assertions, fixture changes and workspace integrity.

The next step depends on the case and the validity of the target evidence:

```mermaid
flowchart TD
    checks["Checked target evidence"] --> valid{"Target evidence valid?"}
    valid -->|No| failed["Record failure and skip judge"]
    valid -->|Yes| required{"Rubric judge required?"}
    required -->|No| result["Assemble result and redacted trace"]
    required -->|Yes| judge["Redact evidence and invoke judge"]
    judge --> rubric["Validate exact rubric results"]
    rubric --> result
    failed --> result
```

A failed deterministic assertion remains part of the result even when the
provider evidence is valid enough to judge. A judge cannot override that failure.
The runner releases its disposable resources before returning the normalized
result and redacted trace for persistence.

Provider requests are immutable. The runner checks their digest after each
adapter exits. Stdout/stderr are fully drained under bounded retained byte caps.
Timeouts and malformed normalized responses are recorded as provider failures,
not reconstructed from terminal output.

## Example

After exporting a workspace and enabling configured target and judge adapters:

```sh
deno task skillopt:rollout \
  --workspace .skillopt/deno-software/evaluate/workspace.json \
  --case completion-deno-delivery-heldout \
  --model codex-target \
  --judge codex-judge \
  --variant candidate-a \
  --seed 7 \
  --repetition 0
```

`--judge` is required only for `trajectory-rubric` and `mixed` cases. A routing
smoke or deterministic-only case does not spend judge tokens merely because its
source record contains explanatory rubric prose.

The output directory `.skillopt/runs/<run-id>/` contains:

| File | Purpose |
| --- | --- |
| `result.json` | The normalized deterministic and qualitative evaluation result. |
| `trace.json` | The structured provider trace after secret redaction. |

A provider fault, failed deterministic assertion, or failed required rubric
criterion produces a failing result and a non-zero runner exit after artifacts
are written.
