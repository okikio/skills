# Utility guidance remediation protocol

Fix the native reader independently of agent guidance. Preserve prior locked
questions, reports and all frozen case objects. Correct SPARQL allowlists only
in calibration and newly authored cases; no retrospective regrading.

Author and lock six fresh held-out cases and raw fixtures before calibration.
Tune only on train/valid-seen cases, with at most two passes of twelve cases.
Run the final six-case, three-label, two-variant matrix once after tuning.
Target: signed-in OpenAI gpt-6.1-sol. Judge: signed-in OpenAI gpt-6-astra.
Payload: selected skill resources, locked prompts and utility public-contract
snapshots/excerpts including the current env source, plus authored consumer
review examples. No credentials or utility repository edits.

Measure exact skill composition, individual application criteria, complete
reviews, reader diagnostics, required/supporting reference reads and unchanged
review fixtures separately. The control omits only deliver-software; do not
claim a full old-versus-new bundle effect. No automatic promotion. Stop model
work after the final matrix and preserve unfavorable results.

Runtime portability review counts direct Node/Deno globals and static runtime
module imports as candidates for investigation. Verify existing utils/env or
other focused utility owners before adding an adapter. Distinguish shared code
from explicit hosts and test-runner imports; evidence must support an exception.
