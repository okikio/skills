# dataset conversion proposal

A Deno dataset tool has a one-shot hash request, a locally cancellable row conversion and a named multi-step export with recorded completions. Its author gives every async request a workflow engine, uses a Task event as successful return, and claims memory dispatch/history can resume after process loss without duplicate storage writes. Select the minimum capability at each call site and give a concrete settlement/cleanup and crash-window verification plan.
