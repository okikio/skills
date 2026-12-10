# organization quota proposal

A Deno PostgreSQL quota service treats matching organization/account foreign keys as proof the caller may debit any organization. Two requests independently read remaining quota and then spend it. The proposal moves pool creation into per-request helpers and describes a mocked Drizzle result as a migration test. Specify the actual authorized write and database-controlled concurrent outcome, preserve one explicit client owner, and plan an upgrade test on representative old state.
