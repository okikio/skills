---
title: Version and Minimize localStorage Data
impact: MEDIUM
impactDescription: validates the selected stored format and preserves data when writes fail
tags: client, localStorage, storage, versioning, data-minimization
---

## Validate versioned preferences and retain recoverable data

Store only the fields the interface needs. A versioned key identifies a format;
it does not validate parsed JSON or make localStorage a secure place for tokens.
Read [state ownership](rerender-derived-state-no-effect.md) before introducing a
second copy of application state.

The counterexample stores an entire response and trusts its parsed shape:

```ts example=counterexample
localStorage.setItem('preferences', JSON.stringify(fullUserObject))
const preferences = JSON.parse(localStorage.getItem('preferences') ?? '{}')
```

This example uses the application's selected Zod validator at the storage read
boundary. Only two supported language choices are shown; use the real project's
list. Reads return `null` for absent, invalid or unavailable optional preferences
so the UI can use its documented defaults.

```ts
import { z } from 'zod'

/** Optional display preferences; unrelated stored fields are discarded. */
const PrefsSchema = z.object({
  /** Selected visual theme; missing or unknown values fail this stored format. */
  theme: z.enum(['light', 'dark']),
  /** One language supported by this illustrative application. */
  language: z.enum(['en', 'fr']),
})

/** Preferences after the current stored format has passed validation. */
type PrefsType = z.output<typeof PrefsSchema>

/** Decode optional stored text while rejecting malformed JSON and invalid fields. */
function decode(text: string | null): PrefsType | null {
  if (text === null) return null
  try {
    const result = PrefsSchema.safeParse(JSON.parse(text))
    return result.success ? result.data : null
  } catch {
    return null
  }
}

/** Read current preferences; unavailable optional storage falls back to the UI default. */
function read(): PrefsType | null {
  try {
    return decode(localStorage.getItem('preferences:v2'))
  } catch {
    // These optional preferences have a UI default; storage is not an authority.
    return null
  }
}

/** Save only accepted preference fields; false means the write did not complete. */
function save(value: PrefsType): boolean {
  try {
    localStorage.setItem('preferences:v2', JSON.stringify({
      theme: value.theme,
      language: value.language,
    }))
    return true
  } catch {
    return false
  }
}
```

Read browser storage from the selected client lifecycle while preserving the
server's initial render. The caller passes already accepted state to `save` and
handles a false result.
It should not claim that persistence succeeded or delete recovery data after a
failed write. Keep storage access inside the guarded operation because obtaining
`localStorage` itself can fail under an origin or browser policy.

A migration must validate the old shape and preserve it until the new write
succeeds. This fragment uses the current schema and operations above. It also
preserves a valid current preference rather than overwriting it with legacy data.

```ts
/** The earlier preference format, decoded only for this explicit migration. */
const LegacySchema = z.object({
  /** Earlier boolean theme flag; false means the light theme. */
  darkMode: z.boolean(),
  /** Earlier spelling of the supported language field. */
  lang: z.enum(['en', 'fr']),
})

/** Make valid v2 preferences available and remove v1 only after that succeeds. */
function migrate(): boolean {
  try {
    const text = localStorage.getItem('preferences:v1')
    if (text === null) return false
    const current = decode(localStorage.getItem('preferences:v2'))
    if (current === null) {
      const result = LegacySchema.safeParse(JSON.parse(text))
      if (!result.success) return false
      const saved = save({
        theme: result.data.darkMode ? 'dark' : 'light',
        language: result.data.lang,
      })
      if (!saved) return false
    }
    localStorage.removeItem('preferences:v1')
    return true
  } catch {
    // A failed removal can leave both versions; a later attempt can retry it.
    return false
  }
}
```

This migration is not a transaction across browser tabs. Coordinate concurrent
writers when correctness depends on a single migration owner. Use a record with
an explicit failure result for authoritative data instead of applying this
optional-preference fallback to orders, permissions or payments.

Test invalid JSON, wrong fields, absent versions, failed reads/writes/removal,
an existing valid v2 value and repeated migration. Private browsing does not
universally make every operation throw; test the selected browser's policies.
Source: [HTML Web Storage](https://html.spec.whatwg.org/multipage/webstorage.html).
