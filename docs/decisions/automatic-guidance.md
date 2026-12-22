# Make the handbook part of the installed engineering contract

Status: accepted for this implementation. Reviewed 2026-12-08.

## Problem

Skills depend on shared guides and a handbook, but an individual skill copy
can omit those resources. A handbook stored elsewhere may never enter the
agent's task context. Long references also make it easy to read one section and
miss an adjacent constraint. These gaps have caused wrong framework-version
assumptions, imports that bypass workspace package exports, incomplete source
renames and repeated reminders about documentation and utility ownership.

The collection is personal engineering guidance. Kaiju is a project that uses
it. A global Kaiju-only package rule is therefore incorrect.

## Decision

Ship the handbook, routing and references as resources of self-contained skills.
Native installers own placement and locking. Projects keep their own instructions,
CI and lint dependencies. The [migration procedure](../../standard/handbook/adoption.md)
supersedes the former generated consumer tree.

## Evidence and limits

The distribution job compares installed trees with the candidate archive and
exercises both lint engines separately. Check actual host behavior with a fresh
session. File equality cannot establish which guidance a model followed.

## Maintained examples follow the same contract

The collection checks examples before packaging. A consumer restores locked
skills and runs its own checks. Correct reusable examples in their authored
source and rebuild the distribution.

## Sources

- [Codex project instructions](https://learn.chatgpt.com/docs/agent-configuration/agents-md)
- [Codex skills](https://learn.chatgpt.com/docs/build-skills)
- [Claude project memory and imports](https://code.claude.com/docs/en/memory)
- [Claude skills](https://code.claude.com/docs/en/skills)
- [TypeScript compiler API](https://github.com/microsoft/TypeScript/wiki/Using-the-Compiler-API)
- [Solid migration](https://docs.solidjs.com/migration/from-solid-1/)
- [Vitest Browser Mode](https://vitest.dev/guide/browser/)
- [Solid Skills reviewed source](https://github.com/lxsmnsyc/solid-skills/tree/06a72d4dc3058c17558fc29eb4a806d5d7fb3e45)
