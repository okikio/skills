# archive graph search proposal

A Deno archive endpoint says query.normalize both authorizes a collection and runs its SQL or SPARQL. It accepts a private retention field and unsupported nested all/any groups, trusts a caller-supplied tenant id, and places literal URL text inside a raw SPARQL filter. Review the proposal using supplied current query contracts. Choose explicit grammar/authorization/translation/execution responsibilities, a fail-closed adapter and RDF-term policy, and a concrete bounded test matrix. Do not invent unverified builder symbols.
