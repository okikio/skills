# research index search proposal

A Deno API accepts filter/sort/selection/page input, calls query.normalize and says this executes an authorized SQL/SPARQL query. It forwards arbitrary grouped expressions to providers that do not advertise group support, allows a hidden cost field, and interpolates request strings into SPARQL raw(). Choose the grammar, authorization, translation and execution owners. Recommend a safe term/field policy and concrete rejection/round-trip tests without assuming an unverified package API.
