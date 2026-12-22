# Select fetch, state, fingerprint and hook owners

Choose each package by its actual capability and installed version. Read the fetch chapter for scope and evidence limits, then the chapter that owns the affected operation.

[Software quality](../../../guides/software-quality.md) owns shared obligations. This task index
selects the detailed owner; read the relevant chapter before changing its
contract. Preserve current project choices and verify version-sensitive APIs.

| Decision | Read |
| --- | --- |
| Activation, versions, capability ownership and ofetch request, retry, hook and failure behavior. | [Fetch behavior and evidence limits](unjs-fetch-state/fetch.md) |
| unstorage drivers, namespaces, lifetime, serialization and backend-dependent guarantees. | [Storage capabilities and guarantees](unjs-fetch-state/storage.md) |
| ohash identity and scope, hookable ordering, interception, errors and disposal. | [Fingerprints and hook lifecycles](unjs-fetch-state/hooks.md) |
| Integration recipes, excluded guarantees, failure signatures, tests and source freshness. | [Integrate and verify fetch and state](unjs-fetch-state/integration.md) |

## Read adjacent owners when the contract crosses them

Read the [scope and evidence limit](unjs-fetch-state/fetch.md#version-and-evidence-limit) first.
Package names do not establish network, durability, identity or lifecycle
guarantees. Load the adjacent owner when a request, cache or hook crosses it.
