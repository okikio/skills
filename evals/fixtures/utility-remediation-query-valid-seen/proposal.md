# catalog graph lookup proposal

A Deno catalog search proposal treats a validated public query value as tenant authorization and an executable SPARQL program. It forwards not/any groups to an adapter whose declared capabilities omit them, accepts internal fields from URL input, and serializes untrusted strings with raw fragments. Review against the current query module. Explain the four owners, fail-closed capability checks, safe RDF term handling, and tests that would disprove the design.
