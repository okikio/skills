# document preview API proposal

A Deno preview service uses exact imported endpoints today. A refactor proposes looking up handlers by string ids, running schema validation before authentication because compile already proved auth, putting a listener in the public definition entry, and disposing a borrowed database client after each request. It also maps unsupported media and invalid field values to a single 422 result. Review each proposed decision against the supplied public exports and runtime excerpt. State a safe composition and verification scope.
